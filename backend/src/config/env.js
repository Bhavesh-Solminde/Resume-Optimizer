const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

module.exports = {
  // Server Configuration
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: process.env.PORT || 5000,

  // Database Configuration
  MONGODB_URI:
    process.env.MONGODB_URI || "mongodb://localhost:27017/resume-optimizer",

  // JWT Configuration
  JWT_SECRET:
    process.env.JWT_SECRET || "fallback-secret-key-change-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  JWT_COOKIE_EXPIRES_IN: process.env.JWT_COOKIE_EXPIRES_IN || 7,

  // Session Configuration
  SESSION_SECRET:
    process.env.SESSION_SECRET ||
    "fallback-session-secret-change-in-production",

  // OpenAI Configuration
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,

  // Client URL
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",

  // Google OAuth
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,

  // Rate Limiting
  API_RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  API_RATE_LIMIT_MAX_REQUESTS: 100, // per window
  ANALYSIS_RATE_LIMIT_WINDOW_MS: 60 * 1000, // 1 minute
  ANALYSIS_RATE_LIMIT_MAX_REQUESTS: 5, // per window
  LOGIN_RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  LOGIN_RATE_LIMIT_MAX_ATTEMPTS: 5, // per window

  // File Upload
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB

  // User Limits
  FREE_TIER_MAX_ANALYSES: 5,
  FREE_TIER_MAX_DAILY_ANALYSES: 3,
};
