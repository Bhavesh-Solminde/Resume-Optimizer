const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const hpp = require("hpp");

const logger = require("./config/logger");
const Database = require("./config/db");
const ENV = require("./config/env");
const { RATE_LIMIT_WINDOWS, RATE_LIMITS } = require("./utils/constants");

// Import middleware
const { globalErrorHandler } = require("./middleware/errorHandler");

// Import routes
const authRoutes = require("./routes/authRoutes");
const resumeRoutes = require("./routes/resumeRoutes");
const optimizeRoutes = require("./routes/optimizeRoutes");

class App {
  constructor() {
    this.app = express();
    this.database = new Database();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  setupMiddleware() {
    // Trust proxy for accurate IP addresses behind reverse proxy
    this.app.set("trust proxy", 1);

    // Security middleware
    this.app.use(
      helmet({
        crossOriginEmbedderPolicy: false,
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
          },
        },
      })
    );

    // CORS configuration
    const corsOptions = {
      origin:
        ENV.NODE_ENV === "production"
          ? ENV.FRONTEND_URL.split(",")
          : [
              "http://localhost:3000",
              "http://localhost:5173",
              "http://127.0.0.1:3000",
              "http://127.0.0.1:5173",
            ],
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      optionsSuccessStatus: 200,
    };
    this.app.use(cors(corsOptions));

    // General rate limiting
    const generalLimiter = rateLimit({
      windowMs: RATE_LIMIT_WINDOWS.API_GENERAL,
      max: RATE_LIMITS.API_GENERAL,
      message: {
        error: "Too many requests from this IP, please try again later.",
        retryAfter: Math.ceil(RATE_LIMIT_WINDOWS.API_GENERAL / 1000 / 60),
      },
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({
          error: "Too many requests from this IP, please try again later.",
          retryAfter: Math.ceil(RATE_LIMIT_WINDOWS.API_GENERAL / 1000 / 60),
        });
      },
    });
    this.app.use("/api/", generalLimiter);

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Data sanitization middleware
    this.app.use(mongoSanitize());
    this.app.use(xss());
    this.app.use(
      hpp({
        whitelist: ["sort", "fields", "page", "limit"],
      })
    );

    // Compression middleware
    this.app.use(compression());

    // Request logging middleware
    this.app.use((req, res, next) => {
      const start = Date.now();

      res.on("finish", () => {
        const duration = Date.now() - start;
        const logLevel = res.statusCode >= 400 ? "warn" : "info";

        logger[logLevel](`${req.method} ${req.originalUrl}`, {
          statusCode: res.statusCode,
          duration: `${duration}ms`,
          ip: req.ip,
          userAgent: req.get("User-Agent"),
          ...(req.user && { userId: req.user.id }),
        });
      });

      next();
    });

    // API documentation route
    this.app.get("/api/health", (req, res) => {
      res.status(200).json({
        status: "success",
        message: "Resume Optimizer API is running",
        environment: ENV.NODE_ENV,
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || "1.0.0",
      });
    });
  }

  setupRoutes() {
    // API routes
    this.app.use("/api/auth", authRoutes);
    this.app.use("/api/resumes", resumeRoutes);
    this.app.use("/api/optimize", optimizeRoutes);

    // 404 handler for API routes
    this.app.all("/api/*", (req, res) => {
      logger.warn(`API endpoint not found: ${req.method} ${req.originalUrl}`);
      res.status(404).json({
        status: "fail",
        message: `Endpoint ${req.method} ${req.originalUrl} not found`,
      });
    });

    // Root route
    this.app.get("/", (req, res) => {
      res.status(200).json({
        status: "success",
        message: "Welcome to Resume Optimizer API",
        documentation: "/api/health",
        version: process.env.npm_package_version || "1.0.0",
      });
    });

    // Catch all other routes
    this.app.all("*", (req, res) => {
      logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
      res.status(404).json({
        status: "fail",
        message: `Route ${req.method} ${req.originalUrl} not found`,
      });
    });
  }

  setupErrorHandling() {
    // Global error handler (must be last middleware)
    this.app.use(globalErrorHandler);
  }

  async connectDatabase() {
    try {
      await this.database.connect();
      logger.info("Database connected successfully");
    } catch (error) {
      logger.error("Failed to connect to database:", error);
      throw error;
    }
  }

  async disconnectDatabase() {
    try {
      await this.database.disconnect();
      logger.info("Database disconnected successfully");
    } catch (error) {
      logger.error("Error disconnecting from database:", error);
    }
  }

  getApp() {
    return this.app;
  }

  async setupGracefulShutdown() {
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Starting graceful shutdown...`);

      try {
        await this.disconnectDatabase();
        logger.info("Graceful shutdown completed");
        process.exit(0);
      } catch (error) {
        logger.error("Error during graceful shutdown:", error);
        process.exit(1);
      }
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    process.on("uncaughtException", (error) => {
      logger.error("Uncaught Exception:", error);
      shutdown("uncaughtException");
    });

    process.on("unhandledRejection", (reason, promise) => {
      logger.error("Unhandled Rejection at:", promise, "reason:", reason);
      shutdown("unhandledRejection");
    });
  }
}

module.exports = App;
