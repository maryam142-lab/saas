import Tenant from "../models/Tenant.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import { writeAuditLog } from "../services/audit.service.js";

export const getTenantProfile = async (req, res, next) => {
  try {
    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null });
    if (!tenant) {
      return sendError(res, { statusCode: 404, message: "Tenant not found" });
    }

    return sendSuccess(res, { data: tenant });
  } catch (error) {
    return next(error);
  }
};

export const updateTenantSubscription = async (req, res, next) => {
  try {
    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null });
    if (!tenant) {
      return sendError(res, { statusCode: 404, message: "Tenant not found" });
    }

    const before = {
      subscriptionPlan: tenant.subscriptionPlan,
      subscriptionStatus: tenant.subscriptionStatus,
      planExpiry: tenant.planExpiry,
    };

    tenant.subscriptionPlan = req.body.subscriptionPlan;
    if (req.body.subscriptionStatus) {
      tenant.subscriptionStatus = req.body.subscriptionStatus;
    }
    if (req.body.planExpiry !== undefined) {
      tenant.planExpiry = req.body.planExpiry;
    }

    await tenant.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "subscription_updated",
      targetId: tenant._id,
      details: {
        before,
        after: {
          subscriptionPlan: tenant.subscriptionPlan,
          subscriptionStatus: tenant.subscriptionStatus,
          planExpiry: tenant.planExpiry,
        },
      },
      req,
    });

    return sendSuccess(res, { data: tenant });
  } catch (error) {
    return next(error);
  }
};

export const updateTenantProfile = async (req, res, next) => {
  try {
    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null });
    if (!tenant) {
      return sendError(res, { statusCode: 404, message: "Tenant not found" });
    }

    const before = {
      businessName: tenant.businessName,
      category: tenant.category,
    };

    tenant.businessName = req.body.businessName;
    tenant.category = req.body.category;
    await tenant.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "tenant_profile_updated",
      targetId: tenant._id,
      details: { before, after: { businessName: tenant.businessName, category: tenant.category } },
      req,
    });

    return sendSuccess(res, { data: tenant });
  } catch (error) {
    return next(error);
  }
};
