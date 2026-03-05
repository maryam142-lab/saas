import { Parser } from "json2csv";
import mongoose from "mongoose";
import Sale from "../models/Sale.js";
import Tenant from "../models/Tenant.js";
import * as SalesService from "../services/sales.service.js";
import { buildSaleInvoicePdf } from "../services/invoice.service.js";
import { sendSaleInvoiceEmail } from "../services/email.service.js";
import { writeAuditLog } from "../services/audit.service.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";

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

const invoiceToPdfBuffer = async (sale, tenantName) => {
  const doc = buildSaleInvoicePdf(sale, tenantName);
  const chunks = [];

  const buffer = await new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("error", reject);
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.end();
  });

  return buffer;
};

export const createSale = async (req, res, next) => {
  try {
    const sale = await SalesService.createSale({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      items: req.body.products,
      saleDate: req.body.date ? new Date(req.body.date) : undefined,
      customerName: req.body.customerName ? String(req.body.customerName).trim() : undefined,
      customerEmail: req.body.customerEmail ? String(req.body.customerEmail).trim().toLowerCase() : undefined,
      req,
    });

    return sendSuccess(res, { data: sale, statusCode: 201 });
  } catch (error) {
    return next(error);
  }
};

export const getSales = async (req, res, next) => {
  try {
    const sales = await SalesService.getSales({
      tenantId: req.user.tenantId,
      page: req.query.page,
      limit: req.query.limit,
    });

    return sendSuccess(res, { data: sales.data, meta: sales.meta });
  } catch (error) {
    return next(error);
  }
};

export const exportSalesCsv = async (req, res, next) => {
  try {
    const filenameBase = sanitizeFilename(req.query.filename, "sales");
    const dateRangeFilter = buildDateRange(req.query.from, req.query.to, "date");

    const sales = await Sale.find({
      tenantId: req.user.tenantId,
      deletedAt: null,
      ...dateRangeFilter,
    })
      .select("_id date totalAmountCents createdAt")
      .sort({ date: -1 })
      .lean();

    const parser = new Parser({ fields: ["_id", "date", "totalAmountCents", "createdAt"] });
    const csv = parser.parse(sales);

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "sales_csv_exported",
      details: { rows: sales.length, from: req.query.from || null, to: req.query.to || null },
      req,
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=${filenameBase}.csv`);
    return res.send(csv);
  } catch (error) {
    return next(error);
  }
};

export const downloadSaleInvoice = async (req, res, next) => {
  try {
    const saleId = req.params.saleId || req.params.id;
    if (!mongoose.Types.ObjectId.isValid(String(saleId))) {
      return sendError(res, { statusCode: 400, message: "Invalid saleId" });
    }

    const sale = await Sale.findOne({
      _id: saleId,
      tenantId: req.user.tenantId,
      deletedAt: null,
    }).lean();

    if (!sale) {
      return sendError(res, { statusCode: 404, message: "Sale not found" });
    }

    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null })
      .select("businessName")
      .lean();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "sale_invoice_downloaded",
      targetId: sale._id,
      details: { totalAmountCents: sale.totalAmountCents },
      req,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=invoice-${sale._id}.pdf`);

    const doc = buildSaleInvoicePdf(sale, tenant?.businessName || "Business");
    doc.pipe(res);
    doc.end();
    return undefined;
  } catch (error) {
    return next(error);
  }
};

export const emailSaleInvoice = async (req, res, next) => {
  try {
    const saleId = req.params.saleId || req.params.id;
    if (!mongoose.Types.ObjectId.isValid(String(saleId))) {
      return sendError(res, { statusCode: 400, message: "Invalid saleId" });
    }

    if (
      req.body?.saleId &&
      mongoose.Types.ObjectId.isValid(String(req.body.saleId)) &&
      String(req.body.saleId) !== String(saleId)
    ) {
      return sendError(res, { statusCode: 400, message: "saleId does not match route parameter" });
    }

    const sale = await Sale.findOne({
      _id: saleId,
      tenantId: req.user.tenantId,
      deletedAt: null,
    }).lean();

    if (!sale) {
      return sendError(res, { statusCode: 404, message: "Sale not found" });
    }

    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null })
      .select("businessName")
      .lean();

    const recipient = req.body?.customerEmail || req.body?.email || req.user.email;
    if (!recipient) {
      return sendError(res, { statusCode: 400, message: "Recipient email is required" });
    }

    const pdfBuffer = await invoiceToPdfBuffer(sale, tenant?.businessName || "Business");
    await sendSaleInvoiceEmail({
      to: recipient,
      businessName: tenant?.businessName || "Business",
      saleId: sale._id,
      pdfBuffer,
      filename: `invoice-${sale._id}.pdf`,
      message: req.body?.message,
    });

    const normalizedRecipient = String(recipient || "").trim().toLowerCase();
    const normalizedName = req.body?.customerName ? String(req.body.customerName).trim() : null;
    await Sale.updateOne(
      { _id: sale._id, tenantId: req.user.tenantId, deletedAt: null },
      {
        $set: {
          customerEmail: normalizedRecipient || sale.customerEmail || null,
          customerName: normalizedName || sale.customerName || null,
        },
      }
    );

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "sale_invoice_emailed",
      targetId: sale._id,
      details: { recipient },
      req,
    });

    return sendSuccess(res, {
      data: {
        message: "Invoice emailed successfully",
        saleId: sale._id,
        recipient,
      },
    });
  } catch (error) {
    return next(error);
  }
};


