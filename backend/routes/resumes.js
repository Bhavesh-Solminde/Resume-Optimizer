const express = require("express");
const Resume = require("../models/Resume");
const { isAuthenticated, checkAnalysisLimits } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/resumes
// @desc    Get all user's resumes
// @access  Private
router.get("/", isAuthenticated, async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate("userId", "name email");

    res.status(200).json({
      status: "success",
      results: resumes.length,
      data: {
        resumes,
      },
    });
  } catch (error) {
    console.error("Get resumes error:", error);
    res.status(500).json({
      status: "error",
      message: "Error fetching resumes",
    });
  }
});

// @route   GET /api/resumes/:id
// @desc    Get a specific resume
// @access  Private
router.get("/:id", isAuthenticated, async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate("userId", "name email");

    if (!resume) {
      return res.status(404).json({
        status: "fail",
        message: "No resume found with that ID",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        resume,
      },
    });
  } catch (error) {
    console.error("Get resume error:", error);
    res.status(500).json({
      status: "error",
      message: "Error fetching resume",
    });
  }
});

// @route   POST /api/resumes
// @desc    Save a resume with analysis
// @access  Private
router.post("/", isAuthenticated, async (req, res) => {
  try {
    const { originalText, optimizedText, analysis } = req.body;

    if (!originalText) {
      return res.status(400).json({
        status: "fail",
        message: "Original resume text is required",
      });
    }

    // Create new resume
    const resume = await Resume.create({
      userId: req.user._id,
      originalText,
      optimizedText: optimizedText || "",
      analyses: analysis ? [analysis] : [],
    });

    res.status(201).json({
      status: "success",
      message: "Resume saved successfully",
      data: {
        resume,
      },
    });
  } catch (error) {
    console.error("Save resume error:", error);
    res.status(500).json({
      status: "error",
      message: "Error saving resume",
    });
  }
});

// @route   PUT /api/resumes/:id
// @desc    Update a resume
// @access  Private
router.put("/:id", isAuthenticated, async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({
        status: "fail",
        message: "No resume found with that ID",
      });
    }

    const { originalText, optimizedText, analysis } = req.body;

    // Update fields
    if (originalText !== undefined) resume.originalText = originalText;
    if (optimizedText !== undefined) resume.optimizedText = optimizedText;
    if (analysis) {
      resume.analyses.push(analysis);
    }

    await resume.save();

    res.status(200).json({
      status: "success",
      message: "Resume updated successfully",
      data: {
        resume,
      },
    });
  } catch (error) {
    console.error("Update resume error:", error);
    res.status(500).json({
      status: "error",
      message: "Error updating resume",
    });
  }
});

// @route   DELETE /api/resumes/:id
// @desc    Delete a resume
// @access  Private
router.delete("/:id", isAuthenticated, async (req, res) => {
  try {
    const resume = await Resume.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!resume) {
      return res.status(404).json({
        status: "fail",
        message: "No resume found with that ID",
      });
    }

    res.status(204).json({
      status: "success",
      data: null,
    });
  } catch (error) {
    console.error("Delete resume error:", error);
    res.status(500).json({
      status: "error",
      message: "Error deleting resume",
    });
  }
});

// @route   POST /api/resumes/:id/analyze
// @desc    Add new analysis to existing resume
// @access  Private
router.post(
  "/:id/analyze",
  isAuthenticated,
  checkAnalysisLimits,
  async (req, res) => {
    try {
      const resume = await Resume.findOne({
        _id: req.params.id,
        userId: req.user._id,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      const { analysis } = req.body;

      if (!analysis) {
        return res.status(400).json({
          status: "fail",
          message: "Analysis data is required",
        });
      }

      // Add new analysis
      resume.analyses.push(analysis);
      await resume.save();

      // Increment user's analysis count
      req.user.analysisCount += 1;
      await req.user.save({ validateBeforeSave: false });

      res.status(200).json({
        status: "success",
        message: "Analysis added successfully",
        data: {
          resume,
        },
      });
    } catch (error) {
      console.error("Add analysis error:", error);
      res.status(500).json({
        status: "error",
        message: "Error adding analysis",
      });
    }
  }
);

// @route   GET /api/resumes/stats/overview
// @desc    Get user's resume statistics
// @access  Private
router.get("/stats/overview", isAuthenticated, async (req, res) => {
  try {
    const totalResumes = await Resume.countDocuments({ userId: req.user._id });
    const resumes = await Resume.find({ userId: req.user._id });

    const totalAnalyses = resumes.reduce(
      (sum, resume) => sum + resume.analyses.length,
      0
    );
    const recentResumes = await Resume.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("userId", "name email");

    res.status(200).json({
      status: "success",
      data: {
        stats: {
          totalResumes,
          totalAnalyses,
          analysisCount: req.user.analysisCount,
          maxAnalyses: req.user.maxAnalyses,
          isPremium: req.user.isPremium,
        },
        recentResumes,
      },
    });
  } catch (error) {
    console.error("Get stats error:", error);
    res.status(500).json({
      status: "error",
      message: "Error fetching statistics",
    });
  }
});

module.exports = router;
