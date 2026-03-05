import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import { Parser } from "json2csv";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import { writeAuditLog } from "../services/audit.service.js";

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const toPriceCents = (value) => {
  if (Number.isInteger(value) && value >= 0) {
    return value;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return null;
  }

  return Math.round(numeric * 100);
};

const sanitizeFilename = (value, fallback) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return fallback;
  const safe = trimmed.replace(/[^a-zA-Z0-9-_]/g, "_");
  return safe || fallback;
};

const buildDateRange = (from, to, fieldName) => {
  const dateFilter = {};

  if (from) {
    const fromDate = new Date(from);
    if (!Number.isNaN(fromDate.getTime())) {
      dateFilter.$gte = fromDate;
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999);
      dateFilter.$lte = toDate;
    }
  }

  if (Object.keys(dateFilter).length === 0) {
    return {};
  }

  return { [fieldName]: dateFilter };
};

const withStockAlert = (productDoc) => {
  const product = productDoc.toObject ? productDoc.toObject() : productDoc;

  return {
    ...product,
    isLowStock: product.quantity <= product.lowStockThreshold,
  };
};

const buildProductPayload = (body) => {
  const priceCents = toPriceCents(body.priceCents ?? body.price);

  if (priceCents === null) {
    return null;
  }

  return {
    name: body.name,
    sku: body.sku,
    category: body.category,
    quantity: body.quantity,
    lowStockThreshold: body.lowStockThreshold,
    priceCents,
    tenantId: body.tenantId,
  };
};

export const createProduct = async (req, res, next) => {
  try {
    const payload = buildProductPayload(req.body);
    if (!payload) {
      return sendError(res, { statusCode: 400, message: "Valid price is required" });
    }

    const product = await Product.create(payload);

    if (product.quantity > 0) {
      await StockMovement.create({
        productId: product._id,
        tenantId: req.user.tenantId,
        createdBy: req.user.id,
        type: "restock",
        quantity: product.quantity,
      });
    }

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "product_created",
      targetId: product._id,
      details: { sku: product.sku, quantity: product.quantity, priceCents: product.priceCents },
      req,
    });

    return sendSuccess(res, { data: withStockAlert(product), statusCode: 201 });
  } catch (error) {
    return next(error);
  }
};

export const getProducts = async (req, res, next) => {
  try {
    const filter = { ...req.tenantFilter };
    if (req.query.lowStockOnly === "true") {
      filter.$expr = { $lte: ["$quantity", "$lowStockThreshold"] };
    }

    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select("name sku category priceCents quantity lowStockThreshold tenantId createdAt updatedAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    const pages = Math.ceil(total / limit) || 1;

    return sendSuccess(res, {
      data: products.map(withStockAlert),
      meta: {
        total,
        page,
        limit,
        pages,
        hasNextPage: page < pages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductById = async (req, res) => {
  return sendSuccess(res, { data: withStockAlert(req.resource) });
};

export const updateProduct = async (req, res, next) => {
  try {
    const payload = buildProductPayload({ ...req.resource.toObject(), ...req.body, tenantId: req.user.tenantId });
    if (!payload) {
      return sendError(res, { statusCode: 400, message: "Valid price is required" });
    }

    const previousQuantity = req.resource.quantity;
    Object.assign(req.resource, payload);
    await req.resource.save();

    const quantityDelta = req.resource.quantity - previousQuantity;
    if (quantityDelta !== 0) {
      await StockMovement.create({
        productId: req.resource._id,
        tenantId: req.user.tenantId,
        createdBy: req.user.id,
        type: quantityDelta > 0 ? "restock" : "adjustment",
        quantity: quantityDelta,
      });
    }

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "product_updated",
      targetId: req.resource._id,
      details: { sku: req.resource.sku, quantity: req.resource.quantity, priceCents: req.resource.priceCents },
      req,
    });

    return sendSuccess(res, { data: withStockAlert(req.resource) });
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    req.resource.deletedAt = new Date();
    await req.resource.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "product_soft_deleted",
      targetId: req.resource._id,
      details: { sku: req.resource.sku },
      req,
    });

    return sendSuccess(res, { data: { message: "Product deleted" } });
  } catch (error) {
    return next(error);
  }
};

export const exportProductsCsv = async (req, res, next) => {
  try {
    const filenameBase = sanitizeFilename(req.query.filename, "products");
    const dateRangeFilter = buildDateRange(req.query.from, req.query.to, "createdAt");

    const products = await Product.find({
      tenantId: req.user.tenantId,
      deletedAt: null,
      ...dateRangeFilter,
    })
      .select("name sku category priceCents quantity lowStockThreshold createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const parser = new Parser({
      fields: [
        "name",
        "sku",
        "category",
        "priceCents",
        "quantity",
        "lowStockThreshold",
        "createdAt",
      ],
    });
    const csv = parser.parse(products);

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "products_csv_exported",
      details: { rows: products.length, from: req.query.from || null, to: req.query.to || null },
      req,
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=${filenameBase}.csv`);
    return res.send(csv);
  } catch (error) {
    return next(error);
  }
};
