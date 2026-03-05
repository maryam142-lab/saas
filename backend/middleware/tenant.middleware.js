import { sendError } from "../utils/apiResponse.js";

export const attachTenantFilter = (req, _res, next) => {
  req.tenantFilter = { tenantId: req.user.tenantId, deletedAt: null };
  next();
};

export const enforceTenantBody = (req, _res, next) => {
  req.body.tenantId = req.user.tenantId;
  next();
};

export const enforceTenantParam = (model) => {
  return async (req, res, next) => {
    const resource = await model.findOne({
      _id: req.params.id,
      tenantId: req.user.tenantId,
      deletedAt: null,
    });

    if (!resource) {
      return sendError(res, { statusCode: 404, message: "Resource not found" });
    }

    req.resource = resource;
    return next();
  };
};
