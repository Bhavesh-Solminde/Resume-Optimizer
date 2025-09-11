const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return next();
  }

  // Check for JWT token in header
  const token = req.headers.authorization?.startsWith("Bearer")
    ? req.headers.authorization.split(" ")[1]
    : null;

  if (!token) {
    return res.status(401).json({
      status: "fail",
      message: "You are not logged in! Please log in to get access.",
    });
  }

  // Verify token
  jwt.verify(
    token,
    process.env.JWT_SECRET || "fallback-secret",
    async (err, decoded) => {
      if (err) {
        return res.status(401).json({
          status: "fail",
          message: "Invalid token. Please log in again!",
        });
      }

      try {
        // Check if user still exists
        const currentUser = await User.findById(decoded.id);
        if (!currentUser) {
          return res.status(401).json({
            status: "fail",
            message: "The user belonging to this token does no longer exist.",
          });
        }

        // Grant access to protected route
        req.user = currentUser;
        next();
      } catch (error) {
        return res.status(500).json({
          status: "error",
          message: "Something went wrong during authentication",
        });
      }
    }
  );
};

// Check if user is premium
const isPremium = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      status: "fail",
      message: "You must be logged in to access this feature.",
    });
  }

  if (!req.user.isPremium) {
    return res.status(403).json({
      status: "fail",
      message: "This feature is only available for premium users.",
    });
  }

  next();
};

// Check analysis limits
const checkAnalysisLimits = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      status: "fail",
      message: "You must be logged in to analyze resumes.",
    });
  }

  if (!req.user.canAnalyze()) {
    return res.status(403).json({
      status: "fail",
      message: `You have reached your analysis limit of ${req.user.maxAnalyses}. Please upgrade to premium for unlimited analyses.`,
      analysisCount: req.user.analysisCount,
      maxAnalyses: req.user.maxAnalyses,
    });
  }

  next();
};

// Rate limiting for login attempts
const loginAttemptLimiter = require("express-rate-limit")({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: {
    status: "error",
    message: "Too many login attempts, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// General API rate limiter
const apiLimiter = require("express-rate-limit")({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    status: "error",
    message: "Too many requests, please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiter for AI analysis
const analysisLimiter = require("express-rate-limit")({
  windowMs: 60 * 1000, // 1 minute
  max: 3, // limit each IP to 3 analysis requests per minute
  message: {
    status: "error",
    message: "Too many analysis requests, please wait before trying again.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  isAuthenticated,
  isPremium,
  checkAnalysisLimits,
  loginAttemptLimiter,
  apiLimiter,
  analysisLimiter,
};
