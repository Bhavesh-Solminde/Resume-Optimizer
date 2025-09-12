/**
 * Application-wide constants
 */

// User roles
const USER_ROLES = {
  USER: "user",
  ADMIN: "admin",
  MODERATOR: "moderator",
};

// User account statuses
const USER_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
  PENDING_VERIFICATION: "pending_verification",
};

// Resume file types
const RESUME_FILE_TYPES = {
  PDF: "pdf",
  DOC: "doc",
  DOCX: "docx",
  TEXT: "text",
};

// Optimization types
const OPTIMIZATION_TYPES = {
  ATS: "ats",
  KEYWORD: "keyword",
  CONTENT: "content",
  FORMAT: "format",
  COMPREHENSIVE: "comprehensive",
};

// Optimization statuses
const OPTIMIZATION_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
};

// Analysis types
const ANALYSIS_TYPES = {
  QUICK: "quick",
  DETAILED: "detailed",
  ATS: "ats",
};

// Priority levels
const PRIORITY_LEVELS = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
};

// Performance categories
const PERFORMANCE_CATEGORIES = {
  EXCELLENT: "excellent",
  GOOD: "good",
  AVERAGE: "average",
  NEEDS_IMPROVEMENT: "needs_improvement",
  POOR: "poor",
};

// File size limits (in bytes)
const FILE_SIZE_LIMITS = {
  RESUME: 10 * 1024 * 1024, // 10MB
  AVATAR: 5 * 1024 * 1024, // 5MB
  MAX_TEXT_LENGTH: 50000, // 50K characters
};

// Rate limiting windows (in milliseconds)
const RATE_LIMIT_WINDOWS = {
  API_GENERAL: 15 * 60 * 1000, // 15 minutes
  ANALYSIS: 60 * 1000, // 1 minute
  LOGIN_ATTEMPTS: 15 * 60 * 1000, // 15 minutes
  FILE_UPLOAD: 60 * 1000, // 1 minute
};

// Rate limiting max requests
const RATE_LIMITS = {
  API_GENERAL: 100, // requests per window
  ANALYSIS: 5, // requests per window
  LOGIN_ATTEMPTS: 5, // attempts per window
  FILE_UPLOAD: 10, // uploads per window
};

// Default pagination settings
const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100,
};

// User subscription limits
const SUBSCRIPTION_LIMITS = {
  FREE: {
    MAX_ANALYSES: 5,
    MAX_DAILY_ANALYSES: 3,
    MAX_RESUMES: 10,
    MAX_OPTIMIZATIONS: 50,
  },
  PREMIUM: {
    MAX_ANALYSES: -1, // Unlimited
    MAX_DAILY_ANALYSES: -1, // Unlimited
    MAX_RESUMES: -1, // Unlimited
    MAX_OPTIMIZATIONS: -1, // Unlimited
  },
};

// Email types
const EMAIL_TYPES = {
  WELCOME: "welcome",
  PASSWORD_RESET: "password_reset",
  EMAIL_VERIFICATION: "email_verification",
  UPGRADE_CONFIRMATION: "upgrade_confirmation",
  ANALYSIS_COMPLETE: "analysis_complete",
};

// Supported languages for resume content
const SUPPORTED_LANGUAGES = {
  EN: "en",
  ES: "es",
  FR: "fr",
  DE: "de",
  IT: "it",
  PT: "pt",
};

// Common skill categories
const SKILL_CATEGORIES = {
  TECHNICAL: "technical",
  SOFT: "soft",
  LANGUAGE: "language",
  CERTIFICATION: "certification",
  TOOL: "tool",
  FRAMEWORK: "framework",
};

// Resume sections
const RESUME_SECTIONS = {
  CONTACT: "contact",
  SUMMARY: "summary",
  EXPERIENCE: "experience",
  EDUCATION: "education",
  SKILLS: "skills",
  PROJECTS: "projects",
  CERTIFICATIONS: "certifications",
  LANGUAGES: "languages",
  INTERESTS: "interests",
};

// ATS scoring factors
const ATS_FACTORS = {
  STANDARD_SECTIONS: "standard_sections",
  CONTACT_INFO: "contact_info",
  SKILLS_SECTION: "skills_section",
  EXPERIENCE_SECTION: "experience_section",
  READABLE_FORMAT: "readable_format",
  KEYWORD_DENSITY: "keyword_density",
  FILE_FORMAT: "file_format",
};

// HTTP status codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

// Response statuses
const RESPONSE_STATUS = {
  SUCCESS: "success",
  FAIL: "fail",
  ERROR: "error",
};

// Log levels
const LOG_LEVELS = {
  ERROR: "error",
  WARN: "warn",
  INFO: "info",
  DEBUG: "debug",
};

// Database collection names
const COLLECTIONS = {
  USERS: "users",
  RESUMES: "resumes",
  OPTIMIZATIONS: "optimizations",
  SESSIONS: "sessions",
};

// Cache keys
const CACHE_KEYS = {
  USER_PROFILE: "user:profile:",
  USER_USAGE: "user:usage:",
  ANALYSIS_RESULT: "analysis:result:",
  AI_RESPONSE: "ai:response:",
};

// Cache TTL (Time To Live) in seconds
const CACHE_TTL = {
  SHORT: 5 * 60, // 5 minutes
  MEDIUM: 30 * 60, // 30 minutes
  LONG: 60 * 60, // 1 hour
  VERY_LONG: 24 * 60 * 60, // 24 hours
};

// AI model configurations
const AI_MODELS = {
  GPT_4O: "gpt-4o",
  GPT_4: "gpt-4",
  GPT_3_5_TURBO: "gpt-3.5-turbo",
};

// AI service responses
const AI_RESPONSES = {
  SUCCESS: "success",
  FALLBACK: "fallback",
  ERROR: "error",
  QUOTA_EXCEEDED: "quota_exceeded",
  INVALID_REQUEST: "invalid_request",
};

// Security settings
const SECURITY = {
  JWT_ALGORITHM: "HS256",
  BCRYPT_ROUNDS: 12,
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET_TIMEOUT: 60 * 60 * 1000, // 1 hour
  EMAIL_VERIFICATION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
};

// Regex patterns
const REGEX_PATTERNS = {
  EMAIL:
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/,
  PHONE: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/,
  PASSWORD_STRENGTH:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/,
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
  SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
};

// Error messages
const ERROR_MESSAGES = {
  VALIDATION: {
    REQUIRED: "This field is required",
    INVALID_EMAIL: "Please enter a valid email address",
    INVALID_PASSWORD:
      "Password must be at least 8 characters with uppercase, lowercase, number, and special character",
    PASSWORD_MISMATCH: "Passwords do not match",
    INVALID_FILE_TYPE:
      "Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed",
    FILE_TOO_LARGE: "File size exceeds maximum limit",
    CONTENT_TOO_SHORT: "Content is too short",
    CONTENT_TOO_LONG: "Content exceeds maximum length",
  },
  AUTH: {
    INVALID_CREDENTIALS: "Invalid email or password",
    TOKEN_EXPIRED: "Your session has expired. Please log in again",
    INSUFFICIENT_PERMISSIONS:
      "You do not have permission to perform this action",
    ACCOUNT_DISABLED: "Your account has been disabled",
    ALREADY_EXISTS: "An account with this email already exists",
  },
  GENERAL: {
    NOT_FOUND: "Resource not found",
    SERVER_ERROR: "Internal server error. Please try again later",
    SERVICE_UNAVAILABLE: "Service temporarily unavailable",
    RATE_LIMIT_EXCEEDED: "Too many requests. Please try again later",
    INVALID_REQUEST: "Invalid request parameters",
  },
};

// Success messages
const SUCCESS_MESSAGES = {
  AUTH: {
    SIGNUP_SUCCESS: "Account created successfully",
    LOGIN_SUCCESS: "Logged in successfully",
    LOGOUT_SUCCESS: "Logged out successfully",
    PASSWORD_CHANGED: "Password changed successfully",
    PROFILE_UPDATED: "Profile updated successfully",
  },
  RESUME: {
    CREATED: "Resume created successfully",
    UPDATED: "Resume updated successfully",
    DELETED: "Resume deleted successfully",
    UPLOADED: "Resume uploaded successfully",
  },
  ANALYSIS: {
    COMPLETED: "Analysis completed successfully",
    FEEDBACK_ADDED: "Feedback added successfully",
  },
};

module.exports = {
  USER_ROLES,
  USER_STATUS,
  RESUME_FILE_TYPES,
  OPTIMIZATION_TYPES,
  OPTIMIZATION_STATUS,
  ANALYSIS_TYPES,
  PRIORITY_LEVELS,
  PERFORMANCE_CATEGORIES,
  FILE_SIZE_LIMITS,
  RATE_LIMIT_WINDOWS,
  RATE_LIMITS,
  PAGINATION_DEFAULTS,
  SUBSCRIPTION_LIMITS,
  EMAIL_TYPES,
  SUPPORTED_LANGUAGES,
  SKILL_CATEGORIES,
  RESUME_SECTIONS,
  ATS_FACTORS,
  HTTP_STATUS,
  RESPONSE_STATUS,
  LOG_LEVELS,
  COLLECTIONS,
  CACHE_KEYS,
  CACHE_TTL,
  AI_MODELS,
  AI_RESPONSES,
  SECURITY,
  REGEX_PATTERNS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
};
