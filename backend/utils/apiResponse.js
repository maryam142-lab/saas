export const sendSuccess = (res, { data = null, meta = null, statusCode = 200 } = {}) => {
  return res.status(statusCode).json({
    data,
    meta,
    error: null,
  });
};

export const sendError = (res, { message = "Bad request", statusCode = 400, details = null } = {}) => {
  return res.status(statusCode).json({
    data: null,
    meta: null,
    error: {
      message,
      details,
    },
  });
};
