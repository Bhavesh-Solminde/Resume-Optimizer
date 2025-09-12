const express = require("express");
const optimizeController = require("../controllers/optimizeController");
const { Optimization } = require("../models");
const {
  authenticateToken,
  checkAnalysisLimits,
  analysisLimiter,
  apiLimiter,
  ensureOwnership,
  catchAsync,
} = require("../middleware");

const router = express.Router();

// Apply authentication to all optimization routes
router.use(authenticateToken);

/**
 * @route   POST /api/optimize/analyze
 * @desc    Stream resume analysis
 * @access  Private
 */
router.post(
  "/analyze",
  analysisLimiter,
  checkAnalysisLimits,
  optimizeController.streamAnalysis
);

/**
 * @route   POST /api/optimize/score
 * @desc    Quick score calculation
 * @access  Private
 */
router.post("/score", apiLimiter, catchAsync(optimizeController.quickScore));

/**
 * @route   POST /api/optimize/resume
 * @desc    Complete resume optimization
 * @access  Private
 */
router.post(
  "/resume",
  analysisLimiter,
  checkAnalysisLimits,
  catchAsync(optimizeController.optimizeResume)
);

/**
 * @route   GET /api/optimize/history
 * @desc    Get optimization history
 * @access  Private
 */
router.get(
  "/history",
  apiLimiter,
  catchAsync(optimizeController.getOptimizationHistory)
);

/**
 * @route   GET /api/optimize/stats
 * @desc    Get optimization statistics
 * @access  Private
 */
router.get(
  "/stats",
  apiLimiter,
  catchAsync(optimizeController.getOptimizationStats)
);

/**
 * @route   GET /api/optimize/:id
 * @desc    Get specific optimization result
 * @access  Private
 */
router.get(
  "/:id",
  apiLimiter,
  ensureOwnership("id", Optimization),
  catchAsync(optimizeController.getOptimization)
);

/**
 * @route   POST /api/optimize/:id/feedback
 * @desc    Add feedback to optimization
 * @access  Private
 */
router.post(
  "/:id/feedback",
  apiLimiter,
  ensureOwnership("id", Optimization),
  catchAsync(optimizeController.addOptimizationFeedback)
);

/**
 * @route   GET /api/optimize/health
 * @desc    Health check for optimization service
 * @access  Private
 */
router.get("/health", apiLimiter, catchAsync(optimizeController.healthCheck));

module.exports = router;
