import mongoose from "mongoose";
import Sale from "../models/Sale.js";
import StockMovement from "../models/StockMovement.js";
import * as ProductRepository from "../repositories/product.repository.js";
import { writeAuditLog } from "./audit.service.js";
import { runLowStockScanForTenant } from "./lowStockAlert.service.js";

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const makeError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const priceCentsFromProduct = (product) => {
  if (Number.isInteger(product.priceCents)) {
    return product.priceCents;
  }

  if (Number.isFinite(product.price)) {
    return Math.round(product.price * 100);
  }

  return null;
};

export const createSale = async ({ tenantId, userId, items, saleDate, customerName, customerEmail, req = null }) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw makeError("products array is required");
  }

  const quantityByProductId = new Map();

  for (const item of items) {
    const productId = item.productId || item.product;

    if (!productId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw makeError("Each sale item must include a valid product id and quantity > 0");
    }

    const key = String(productId);
    const current = quantityByProductId.get(key) || 0;
    quantityByProductId.set(key, current + item.quantity);
  }

  const session = await mongoose.startSession();
  let createdSale = null;

  try {
    await session.withTransaction(async () => {
      const saleItems = [];
      const movements = [];
      let totalAmountCents = 0;

      for (const [productId, requestedQty] of quantityByProductId.entries()) {
        const updatedProduct = await ProductRepository.updateQuantity(
          productId,
          tenantId,
          -requestedQty,
          session
        );

        if (!updatedProduct) {
          throw makeError(`Insufficient stock or product not found for id ${productId}`);
        }

        const unitPriceCents = priceCentsFromProduct(updatedProduct);
        if (!Number.isInteger(unitPriceCents)) {
          throw makeError(`Invalid price for SKU ${updatedProduct.sku}`);
        }

        const lineTotalCents = unitPriceCents * requestedQty;
        totalAmountCents += lineTotalCents;

        saleItems.push({
          product: updatedProduct._id,
          name: updatedProduct.name,
          sku: updatedProduct.sku,
          quantity: requestedQty,
          unitPriceCents,
          lineTotalCents,
        });

        movements.push({
          productId: updatedProduct._id,
          tenantId,
          createdBy: userId,
          type: "sale",
          quantity: -requestedQty,
          date: saleDate || new Date(),
        });
      }

      createdSale = await Sale.create(
        [
          {
            products: saleItems,
            totalAmountCents,
            customerName: customerName || null,
            customerEmail: customerEmail || null,
            date: saleDate || new Date(),
            tenantId,
            createdBy: userId,
          },
        ],
        { session }
      ).then((docs) => docs[0]);

      if (movements.length > 0) {
        await StockMovement.create(movements, { session });
      }

      await writeAuditLog({
        tenantId,
        userId,
        action: "sale_created",
        targetId: createdSale._id,
        details: { totalAmountCents, itemCount: saleItems.length },
        session,
        req,
      });
    });

    await runLowStockScanForTenant(tenantId);
    return createdSale;
  } finally {
    session.endSession();
  }
};

export const getSales = async ({ tenantId, page: rawPage, limit: rawLimit }) => {
  const page = toPositiveInt(rawPage, 1);
  const limit = Math.min(toPositiveInt(rawLimit, DEFAULT_LIMIT), MAX_LIMIT);
  const skip = (page - 1) * limit;
  const filter = { tenantId, deletedAt: null };

  const [sales, total] = await Promise.all([
    Sale.find(filter)
      .select("products totalAmountCents customerName customerEmail date tenantId createdBy createdAt updatedAt")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Sale.countDocuments(filter),
  ]);

  const pages = Math.ceil(total / limit) || 1;

  return {
    data: sales,
    meta: {
      total,
      page,
      limit,
      pages,
      hasNextPage: page < pages,
      hasPrevPage: page > 1,
    },
  };
};
