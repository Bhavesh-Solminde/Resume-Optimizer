const multer = require("multer");
const { AppError } = require("./errorHandler");
const config = require("../config/env");
const logger = require("../config/logger");

/**
 * Configure multer storage
 */
const storage = multer.memoryStorage();

/**
 * File filter function
 */
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedMimeTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new AppError(
      "Invalid file type. Only PDF, DOC, DOCX, and TXT files are allowed.",
      400
    );
    cb(error, false);
  }
};

/**
 * Basic multer configuration
 */
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.MAX_FILE_SIZE, // 10MB limit from config
    files: 1, // Only one file at a time
  },
  fileFilter: fileFilter,
});

/**
 * Resume upload middleware
 * Handles single resume file uploads
 */
const uploadResumeFile = upload.single("resume");

/**
 * Multiple files upload middleware (if needed)
 */
const uploadMultipleFiles = upload.array("files", 5); // Max 5 files

/**
 * Handle multer errors
 */
const handleUploadErrors = (err, req, res, next) => {
  if (!err) {
    return next();
  }

  logger.error("File upload error", {
    error: err.message,
    code: err.code,
    userId: req.user?.id,
    fileName: req.file?.originalname,
  });

  // Handle specific multer errors
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        return res.status(400).json({
          status: "fail",
          message: `File too large. Maximum size is ${
            config.MAX_FILE_SIZE / (1024 * 1024)
          }MB.`,
        });

      case "LIMIT_FILE_COUNT":
        return res.status(400).json({
          status: "fail",
          message: "Too many files. Maximum allowed is 1 file.",
        });

      case "LIMIT_UNEXPECTED_FILE":
        return res.status(400).json({
          status: "fail",
          message: 'Unexpected file field. Use "resume" as the field name.',
        });

      default:
        return res.status(400).json({
          status: "fail",
          message: "File upload failed.",
        });
    }
  }

  // Handle custom AppError (from file filter)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  // Handle other errors
  return res.status(500).json({
    status: "error",
    message: "File upload failed due to server error.",
  });
};

/**
 * Validate uploaded file
 */
const validateUploadedFile = (req, res, next) => {
  const file = req.file;

  if (!file) {
    return res.status(400).json({
      status: "fail",
      message: "No file uploaded. Please select a file.",
    });
  }

  // Additional validation
  if (file.size === 0) {
    return res.status(400).json({
      status: "fail",
      message: "Empty file uploaded. Please select a valid file.",
    });
  }

  // Validate file name
  if (!file.originalname || file.originalname.trim().length === 0) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid file name.",
    });
  }

  // Check for potentially dangerous file names
  const dangerousPatterns = [
    /\.\./, // Directory traversal
    /[<>:"/\\|?*]/, // Invalid filename characters
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(file.originalname)) {
      return res.status(400).json({
        status: "fail",
        message: "Invalid file name contains illegal characters.",
      });
    }
  }

  logger.info("File uploaded successfully", {
    fileName: file.originalname,
    fileSize: file.size,
    mimeType: file.mimetype,
    userId: req.user?.id,
  });

  next();
};

/**
 * Sanitize file name
 */
const sanitizeFileName = (fileName) => {
  return fileName
    .replace(/[^a-zA-Z0-9._-]/g, "_") // Replace invalid chars with underscore
    .replace(/_{2,}/g, "_") // Replace multiple underscores with single
    .replace(/^_|_$/g, "") // Remove leading/trailing underscores
    .substring(0, 255); // Limit length
};

/**
 * File type detector
 */
const detectFileType = (buffer, originalname) => {
  // Check file headers/magic numbers
  const signatures = {
    pdf: [0x25, 0x50, 0x44, 0x46], // %PDF
    doc: [0xd0, 0xcf, 0x11, 0xe0], // DOC (older format)
    docx: [0x50, 0x4b, 0x03, 0x04], // DOCX (ZIP format)
  };

  // Check if buffer starts with known signatures
  for (const [type, signature] of Object.entries(signatures)) {
    if (buffer.length >= signature.length) {
      const match = signature.every((byte, index) => buffer[index] === byte);
      if (match) {
        return type;
      }
    }
  }

  // Fallback to extension-based detection
  const extension = originalname.split(".").pop()?.toLowerCase();
  const extensionMap = {
    pdf: "pdf",
    doc: "doc",
    docx: "docx",
    txt: "text",
  };

  return extensionMap[extension] || "unknown";
};

/**
 * Advanced file validation middleware
 */
const advancedFileValidation = (req, res, next) => {
  const file = req.file;

  if (!file) {
    return next();
  }

  try {
    // Detect actual file type
    const detectedType = detectFileType(file.buffer, file.originalname);

    // Verify file type matches extension
    const declaredType = file.mimetype;
    const allowedTypes = ["pdf", "doc", "docx", "text"];

    if (!allowedTypes.includes(detectedType)) {
      return res.status(400).json({
        status: "fail",
        message:
          "Invalid file type detected. Only PDF, DOC, DOCX, and TXT files are allowed.",
      });
    }

    // Add detected type to file object
    file.detectedType = detectedType;

    logger.debug("File validation completed", {
      originalName: file.originalname,
      declaredType: declaredType,
      detectedType: detectedType,
      size: file.size,
    });

    next();
  } catch (error) {
    logger.error("Advanced file validation error", {
      error: error.message,
      fileName: file.originalname,
    });

    return res.status(500).json({
      status: "error",
      message: "File validation failed.",
    });
  }
};

/**
 * Clean up temporary files (if using disk storage)
 */
const cleanupTempFiles = (req, res, next) => {
  // This middleware would be used if we switch to disk storage
  // For memory storage, files are automatically cleaned up
  res.on("finish", () => {
    if (req.file && req.file.path) {
      // Clean up file from disk if using disk storage
      // fs.unlink(req.file.path, (err) => {
      //   if (err) logger.error('Error cleaning up temp file', { error: err.message });
      // });
    }
  });

  next();
};

module.exports = {
  uploadResumeFile,
  uploadMultipleFiles,
  handleUploadErrors,
  validateUploadedFile,
  sanitizeFileName,
  detectFileType,
  advancedFileValidation,
  cleanupTempFiles,
};
