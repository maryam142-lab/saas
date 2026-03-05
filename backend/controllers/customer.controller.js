import Sale from "../models/Sale.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const listCustomers = async (req, res, next) => {
  try {
    const customers = await Sale.aggregate([
      {
        $match: {
          tenantId: req.user.tenantId,
          deletedAt: null,
          customerEmail: { $nin: [null, ""] },
        },
      },
      { $sort: { date: -1 } },
      {
        $group: {
          _id: "$customerEmail",
          customerEmail: { $first: "$customerEmail" },
          customerName: { $first: "$customerName" },
          ordersCount: { $sum: 1 },
          totalSpentCents: { $sum: "$totalAmountCents" },
          lastOrderDate: { $max: "$date" },
        },
      },
      { $sort: { lastOrderDate: -1 } },
    ]);

    return sendSuccess(res, { data: customers });
  } catch (error) {
    return next(error);
  }
};
