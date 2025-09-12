const config = require("./env");

class Logger {
  constructor() {
    this.isDevelopment = config.NODE_ENV === "development";
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const levelUpper = level.toUpperCase();

    if (this.isDevelopment) {
      // Colorful console output for development
      const colors = {
        ERROR: "\x1b[31m", // Red
        WARN: "\x1b[33m", // Yellow
        INFO: "\x1b[36m", // Cyan
        DEBUG: "\x1b[35m", // Magenta
        RESET: "\x1b[0m", // Reset
      };

      const color = colors[levelUpper] || colors.INFO;
      const metaStr =
        Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";

      return `${color}[${timestamp}] ${levelUpper}:${colors.RESET} ${message}${metaStr}`;
    } else {
      // JSON format for production
      return JSON.stringify({
        timestamp,
        level: levelUpper,
        message,
        ...meta,
      });
    }
  }

  error(message, meta = {}) {
    console.error(this.formatMessage("error", message, meta));
  }

  warn(message, meta = {}) {
    console.warn(this.formatMessage("warn", message, meta));
  }

  info(message, meta = {}) {
    console.info(this.formatMessage("info", message, meta));
  }

  debug(message, meta = {}) {
    if (this.isDevelopment) {
      console.debug(this.formatMessage("debug", message, meta));
    }
  }

  // HTTP request logging middleware
  requestLogger() {
    return (req, res, next) => {
      const start = Date.now();

      res.on("finish", () => {
        const duration = Date.now() - start;
        const level = res.statusCode >= 400 ? "error" : "info";

        this[level](`${req.method} ${req.originalUrl}`, {
          statusCode: res.statusCode,
          duration: `${duration}ms`,
          userAgent: req.get("User-Agent"),
          ip: req.ip || req.connection.remoteAddress,
        });
      });

      next();
    };
  }
}

const logger = new Logger();

module.exports = logger;
