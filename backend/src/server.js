#!/usr/bin/env node

/**
 * Resume Optimizer Server Entry Point
 * Handles server startup, graceful shutdown, and error handling
 */

const App = require("./app");
const logger = require("./config/logger");
const ENV = require("./config/env");

class Server {
  constructor() {
    this.app = new App();
    this.server = null;
    this.port = ENV.PORT || 3000;
    this.host = ENV.HOST || "0.0.0.0";
  }

  async start() {
    try {
      // Connect to database first
      await this.app.connectDatabase();

      // Start the HTTP server
      this.server = this.app.getApp().listen(this.port, this.host, () => {
        logger.info(`🚀 Resume Optimizer Server started successfully`);
        logger.info(`📍 Server running on: http://${this.host}:${this.port}`);
        logger.info(`🌍 Environment: ${ENV.NODE_ENV}`);
        logger.info(`📊 Process ID: ${process.pid}`);
        logger.info(
          `💾 Memory Usage: ${Math.round(
            process.memoryUsage().heapUsed / 1024 / 1024
          )} MB`
        );

        if (ENV.NODE_ENV === "development") {
          logger.info(
            `🔗 API Health Check: http://localhost:${this.port}/api/health`
          );
          logger.info(`🎯 API Base URL: http://localhost:${this.port}/api`);
        }
      });

      // Handle server errors
      this.server.on("error", (error) => {
        if (error.syscall !== "listen") {
          throw error;
        }

        const bind =
          typeof this.port === "string"
            ? `Pipe ${this.port}`
            : `Port ${this.port}`;

        switch (error.code) {
          case "EACCES":
            logger.error(`${bind} requires elevated privileges`);
            process.exit(1);
            break;
          case "EADDRINUSE":
            logger.error(`${bind} is already in use`);
            process.exit(1);
            break;
          default:
            throw error;
        }
      });

      // Setup graceful shutdown handlers
      await this.app.setupGracefulShutdown();
      this.setupServerShutdown();
    } catch (error) {
      logger.error("Failed to start server:", error);
      process.exit(1);
    }
  }

  setupServerShutdown() {
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Closing HTTP server...`);

      if (this.server) {
        this.server.close((error) => {
          if (error) {
            logger.error("Error closing HTTP server:", error);
          } else {
            logger.info("HTTP server closed successfully");
          }
        });
      }
    };

    // Override the app's shutdown handlers to include server closing
    process.removeAllListeners("SIGTERM");
    process.removeAllListeners("SIGINT");

    process.on("SIGTERM", async () => {
      await shutdown("SIGTERM");
      // Let the app handle database disconnection and final exit
    });

    process.on("SIGINT", async () => {
      await shutdown("SIGINT");
      // Let the app handle database disconnection and final exit
    });
  }

  async stop() {
    if (this.server) {
      return new Promise((resolve, reject) => {
        this.server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }
  }
}

// Start server if this file is run directly
if (require.main === module) {
  const server = new Server();
  server.start().catch((error) => {
    logger.error("Server startup failed:", error);
    process.exit(1);
  });
}

module.exports = Server;
