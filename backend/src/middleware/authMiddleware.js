const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { User } = require("../models");
const config = require("../config/env");
const logger = require("../config/logger");

/**
 * JWT Authentication Middleware
 * Verifies JWT tokens and attaches user to request
 */
const authenticateToken = async (req, res, next) => {
  try {
    // Get token from header or cookies
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in! Please log in to get access.",
      });
    }

    // Verify token
    const decoded = jwt.verify(token, config.JWT_SECRET);

    // Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: "fail",
        message: "The user belonging to this token no longer exists.",
      });
    }

    // Check if user is active
    if (!currentUser.isActive) {
      return res.status(401).json({
        status: "fail",
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    // Grant access to protected route
    req.user = currentUser;
    next();
  } catch (error) {
    logger.error("Authentication error", { error: error.message });

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        status: "fail",
        message: "Invalid token. Please log in again!",
      });
    } else if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        status: "fail",
        message: "Your token has expired! Please log in again.",
      });
    }

    return res.status(500).json({
      status: "error",
      message: "Something went wrong during authentication",
    });
  }
};

/**
 * Optional Authentication Middleware
 * Attaches user if token is valid, but doesn't require authentication
 */
const optionalAuth = async (req, res, next) => {
  try {
    // Get token from header or cookies
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    if (!token) {
      return next();
    }

    // Verify token
    const decoded = jwt.verify(token, config.JWT_SECRET);

    // Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (currentUser && currentUser.isActive) {
      req.user = currentUser;
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};

/**
 * Check if user can perform analysis
 */
const checkAnalysisLimits = async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "Authentication required",
      });
    }

    if (!user.canAnalyze()) {
      const usage = user.getRemainingAnalyses();
      return res.status(429).json({
        status: "fail",
        message: "Analysis limit reached",
        usageLimit: true,
        usage: usage,
      });
    }

    next();
  } catch (error) {
    logger.error("Analysis limits check error", { error: error.message });
    res.status(500).json({
      status: "error",
      message: "Error checking analysis limits",
    });
  }
};

/**
 * Restrict access to premium users only
 */
const requirePremium = (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "Authentication required",
      });
    }

    if (!user.isPremium) {
      return res.status(403).json({
        status: "fail",
        message: "Premium subscription required for this feature",
        upgrade: true,
      });
    }

    next();
  } catch (error) {
    logger.error("Premium check error", { error: error.message });
    res.status(500).json({
      status: "error",
      message: "Error checking premium status",
    });
  }
};

/**
 * Rate limiting middleware configurations
 */
const createRateLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: config.API_RATE_LIMIT_WINDOW_MS,
    max: config.API_RATE_LIMIT_MAX_REQUESTS,
    message: {
      status: "error",
      message: "Too many requests from this IP, please try again later.",
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === "/api/health";
    },
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise IP
      return req.user?.id || req.ip;
    },
  };

  return rateLimit({ ...defaultOptions, ...options });
};

// General API rate limiter
const apiLimiter = createRateLimiter();

// Stricter rate limiter for analysis endpoints
const analysisLimiter = createRateLimiter({
  windowMs: config.ANALYSIS_RATE_LIMIT_WINDOW_MS,
  max: config.ANALYSIS_RATE_LIMIT_MAX_REQUESTS,
  message: {
    status: "error",
    message: "Too many analysis requests, please wait before trying again.",
  },
});

// Login attempt rate limiter
const loginAttemptLimiter = createRateLimiter({
  windowMs: config.LOGIN_RATE_LIMIT_WINDOW_MS,
  max: config.LOGIN_RATE_LIMIT_MAX_ATTEMPTS,
  message: {
    status: "error",
    message: "Too many login attempts, please try again later.",
  },
  skipSuccessfulRequests: true, // Don't count successful requests
});

// File upload rate limiter
const uploadLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 uploads per minute
  message: {
    status: "error",
    message: "Too many file uploads, please wait before uploading again.",
  },
});

/**
 * Role-based access control middleware
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    const user = req.user;

    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "Authentication required",
      });
    }

    if (!roles.includes(user.role || "user")) {
      return res.status(403).json({
        status: "fail",
        message: "You do not have permission to perform this action",
      });
    }

    next();
  };
};

/**
 * Middleware to ensure user owns the resource
 */
const ensureOwnership = (resourceParam = "id", resourceModel) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      const resourceId = req.params[resourceParam];

      if (!user) {
        return res.status(401).json({
          status: "fail",
          message: "Authentication required",
        });
      }

      if (!resourceId) {
        return res.status(400).json({
          status: "fail",
          message: "Resource ID required",
        });
      }

      // Check if resource belongs to user
      const resource = await resourceModel.findOne({
        _id: resourceId,
        user: user._id,
      });

      if (!resource) {
        return res.status(404).json({
          status: "fail",
          message: "Resource not found or access denied",
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      logger.error("Ownership check error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error checking resource ownership",
      });
    }
  };
};

module.exports = {
  authenticateToken,
  optionalAuth,
  checkAnalysisLimits,
  requirePremium,
  apiLimiter,
  analysisLimiter,
  loginAttemptLimiter,
  uploadLimiter,
  restrictTo,
  ensureOwnership,
};
