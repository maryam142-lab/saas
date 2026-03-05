import cron from "node-cron";
import Product from "../models/Product.js";
import Tenant from "../models/Tenant.js";
import User from "../models/User.js";
import { sendLowStockAlertEmail } from "./email.service.js";
import { writeAuditLog } from "./audit.service.js";

const DEFAULT_SCHEDULE = "0 */6 * * *";

const groupByTenant = (products) => {
  const grouped = new Map();
  for (const product of products) {
    const key = String(product.tenantId);
    const current = grouped.get(key) || [];
    current.push(product);
    grouped.set(key, current);
  }
  return grouped;
};

const processLowStockProducts = async (lowStockProducts, tenantId = null) => {
  if (!Array.isArray(lowStockProducts) || lowStockProducts.length === 0) {
    await Product.updateMany(
      {
        ...(tenantId ? { tenantId } : {}),
        deletedAt: null,
        lowStockAlertSentAt: { $ne: null },
        $expr: { $gt: ["$quantity", "$lowStockThreshold"] },
      },
      { $set: { lowStockAlertSentAt: null } }
    );
    return;
  }

  const grouped = groupByTenant(lowStockProducts);
  const now = new Date();

  for (const [tenantId, products] of grouped.entries()) {
    const [tenant, recipients] = await Promise.all([
      Tenant.findOne({ _id: tenantId, deletedAt: null }).select("businessName subscriptionStatus").lean(),
      User.find({ tenantId, deletedAt: null, role: { $in: ["admin", "manager"] } }).select("email _id").lean(),
    ]);

    if (!tenant || tenant.subscriptionStatus === "suspended") {
      continue;
    }

    const emails = recipients.map((user) => user.email).filter(Boolean);
    if (emails.length === 0) {
      continue;
    }

    await sendLowStockAlertEmail({
      to: emails,
      businessName: tenant.businessName,
      products,
    });

    await Product.updateMany(
      { _id: { $in: products.map((product) => product._id) } },
      { $set: { lowStockAlertSentAt: now } }
    );

    await writeAuditLog({
      tenantId,
      userId: recipients[0]?._id || null,
      action: "low_stock_alert_sent",
      details: { productCount: products.length, productIds: products.map((p) => p._id) },
    });
  }
};

export const runLowStockScan = async () => {
  const lowStockProducts = await Product.find({
    deletedAt: null,
    $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
    lowStockAlertSentAt: null,
  })
    .select("tenantId name sku quantity lowStockThreshold")
    .lean();

  await processLowStockProducts(lowStockProducts);
};

export const runLowStockScanForTenant = async (tenantId) => {
  const lowStockProducts = await Product.find({
    tenantId,
    deletedAt: null,
    $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
    lowStockAlertSentAt: null,
  })
    .select("tenantId name sku quantity lowStockThreshold")
    .lean();

  await processLowStockProducts(lowStockProducts, tenantId);
};

export const startLowStockAlerts = () => {
  if (String(process.env.LOW_STOCK_ALERTS_ENABLED || "true") !== "true") {
    return;
  }

  const schedule = process.env.LOW_STOCK_CRON || DEFAULT_SCHEDULE;

  cron.schedule(schedule, async () => {
    try {
      await runLowStockScan();
    } catch (error) {
      console.error("Low stock alert scan failed:", error.message);
    }
  });
};
