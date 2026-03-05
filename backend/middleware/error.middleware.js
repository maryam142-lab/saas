import { sendError } from "../utils/apiResponse.js";

export const notFound = (req, res, _next) => {
  return sendError(res, { statusCode: 404, message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (error, _req, res, _next) => {
  const statusCode = error.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);

  return res.status(statusCode).json({
    data: null,
    meta: null,
    error: {
      message: error.message || "Internal server error",
      code: error.code || null,
      details: error.details || null,
      stack: process.env.NODE_ENV === "production" ? undefined : error.stack,
    },
  });
};
