import { sendError } from "../utils/apiResponse.js";

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, { statusCode: 403, message: "Forbidden: insufficient role" });
    }

    return next();
  };
};

export const authorizeRoles = (...roles) => authorize(...roles);
