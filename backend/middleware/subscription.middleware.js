import Tenant from "../models/Tenant.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import { sendError } from "../utils/apiResponse.js";

const PLAN_ALIASES = {
  basic: "free",
};

const PLAN_RULES = {
  free: {
    analytics: false,
    maxUsers: 3,
    maxProducts: 100,
  },
  pro: {
    analytics: true,
    maxUsers: 25,
    maxProducts: 2000,
  },
  enterprise: {
    analytics: true,
    maxUsers: Number.POSITIVE_INFINITY,
    maxProducts: Number.POSITIVE_INFINITY,
  },
};

const normalizePlan = (plan) => PLAN_ALIASES[plan] || plan || "free";

const ensureTenant = async (req) => {
  if (req.tenant) {
    return req.tenant;
  }

  const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null }).select(
    "subscriptionPlan subscriptionStatus planExpiry businessName"
  );

  if (!tenant) {
    return null;
  }

  req.tenant = tenant;
  return tenant;
};

const isTenantSuspended = (tenant) => {
  if (tenant.subscriptionStatus === "suspended") {
    return true;
  }

  if (tenant.planExpiry && tenant.planExpiry < new Date() && tenant.subscriptionStatus !== "grace") {
    return true;
  }

  return false;
};

export const checkSubscription = (feature) => {
  return async (req, res, next) => {
    const tenant = await ensureTenant(req);
    if (!tenant) {
      return sendError(res, { statusCode: 404, message: "Tenant not found" });
    }

    if (isTenantSuspended(tenant)) {
      return sendError(res, { statusCode: 403, message: "Subscription suspended. Contact support." });
    }

    const plan = normalizePlan(tenant.subscriptionPlan);
    const planRules = PLAN_RULES[plan] || PLAN_RULES.free;

    if (feature === "analytics" && !planRules.analytics) {
      return sendError(res, {
        statusCode: 403,
        message: "Upgrade plan to access analytics",
      });
    }

    if (feature === "users_limit") {
      const usersCount = await User.countDocuments({ tenantId: req.user.tenantId, deletedAt: null });
      if (usersCount >= planRules.maxUsers) {
        return sendError(res, {
          statusCode: 403,
          message: `User limit reached for ${plan} plan`,
        });
      }
    }

    if (feature === "products_limit") {
      const productsCount = await Product.countDocuments({ tenantId: req.user.tenantId, deletedAt: null });
      if (productsCount >= planRules.maxProducts) {
        return sendError(res, {
          statusCode: 403,
          message: `Product limit reached for ${plan} plan`,
        });
      }
    }

    return next();
  };
};

