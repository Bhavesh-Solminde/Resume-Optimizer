const express = require("express");
const resumeController = require("../controllers/resumeController");
const { Resume } = require("../models");
const {
  authenticateToken,
  uploadResumeFile,
  handleUploadErrors,
  validateUploadedFile,
  advancedFileValidation,
  uploadLimiter,
  ensureOwnership,
  apiLimiter,
  catchAsync,
} = require("../middleware");

const router = express.Router();

// Apply authentication and API rate limiting to all resume routes
router.use(authenticateToken);
router.use(apiLimiter);

/**
 * @route   GET /api/resumes
 * @desc    Get all user's resumes
 * @access  Private
 */
router.get("/", catchAsync(resumeController.getUserResumes));

/**
 * @route   POST /api/resumes
 * @desc    Create a new resume
 * @access  Private
 */
router.post("/", catchAsync(resumeController.createResume));

/**
 * @route   POST /api/resumes/upload
 * @desc    Upload and parse resume file
 * @access  Private
 */
router.post(
  "/upload",
  uploadLimiter,
  uploadResumeFile,
  handleUploadErrors,
  validateUploadedFile,
  advancedFileValidation,
  catchAsync(resumeController.uploadResume)
);

/**
 * @route   POST /api/resumes/extract-text
 * @desc    Extract text from uploaded file (utility endpoint)
 * @access  Private
 */
router.post(
  "/extract-text",
  uploadLimiter,
  uploadResumeFile,
  handleUploadErrors,
  validateUploadedFile,
  advancedFileValidation,
  catchAsync(resumeController.extractText)
);

/**
 * @route   GET /api/resumes/:id
 * @desc    Get a specific resume
 * @access  Private
 */
router.get(
  "/:id",
  ensureOwnership("id", Resume),
  catchAsync(resumeController.getResume)
);

/**
 * @route   PUT /api/resumes/:id
 * @desc    Update resume
 * @access  Private
 */
router.put(
  "/:id",
  ensureOwnership("id", Resume),
  catchAsync(resumeController.updateResume)
);

/**
 * @route   DELETE /api/resumes/:id
 * @desc    Delete resume (soft delete)
 * @access  Private
 */
router.delete(
  "/:id",
  ensureOwnership("id", Resume),
  catchAsync(resumeController.deleteResume)
);

/**
 * @route   POST /api/resumes/:id/restore
 * @desc    Restore archived resume
 * @access  Private
 */
router.post("/:id/restore", catchAsync(resumeController.restoreResume));

/**
 * @route   GET /api/resumes/:id/analysis-history
 * @desc    Get resume analysis history
 * @access  Private
 */
router.get(
  "/:id/analysis-history",
  ensureOwnership("id", Resume),
  catchAsync(resumeController.getResumeAnalysisHistory)
);

module.exports = router;
