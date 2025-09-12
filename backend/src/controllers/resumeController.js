const { Resume } = require("../models");
const { resumeParser } = require("../services");
const logger = require("../config/logger");
const { validateResumeTitle } = require("../utils/validators");

class ResumeController {
  /**
   * Get all user's resumes
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getUserResumes(req, res) {
    try {
      const { page = 1, limit = 10, search } = req.query;
      const userId = req.user._id;

      let resumes;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);

      if (search) {
        // Search resumes by title or content
        resumes = await Resume.searchResumes(userId, search);
      } else {
        // Get paginated resumes
        resumes = await Resume.getUserResumesPaginated(
          userId,
          pageNum,
          limitNum
        );
      }

      logger.info("User resumes retrieved", {
        userId,
        count: resumes.length,
        page: pageNum,
        search: search || "none",
      });

      res.status(200).json({
        status: "success",
        results: resumes.length,
        data: {
          resumes,
        },
      });
    } catch (error) {
      logger.error("Get resumes error", {
        error: error.message,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error fetching resumes",
      });
    }
  }

  /**
   * Get a specific resume
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getResume(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const resume = await Resume.findOne({
        _id: id,
        user: userId,
        isActive: true,
      }).populate("user", "name email");

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      logger.info("Resume retrieved", {
        resumeId: id,
        userId,
      });

      res.status(200).json({
        status: "success",
        data: {
          resume,
        },
      });
    } catch (error) {
      logger.error("Get resume error", {
        error: error.message,
        resumeId: req.params.id,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error fetching resume",
      });
    }
  }

  /**
   * Create a new resume
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async createResume(req, res) {
    try {
      const { title, content, tags } = req.body;
      const userId = req.user._id;

      // Validation
      if (!title || !content) {
        return res.status(400).json({
          status: "fail",
          message: "Title and content are required",
        });
      }

      // Validate title
      const titleValidation = validateResumeTitle(title);
      if (!titleValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: titleValidation.error,
        });
      }

      // Create resume
      const resumeData = {
        user: userId,
        title: title.trim(),
        content: content.trim(),
        fileType: "text",
      };

      if (tags && Array.isArray(tags)) {
        resumeData.tags = tags.filter((tag) => tag && tag.trim().length > 0);
      }

      const resume = await Resume.create(resumeData);

      logger.info("Resume created", {
        resumeId: resume._id,
        userId,
        title: resume.title,
      });

      res.status(201).json({
        status: "success",
        message: "Resume created successfully",
        data: {
          resume,
        },
      });
    } catch (error) {
      logger.error("Create resume error", {
        error: error.message,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error creating resume",
      });
    }
  }

  /**
   * Upload and parse resume file
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async uploadResume(req, res) {
    try {
      const file = req.file;
      const { title } = req.body;
      const userId = req.user._id;

      if (!file) {
        return res.status(400).json({
          status: "fail",
          message: "No file uploaded",
        });
      }

      // Parse the resume file
      const parseResult = await resumeParser.parseResume(file);

      if (!parseResult.success) {
        return res.status(400).json({
          status: "fail",
          message: parseResult.error,
        });
      }

      // Create resume with parsed content
      const resumeTitle =
        title?.trim() ||
        file.originalname?.replace(/\.[^/.]+$/, "") ||
        "Uploaded Resume";

      // Validate title
      const titleValidation = validateResumeTitle(resumeTitle);
      if (!titleValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: titleValidation.error,
        });
      }

      const resumeData = {
        user: userId,
        title: resumeTitle,
        content: parseResult.text,
        originalFileName: file.originalname,
        fileType: resumeParser.getFileType(file.originalname),
        fileSize: file.size,
      };

      // Add extracted skills as tags if available
      if (parseResult.basicInfo.skills) {
        resumeData.tags = parseResult.basicInfo.skills;
      }

      const resume = await Resume.create(resumeData);

      logger.info("Resume uploaded and parsed", {
        resumeId: resume._id,
        userId,
        fileName: file.originalname,
        fileSize: file.size,
        textLength: parseResult.text.length,
      });

      res.status(201).json({
        status: "success",
        message: "Resume uploaded and parsed successfully",
        data: {
          resume,
          parseResult: {
            basicInfo: parseResult.basicInfo,
            metadata: parseResult.metadata,
          },
        },
      });
    } catch (error) {
      logger.error("Upload resume error", {
        error: error.message,
        userId: req.user._id,
        fileName: req.file?.originalname,
      });
      res.status(500).json({
        status: "error",
        message: "Error uploading resume",
      });
    }
  }

  /**
   * Update resume
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async updateResume(req, res) {
    try {
      const { id } = req.params;
      const { title, content, tags } = req.body;
      const userId = req.user._id;

      const resume = await Resume.findOne({
        _id: id,
        user: userId,
        isActive: true,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      // Update allowed fields
      if (title !== undefined) {
        const titleValidation = validateResumeTitle(title);
        if (!titleValidation.isValid) {
          return res.status(400).json({
            status: "fail",
            message: titleValidation.error,
          });
        }
        resume.title = title.trim();
      }

      if (content !== undefined) {
        if (!content.trim()) {
          return res.status(400).json({
            status: "fail",
            message: "Content cannot be empty",
          });
        }
        resume.content = content.trim();
      }

      if (tags !== undefined) {
        if (Array.isArray(tags)) {
          resume.tags = tags.filter((tag) => tag && tag.trim().length > 0);
        }
      }

      await resume.save();

      logger.info("Resume updated", {
        resumeId: id,
        userId,
        title: resume.title,
      });

      res.status(200).json({
        status: "success",
        message: "Resume updated successfully",
        data: {
          resume,
        },
      });
    } catch (error) {
      logger.error("Update resume error", {
        error: error.message,
        resumeId: req.params.id,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error updating resume",
      });
    }
  }

  /**
   * Delete resume (soft delete)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async deleteResume(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const resume = await Resume.findOne({
        _id: id,
        user: userId,
        isActive: true,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      // Soft delete (archive) the resume
      await resume.archive();

      logger.info("Resume deleted", {
        resumeId: id,
        userId,
        title: resume.title,
      });

      res.status(200).json({
        status: "success",
        message: "Resume deleted successfully",
      });
    } catch (error) {
      logger.error("Delete resume error", {
        error: error.message,
        resumeId: req.params.id,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error deleting resume",
      });
    }
  }

  /**
   * Restore archived resume
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async restoreResume(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const resume = await Resume.findOne({
        _id: id,
        user: userId,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      if (resume.isActive) {
        return res.status(400).json({
          status: "fail",
          message: "Resume is already active",
        });
      }

      // Restore the resume
      await resume.restore();

      logger.info("Resume restored", {
        resumeId: id,
        userId,
        title: resume.title,
      });

      res.status(200).json({
        status: "success",
        message: "Resume restored successfully",
        data: {
          resume,
        },
      });
    } catch (error) {
      logger.error("Restore resume error", {
        error: error.message,
        resumeId: req.params.id,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error restoring resume",
      });
    }
  }

  /**
   * Get resume analysis history
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getResumeAnalysisHistory(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const resume = await Resume.findOne({
        _id: id,
        user: userId,
        isActive: true,
      });

      if (!resume) {
        return res.status(404).json({
          status: "fail",
          message: "No resume found with that ID",
        });
      }

      const scoreHistory = resume.getScoreHistory();

      res.status(200).json({
        status: "success",
        data: {
          resumeId: id,
          analysisCount: resume.analysisCount,
          latestScore: resume.getLatestScore(),
          scoreHistory,
        },
      });
    } catch (error) {
      logger.error("Get analysis history error", {
        error: error.message,
        resumeId: req.params.id,
        userId: req.user._id,
      });
      res.status(500).json({
        status: "error",
        message: "Error fetching analysis history",
      });
    }
  }

  /**
   * Extract text from uploaded file (utility endpoint)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async extractText(req, res) {
    try {
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          status: "fail",
          message: "No file uploaded",
        });
      }

      const parseResult = await resumeParser.parseResume(file);

      if (!parseResult.success) {
        return res.status(400).json({
          status: "fail",
          message: parseResult.error,
        });
      }

      logger.info("Text extracted from file", {
        userId: req.user._id,
        fileName: file.originalname,
        textLength: parseResult.text.length,
      });

      res.status(200).json({
        status: "success",
        data: {
          text: parseResult.text,
          basicInfo: parseResult.basicInfo,
          metadata: parseResult.metadata,
        },
      });
    } catch (error) {
      logger.error("Extract text error", {
        error: error.message,
        userId: req.user._id,
        fileName: req.file?.originalname,
      });
      res.status(500).json({
        status: "error",
        message: "Error extracting text from file",
      });
    }
  }
}

module.exports = new ResumeController();
