const logger = require("../config/logger");
const config = require("../config/env");

/**
 * Global error handling middleware
 * Catches all errors and sends appropriate responses
 */
const globalErrorHandler = (err, req, res, next) => {
  // Set default error properties
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  // Log error details
  logger.error("Global error handler", {
    error: err.message,
    stack: err.stack,
    statusCode: err.statusCode,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
    ip: req.ip,
  });

  // Send different error responses based on environment
  if (config.NODE_ENV === "production") {
    sendErrorProd(err, res);
  } else {
    sendErrorDev(err, res);
  }
};

/**
 * Send error response in development
 */
const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    status: err.status,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

/**
 * Send error response in production
 */
const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  } else {
    // Programming or other unknown error: don't leak error details
    res.status(500).json({
      status: "error",
      message: "Something went wrong!",
    });
  }
};

/**
 * Handle specific error types
 */
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}.`;
  return new AppError(message, 400);
};

const handleDuplicateFieldsDB = (err) => {
  const value = err.errmsg
    ? err.errmsg.match(/(["'])(\\?.)*?\1/)[0]
    : "duplicate value";
  const message = `Duplicate field value: ${value}. Please use another value!`;
  return new AppError(message, 400);
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `Invalid input data. ${errors.join(". ")}`;
  return new AppError(message, 400);
};

const handleJWTError = () =>
  new AppError("Invalid token. Please log in again!", 401);

const handleJWTExpiredError = () =>
  new AppError("Your token has expired! Please log in again.", 401);

/**
 * Custom Application Error class
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Async error wrapper
 * Catches async errors and passes them to global error handler
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

/**
 * Handle 404 errors for undefined routes
 */
const handleNotFound = (req, res, next) => {
  const err = new AppError(
    `Can't find ${req.originalUrl} on this server!`,
    404
  );
  next(err);
};

/**
 * Validation error handler
 */
const handleValidationError = (validationResult) => {
  if (!validationResult.isEmpty()) {
    const errors = validationResult.array();
    const message = errors.map((error) => error.msg).join(". ");
    throw new AppError(message, 400);
  }
};

/**
 * MongoDB error handler
 */
const handleMongoError = (err, req, res, next) => {
  if (err.name === "CastError") {
    err = handleCastErrorDB(err);
  } else if (err.code === 11000) {
    err = handleDuplicateFieldsDB(err);
  } else if (err.name === "ValidationError") {
    err = handleValidationErrorDB(err);
  } else if (err.name === "JsonWebTokenError") {
    err = handleJWTError();
  } else if (err.name === "TokenExpiredError") {
    err = handleJWTExpiredError();
  }

  next(err);
};

/**
 * Request timeout handler
 */
const timeoutHandler = (timeout = 30000) => {
  return (req, res, next) => {
    // Set timeout for request
    req.setTimeout(timeout, () => {
      const err = new AppError("Request timeout", 408);
      next(err);
    });

    // Set timeout for response
    res.setTimeout(timeout, () => {
      const err = new AppError("Response timeout", 408);
      next(err);
    });

    next();
  };
};

/**
 * Request size limiter
 */
const requestSizeLimiter = (maxSize = "10mb") => {
  return (req, res, next) => {
    if (
      req.headers["content-length"] &&
      parseInt(req.headers["content-length"]) > parseSize(maxSize)
    ) {
      const err = new AppError("Request entity too large", 413);
      return next(err);
    }
    next();
  };
};

/**
 * Helper function to parse size strings
 */
const parseSize = (size) => {
  const units = { b: 1, kb: 1024, mb: 1024 * 1024, gb: 1024 * 1024 * 1024 };
  const match = size
    .toString()
    .toLowerCase()
    .match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)$/);

  if (!match) {
    throw new Error("Invalid size format");
  }

  return parseFloat(match[1]) * units[match[2]];
};

/**
 * Graceful shutdown handler
 */
const gracefulShutdown = (server) => {
  return (signal) => {
    logger.info(`Received ${signal}. Graceful shutdown starting...`);

    server.close((err) => {
      if (err) {
        logger.error("Error during server shutdown", { error: err.message });
        process.exit(1);
      }

      logger.info("Server closed successfully");
      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error("Forcing shutdown after timeout");
      process.exit(1);
    }, 10000);
  };
};

module.exports = {
  globalErrorHandler,
  AppError,
  catchAsync,
  handleNotFound,
  handleValidationError,
  handleMongoError,
  timeoutHandler,
  requestSizeLimiter,
  gracefulShutdown,
};
