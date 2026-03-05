import User from "../models/User.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import { writeAuditLog } from "../services/audit.service.js";

export const listUsers = async (req, res, next) => {
  try {
    const users = await User.find({
      tenantId: req.user.tenantId,
      deletedAt: null,
    })
      .select("_id name email role createdAt")
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { data: users });
  } catch (error) {
    return next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      tenantId: req.user.tenantId,
      deletedAt: null,
    });

    if (!user) {
      return sendError(res, { statusCode: 404, message: "User not found" });
    }

    if (String(user._id) === String(req.user.id)) {
      return sendError(res, { statusCode: 400, message: "You cannot change your own role" });
    }

    const previousRole = user.role;
    user.role = req.body.role;
    await user.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "user_role_updated",
      targetId: user._id,
      details: { previousRole, newRole: user.role, email: user.email },
      req,
    });

    return sendSuccess(res, {
      data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
};

export const softDeleteUser = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      tenantId: req.user.tenantId,
      deletedAt: null,
    });

    if (!user) {
      return sendError(res, { statusCode: 404, message: "User not found" });
    }

    if (String(user._id) === String(req.user.id)) {
      return sendError(res, { statusCode: 400, message: "You cannot delete your own account" });
    }

    user.deletedAt = new Date();
    await user.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "user_soft_deleted",
      targetId: user._id,
      details: { email: user.email, role: user.role },
      req,
    });

    return sendSuccess(res, { data: { message: "User deleted" } });
  } catch (error) {
    return next(error);
  }
};

