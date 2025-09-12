const { optimizer, aiService } = require("../services");
const { User, Resume, Optimization } = require("../models");
const logger = require("../config/logger");

class OptimizeController {
  /**
   * Stream resume analysis
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async streamAnalysis(req, res) {
    try {
      const { resumeText, jobDescription = "" } = req.body;
      const user = req.user;

      // Validation
      if (!resumeText) {
        return res.status(400).json({
          status: "fail",
          message: "Resume text is required",
        });
      }

      // Check usage limits
      if (!user.canAnalyze()) {
        const usage = user.getRemainingAnalyses();
        return res.status(429).json({
          status: "fail",
          message: "Analysis limit reached",
          usageLimit: true,
          usage: usage,
        });
      }

      // Set SSE headers
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Cache-Control",
      });

      logger.info("Starting streaming analysis", {
        userId: user._id,
        resumeLength: resumeText.length,
        hasJobDescription: !!jobDescription,
      });

      try {
        // Stream the optimization analysis
        for await (const chunk of optimizer.streamOptimization(
          user._id,
          resumeText,
          jobDescription
        )) {
          if (chunk.error) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            res.end();
            return;
          }

          if (chunk.text) {
            res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
          }

          if (chunk.event === "done") {
            res.write(`data: ${JSON.stringify({ event: "done" })}\n\n`);
            break;
          }
        }

        // Increment user's analysis count on successful completion
        await user.incrementAnalysisCount();

        logger.info("Streaming analysis completed", {
          userId: user._id,
        });

        res.end();
      } catch (streamError) {
        logger.error("Streaming analysis failed", {
          error: streamError.message,
          userId: user._id,
        });

        res.write(
          `data: ${JSON.stringify({
            error: "Analysis failed. Please try again.",
          })}\n\n`
        );
        res.end();
      }
    } catch (error) {
      logger.error("Stream analysis error", {
        error: error.message,
        userId: req.user._id,
      });

      if (!res.headersSent) {
        res.status(500).json({
          status: "error",
          message: "Analysis failed. Please try again.",
        });
      }
    }
  }

  /**
   * Quick score calculation
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async quickScore(req, res) {
    try {
      const { resumeText, jobDescriptionText } = req.body;

      if (!resumeText || !jobDescriptionText) {
        return res.status(400).json({
          status: "fail",
          message: "Resume text and job description are required",
        });
      }

      logger.info("Quick score calculation requested", {
        userId: req.user._id,
        resumeLength: resumeText.length,
        jobDescriptionLength: jobDescriptionText.length,
      });

      const score = await aiService.calculateQuickScore(
        resumeText,
        jobDescriptionText
      );

      res.status(200).json({
        status: "success",
        data: {
          score: Math.min(Math.max(score, 0), 100),
        },
      });
    } catch (error) {
      logger.error("Quick score error", {
        error: error.message,
        userId: req.user._id,
      });

      res.status(500).json({
        status: "error",
        message: "Score calculation failed",
        data: {
          score: 65, // Fallback score
        },
      });
    }
  }

  /**
   * Complete resume optimization
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async optimizeResume(req, res) {
    try {
      const {
        resumeId,
        jobDescription,
        optimizationType = "comprehensive",
      } = req.body;
      const user = req.user;

      // Validation
      if (!resumeId || !jobDescription) {
        return res.status(400).json({
          status: "fail",
          message: "Resume ID and job description are required",
        });
      }

      // Check usage limits
      if (!user.canAnalyze()) {
        const usage = user.getRemainingAnalyses();
        return res.status(429).json({
          status: "fail",
          message: "Analysis limit reached",
          usageLimit: true,
          usage: usage,
        });
      }

      // Find the resume
      const resume = await Resume.findOne({
        _id: resumeId,
        user: user._id,
        isActive: true,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "Resume not found",
        });
      }

      logger.info("Starting resume optimization", {
        userId: user._id,
        resumeId,
        optimizationType,
      });

      // Perform optimization
      const optimizationResult = await optimizer.optimizeResume(
        user._id,
        resumeId,
        resume.content,
        jobDescription,
        optimizationType
      );

      if (!optimizationResult.success) {
        return res.status(500).json({
          status: "error",
          message: optimizationResult.error,
        });
      }

      // Add analysis to resume
      if (optimizationResult.result.review?.score) {
        await resume.addAnalysis(
          jobDescription,
          optimizationResult.result.review.score,
          optimizationResult.result,
          optimizationType
        );
      }

      // Increment user's analysis count
      await user.incrementAnalysisCount();

      logger.info("Resume optimization completed", {
        userId: user._id,
        resumeId,
        optimizationId: optimizationResult.optimization._id,
        score: optimizationResult.result.review?.score,
      });

      res.status(200).json({
        status: "success",
        message: "Resume optimization completed",
        data: {
          optimization: optimizationResult.optimization,
          result: optimizationResult.result,
        },
      });
    } catch (error) {
      logger.error("Optimize resume error", {
        error: error.message,
        userId: req.user._id,
        resumeId: req.body.resumeId,
      });

      res.status(500).json({
        status: "error",
        message: "Optimization failed. Please try again.",
      });
    }
  }

  /**
   * Get optimization history
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getOptimizationHistory(req, res) {
    try {
      const { limit = 20 } = req.query;
      const userId = req.user._id;

      const optimizations = await Optimization.getUserOptimizations(
        userId,
        parseInt(limit)
      );

      logger.info("Optimization history retrieved", {
        userId,
        count: optimizations.length,
      });

      res.status(200).json({
        status: "success",
        results: optimizations.length,
        data: {
          optimizations,
        },
      });
    } catch (error) {
      logger.error("Get optimization history error", {
        error: error.message,
        userId: req.user._id,
      });

      res.status(500).json({
        status: "error",
        message: "Error fetching optimization history",
      });
    }
  }

  /**
   * Get specific optimization result
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getOptimization(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const optimization = await Optimization.findOne({
        _id: id,
        user: userId,
      })
        .populate("resume", "title")
        .populate("user", "name email");

      if (!optimization) {
        return res.status(404).json({
          status: "fail",
          message: "Optimization not found",
        });
      }

      res.status(200).json({
        status: "success",
        data: {
          optimization,
        },
      });
    } catch (error) {
      logger.error("Get optimization error", {
        error: error.message,
        optimizationId: req.params.id,
        userId: req.user._id,
      });

      res.status(500).json({
        status: "error",
        message: "Error fetching optimization",
      });
    }
  }

  /**
   * Add feedback to optimization
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async addOptimizationFeedback(req, res) {
    try {
      const { id } = req.params;
      const { rating, comment, isHelpful } = req.body;
      const userId = req.user._id;

      // Validation
      if (rating && (rating < 1 || rating > 5)) {
        return res.status(400).json({
          status: "fail",
          message: "Rating must be between 1 and 5",
        });
      }

      const optimization = await Optimization.findOne({
        _id: id,
        user: userId,
      });

      if (!optimization) {
        return res.status(404).json({
          status: "fail",
          message: "Optimization not found",
        });
      }

      // Add feedback
      await optimization.addFeedback(rating, comment, isHelpful);

      logger.info("Optimization feedback added", {
        optimizationId: id,
        userId,
        rating,
        isHelpful,
      });

      res.status(200).json({
        status: "success",
        message: "Feedback added successfully",
        data: {
          optimization,
        },
      });
    } catch (error) {
      logger.error("Add optimization feedback error", {
        error: error.message,
        optimizationId: req.params.id,
        userId: req.user._id,
      });

      res.status(500).json({
        status: "error",
        message: "Error adding feedback",
      });
    }
  }

  /**
   * Get optimization statistics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getOptimizationStats(req, res) {
    try {
      const userId = req.user._id;

      const stats = await Optimization.getOptimizationStats(userId);

      res.status(200).json({
        status: "success",
        data: {
          stats: stats[0] || {
            totalOptimizations: 0,
            averageScore: 0,
            averageProcessingTime: 0,
            optimizationTypes: [],
          },
        },
      });
    } catch (error) {
      logger.error("Get optimization stats error", {
        error: error.message,
        userId: req.user._id,
      });

      res.status(500).json({
        status: "error",
        message: "Error fetching optimization statistics",
      });
    }
  }

  /**
   * Health check for optimization service
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async healthCheck(req, res) {
    try {
      const aiAvailable = aiService.isAvailable();

      res.status(200).json({
        status: "success",
        data: {
          optimizationService: "operational",
          aiService: aiAvailable ? "available" : "fallback",
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      logger.error("Optimization health check error", {
        error: error.message,
      });

      res.status(500).json({
        status: "error",
        message: "Service health check failed",
      });
    }
  }
}

module.exports = new OptimizeController();
