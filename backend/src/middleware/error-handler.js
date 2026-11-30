const env = require("../config/env");
const AppError = require("../errors/app-error");

function notFoundHandler(req, res, next) {
  next(new AppError(404, "NOT_FOUND", "The requested resource was not found."));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {})
      }
    });
    return;
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({ error: { code: "INVALID_JSON", message: "The request body is not valid JSON." } });
    return;
  }

  if (error.type === "entity.too.large") {
    res.status(413).json({ error: { code: "REQUEST_TOO_LARGE", message: "The request body is too large." } });
    return;
  }

  console.error("Unhandled request error.", error);
  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
      ...(env.NODE_ENV !== "production" ? { details: error.message } : {})
    }
  });
}

module.exports = { notFoundHandler, errorHandler };
