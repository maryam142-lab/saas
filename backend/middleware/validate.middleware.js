import { sendError } from "../utils/apiResponse.js";

export const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));

      return sendError(res, {
        statusCode: 400,
        message: "Validation failed",
        details,
      });
    }

    req.body = result.data;
    return next();
  };
};
