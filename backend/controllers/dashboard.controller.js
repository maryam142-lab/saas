import Product from "../models/Product.js";
import Sale from "../models/Sale.js";
import { sendSuccess } from "../utils/apiResponse.js";

const buildMonthlyRange = (monthsBack = 6) => {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth() - (monthsBack - 1), 1);
  return { start, end };
};

export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const tenantId = req.user.tenantId;
    const { start } = buildMonthlyRange(6);

    const [
      totalProducts,
      lowStockCount,
      salesTotals,
      monthlySales,
      stockByCategory,
      stockLevels,
    ] = await Promise.all([
      Product.countDocuments({ tenantId, deletedAt: null }),
      Product.countDocuments({
        tenantId,
        deletedAt: null,
        $expr: { $lte: ["$quantity", "$lowStockThreshold"] },
      }),
      Sale.aggregate([
        { $match: { tenantId, deletedAt: null } },
        {
          $group: {
            _id: null,
            totalSalesAmountCents: { $sum: "$totalAmountCents" },
            salesCount: { $sum: 1 },
          },
        },
      ]),
      Sale.aggregate([
        { $match: { tenantId, deletedAt: null, date: { $gte: start } } },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            totalAmountCents: { $sum: "$totalAmountCents" },
            salesCount: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]),
      Product.aggregate([
        { $match: { tenantId, deletedAt: null } },
        {
          $group: {
            _id: "$category",
            productCount: { $sum: 1 },
            totalStock: { $sum: "$quantity" },
          },
        },
        { $sort: { totalStock: -1 } },
      ]),
      Product.aggregate([
        { $match: { tenantId, deletedAt: null } },
        {
          $project: {
            _id: 1,
            name: 1,
            sku: 1,
            quantity: 1,
            lowStockThreshold: 1,
            isLowStock: { $lte: ["$quantity", "$lowStockThreshold"] },
          },
        },
        { $sort: { quantity: -1 } },
        { $limit: 12 },
      ]),
    ]);

    return sendSuccess(res, {
      data: {
        totals: {
          totalProducts,
          lowStockCount,
          totalSalesAmountCents: salesTotals[0]?.totalSalesAmountCents || 0,
          salesCount: salesTotals[0]?.salesCount || 0,
        },
        monthlySales,
        stockByCategory,
        stockLevels,
      },
    });
  } catch (error) {
    return next(error);
  }
};
