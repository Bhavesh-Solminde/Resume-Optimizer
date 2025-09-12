const pdf = require("pdf-parse");
const logger = require("../config/logger");

class ResumeParserService {
  constructor() {
    this.supportedMimeTypes = ["application/pdf"];
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
  }

  /**
   * Validate file before processing
   * @param {Object} file - Multer file object
   * @returns {Object} - Validation result
   */
  validateFile(file) {
    const errors = [];

    if (!file) {
      errors.push("No file provided");
      return { isValid: false, errors };
    }

    // Check file size
    if (file.size > this.maxFileSize) {
      errors.push(
        `File size exceeds maximum limit of ${
          this.maxFileSize / (1024 * 1024)
        }MB`
      );
    }

    // Check mime type
    if (!this.supportedMimeTypes.includes(file.mimetype)) {
      errors.push("Unsupported file type. Only PDF files are allowed");
    }

    // Check if file has content
    if (!file.buffer || file.buffer.length === 0) {
      errors.push("File appears to be empty");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extract text from PDF buffer
   * @param {Buffer} buffer - PDF file buffer
   * @returns {Promise<Object>} - Extracted text and metadata
   */
  async extractFromPDF(buffer) {
    try {
      logger.debug("Starting PDF text extraction");

      const data = await pdf(buffer);

      if (!data.text || data.text.trim().length === 0) {
        throw new Error("No text content found in PDF");
      }

      logger.debug("PDF text extraction completed", {
        textLength: data.text.length,
        pages: data.numpages,
      });

      return {
        text: data.text.trim(),
        metadata: {
          pages: data.numpages,
          info: data.info || {},
          textLength: data.text.length,
        },
      };
    } catch (error) {
      logger.error("PDF text extraction failed", { error: error.message });
      throw new Error(`Failed to extract text from PDF: ${error.message}`);
    }
  }

  /**
   * Clean and normalize extracted text
   * @param {string} text - Raw extracted text
   * @returns {string} - Cleaned text
   */
  cleanText(text) {
    if (!text || typeof text !== "string") {
      return "";
    }

    return (
      text
        // Remove excessive whitespace
        .replace(/\s+/g, " ")
        // Remove special characters that might interfere with processing
        .replace(/[\x00-\x1F\x7F-\x9F]/g, " ")
        // Normalize line breaks
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        // Remove multiple consecutive newlines
        .replace(/\n{3,}/g, "\n\n")
        // Trim whitespace
        .trim()
    );
  }

  /**
   * Extract basic information from resume text
   * @param {string} text - Resume text
   * @returns {Object} - Extracted information
   */
  extractBasicInfo(text) {
    if (!text) {
      return {};
    }

    const info = {};

    // Email extraction
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const emails = text.match(emailRegex);
    if (emails && emails.length > 0) {
      info.email = emails[0];
    }

    // Phone number extraction (basic patterns)
    const phoneRegex =
      /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;
    const phones = text.match(phoneRegex);
    if (phones && phones.length > 0) {
      info.phone = phones[0].trim();
    }

    // Skills extraction (common technical skills)
    const skillKeywords = [
      "JavaScript",
      "Python",
      "Java",
      "React",
      "Node.js",
      "HTML",
      "CSS",
      "SQL",
      "MongoDB",
      "PostgreSQL",
      "AWS",
      "Docker",
      "Git",
      "TypeScript",
      "Angular",
      "Vue",
      "Express",
      "Django",
      "Flask",
      "Spring",
      "REST",
      "GraphQL",
      "API",
      "Microservices",
      "DevOps",
      "CI/CD",
      "Kubernetes",
    ];

    const foundSkills = skillKeywords.filter((skill) =>
      text.toLowerCase().includes(skill.toLowerCase())
    );

    if (foundSkills.length > 0) {
      info.skills = foundSkills;
    }

    // Experience level estimation
    const experiencePatterns = [
      /(\d+)\+?\s*years?\s*(?:of\s*)?experience/gi,
      /(\d+)\+?\s*yrs?\s*(?:of\s*)?experience/gi,
      /experience\s*:\s*(\d+)\+?\s*years?/gi,
    ];

    let maxExperience = 0;
    experiencePatterns.forEach((pattern) => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach((match) => {
          const years = parseInt(match.match(/\d+/)[0]);
          if (years > maxExperience) {
            maxExperience = years;
          }
        });
      }
    });

    if (maxExperience > 0) {
      info.experienceYears = maxExperience;
    }

    return info;
  }

  /**
   * Main method to parse resume file
   * @param {Object} file - Multer file object
   * @returns {Promise<Object>} - Parsed resume data
   */
  async parseResume(file) {
    try {
      // Validate file
      const validation = this.validateFile(file);
      if (!validation.isValid) {
        throw new Error(
          `File validation failed: ${validation.errors.join(", ")}`
        );
      }

      let extractionResult;

      // Extract text based on file type
      if (file.mimetype === "application/pdf") {
        extractionResult = await this.extractFromPDF(file.buffer);
      } else {
        throw new Error(`Unsupported file type: ${file.mimetype}`);
      }

      // Clean the extracted text
      const cleanedText = this.cleanText(extractionResult.text);

      if (!cleanedText || cleanedText.length < 50) {
        throw new Error("Insufficient text content in file");
      }

      // Extract basic information
      const basicInfo = this.extractBasicInfo(cleanedText);

      return {
        success: true,
        text: cleanedText,
        basicInfo,
        metadata: {
          ...extractionResult.metadata,
          originalFileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
          processedAt: new Date(),
        },
      };
    } catch (error) {
      logger.error("Resume parsing failed", {
        error: error.message,
        fileName: file?.originalname,
        fileSize: file?.size,
      });

      return {
        success: false,
        error: error.message,
        text: null,
        basicInfo: {},
        metadata: {
          originalFileName: file?.originalname,
          fileSize: file?.size,
          mimeType: file?.mimetype,
          processedAt: new Date(),
          error: error.message,
        },
      };
    }
  }

  /**
   * Get file type from extension
   * @param {string} filename - File name
   * @returns {string} - File type
   */
  getFileType(filename) {
    if (!filename) return "unknown";

    const extension = filename.toLowerCase().split(".").pop();

    switch (extension) {
      case "pdf":
        return "pdf";
      case "doc":
        return "doc";
      case "docx":
        return "docx";
      default:
        return "unknown";
    }
  }
}

module.exports = new ResumeParserService();
