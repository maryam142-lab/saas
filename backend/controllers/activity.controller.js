import AuditLog from "../models/AuditLog.js";
import { sendSuccess } from "../utils/apiResponse.js";

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const listActivityLogs = async (req, res, next) => {
  try {
    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, 20), 100);
    const skip = (page - 1) * limit;
    const action = String(req.query.action || "").trim();

    const filter = {
      tenantId: req.user.tenantId,
      deletedAt: null,
      ...(action ? { action } : {}),
    };

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("userId", "name email role")
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    const pages = Math.ceil(total / limit) || 1;

    return sendSuccess(res, {
      data: logs,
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
