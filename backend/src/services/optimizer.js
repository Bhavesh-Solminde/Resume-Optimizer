const aiService = require("./aiService");
const { Optimization } = require("../models");
const logger = require("../config/logger");

class OptimizerService {
  constructor() {
    this.optimizationTypes = {
      ATS: "ats",
      KEYWORD: "keyword",
      CONTENT: "content",
      FORMAT: "format",
      COMPREHENSIVE: "comprehensive",
    };
  }

  /**
   * Optimize resume based on job description
   * @param {string} userId - User ID
   * @param {string} resumeId - Resume ID
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @param {string} optimizationType - Type of optimization
   * @returns {Promise<Object>} - Optimization result
   */
  async optimizeResume(
    userId,
    resumeId,
    resumeText,
    jobDescription,
    optimizationType = "comprehensive"
  ) {
    try {
      logger.info("Starting resume optimization", {
        userId,
        resumeId,
        optimizationType,
        resumeLength: resumeText.length,
        jobDescriptionLength: jobDescription.length,
      });

      // Create optimization record
      const optimization = new Optimization({
        user: userId,
        resume: resumeId,
        jobDescription,
        originalResumeText: resumeText,
        optimizationType,
        status: "processing",
      });

      await optimization.save();

      try {
        // Get AI analysis
        const aiResult = await aiService.analyzeResume(
          resumeText,
          jobDescription
        );

        if (!aiResult.success) {
          throw new Error("AI analysis failed");
        }

        // Process the analysis based on optimization type
        const optimizedResult = this.processOptimization(
          aiResult,
          optimizationType,
          resumeText,
          jobDescription
        );

        // Mark optimization as completed
        await optimization.markCompleted(optimizedResult);

        logger.info("Resume optimization completed", {
          optimizationId: optimization._id,
          score: optimizedResult.review?.score,
        });

        return {
          success: true,
          optimization,
          result: optimizedResult,
        };
      } catch (error) {
        await optimization.markFailed(error.message);
        throw error;
      }
    } catch (error) {
      logger.error("Resume optimization failed", {
        error: error.message,
        userId,
        resumeId,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Stream optimization analysis
   * @param {string} userId - User ID
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @returns {AsyncGenerator} - Streaming optimization
   */
  async *streamOptimization(userId, resumeText, jobDescription = "") {
    try {
      logger.info("Starting streaming optimization", {
        userId,
        resumeLength: resumeText.length,
        hasJobDescription: !!jobDescription,
      });

      // Stream AI analysis
      for await (const chunk of aiService.streamAnalysis(
        resumeText,
        jobDescription
      )) {
        yield chunk;
      }
    } catch (error) {
      logger.error("Streaming optimization failed", {
        error: error.message,
        userId,
      });

      yield {
        error: "Optimization failed. Please try again.",
      };
    }
  }

  /**
   * Process optimization based on type
   * @param {Object} aiResult - AI analysis result
   * @param {string} optimizationType - Type of optimization
   * @param {string} resumeText - Original resume text
   * @param {string} jobDescription - Job description
   * @returns {Object} - Processed optimization result
   */
  processOptimization(aiResult, optimizationType, resumeText, jobDescription) {
    const baseResult = aiResult.data || {};

    switch (optimizationType) {
      case this.optimizationTypes.ATS:
        return this.processATSOptimization(baseResult, resumeText);

      case this.optimizationTypes.KEYWORD:
        return this.processKeywordOptimization(
          baseResult,
          resumeText,
          jobDescription
        );

      case this.optimizationTypes.CONTENT:
        return this.processContentOptimization(baseResult, resumeText);

      case this.optimizationTypes.FORMAT:
        return this.processFormatOptimization(baseResult, resumeText);

      case this.optimizationTypes.COMPREHENSIVE:
      default:
        return this.processComprehensiveOptimization(
          baseResult,
          resumeText,
          jobDescription
        );
    }
  }

  /**
   * Process ATS-focused optimization
   * @param {Object} baseResult - Base AI result
   * @param {string} resumeText - Resume text
   * @returns {Object} - ATS optimization result
   */
  processATSOptimization(baseResult, resumeText) {
    const atsFactors = this.analyzeATSFactors(resumeText);

    return {
      ...baseResult,
      review: {
        ...baseResult.review,
        atsFriendly: atsFactors.score > 70,
        atsScore: atsFactors.score,
      },
      atsAnalysis: atsFactors,
      actionableFeedback: [
        ...this.getATSSpecificFeedback(atsFactors),
        ...(baseResult.actionableFeedback || []),
      ],
    };
  }

  /**
   * Process keyword-focused optimization
   * @param {Object} baseResult - Base AI result
   * @param {string} resumeText - Resume text
   * @param {string} jobDescription - Job description
   * @returns {Object} - Keyword optimization result
   */
  processKeywordOptimization(baseResult, resumeText, jobDescription) {
    const keywordAnalysis = this.analyzeKeywords(resumeText, jobDescription);

    return {
      ...baseResult,
      keywordAnalysis,
      actionableFeedback: [
        ...this.getKeywordSpecificFeedback(keywordAnalysis),
        ...(baseResult.actionableFeedback || []),
      ],
      skillAnalysis: {
        ...baseResult.skillAnalysis,
        keywordMatch: keywordAnalysis.matchPercentage,
      },
    };
  }

  /**
   * Process content-focused optimization
   * @param {Object} baseResult - Base AI result
   * @param {string} resumeText - Resume text
   * @returns {Object} - Content optimization result
   */
  processContentOptimization(baseResult, resumeText) {
    const contentAnalysis = this.analyzeContent(resumeText);

    return {
      ...baseResult,
      contentAnalysis,
      actionableFeedback: [
        ...this.getContentSpecificFeedback(contentAnalysis),
        ...(baseResult.actionableFeedback || []),
      ],
    };
  }

  /**
   * Process format-focused optimization
   * @param {Object} baseResult - Base AI result
   * @param {string} resumeText - Resume text
   * @returns {Object} - Format optimization result
   */
  processFormatOptimization(baseResult, resumeText) {
    const formatAnalysis = this.analyzeFormat(resumeText);

    return {
      ...baseResult,
      formatAnalysis,
      actionableFeedback: [
        ...this.getFormatSpecificFeedback(formatAnalysis),
        ...(baseResult.actionableFeedback || []),
      ],
    };
  }

  /**
   * Process comprehensive optimization
   * @param {Object} baseResult - Base AI result
   * @param {string} resumeText - Resume text
   * @param {string} jobDescription - Job description
   * @returns {Object} - Comprehensive optimization result
   */
  processComprehensiveOptimization(baseResult, resumeText, jobDescription) {
    const atsAnalysis = this.analyzeATSFactors(resumeText);
    const keywordAnalysis = this.analyzeKeywords(resumeText, jobDescription);
    const contentAnalysis = this.analyzeContent(resumeText);
    const formatAnalysis = this.analyzeFormat(resumeText);

    return {
      ...baseResult,
      atsAnalysis,
      keywordAnalysis,
      contentAnalysis,
      formatAnalysis,
      comprehensiveScore: this.calculateComprehensiveScore({
        ats: atsAnalysis.score,
        keyword: keywordAnalysis.matchPercentage,
        content: contentAnalysis.score,
        format: formatAnalysis.score,
      }),
    };
  }

  /**
   * Analyze ATS factors
   * @param {string} resumeText - Resume text
   * @returns {Object} - ATS analysis
   */
  analyzeATSFactors(resumeText) {
    const factors = {
      hasStandardSections: 0,
      hasContact: 0,
      hasSkills: 0,
      hasExperience: 0,
      readableFormat: 0,
    };

    const text = resumeText.toLowerCase();

    // Check for standard sections
    const sections = [
      "experience",
      "education",
      "skills",
      "summary",
      "contact",
    ];
    const foundSections = sections.filter((section) => text.includes(section));
    factors.hasStandardSections =
      (foundSections.length / sections.length) * 100;

    // Check for contact information
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    const phoneRegex =
      /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/;
    factors.hasContact =
      emailRegex.test(resumeText) && phoneRegex.test(resumeText) ? 100 : 50;

    // Check for skills section
    factors.hasSkills = text.includes("skill") ? 100 : 0;

    // Check for experience section
    factors.hasExperience =
      text.includes("experience") || text.includes("work") ? 100 : 0;

    // Basic readability check
    const words = resumeText.split(/\s+/).length;
    factors.readableFormat = words > 100 && words < 1000 ? 100 : 60;

    const score =
      Object.values(factors).reduce((sum, val) => sum + val, 0) /
      Object.keys(factors).length;

    return {
      score: Math.round(score),
      factors,
      recommendations: this.getATSRecommendations(factors),
    };
  }

  /**
   * Analyze keywords against job description
   * @param {string} resumeText - Resume text
   * @param {string} jobDescription - Job description
   * @returns {Object} - Keyword analysis
   */
  analyzeKeywords(resumeText, jobDescription) {
    if (!jobDescription) {
      return {
        matchPercentage: 0,
        foundKeywords: [],
        missingKeywords: [],
        suggestions: ["Provide a job description for keyword analysis"],
      };
    }

    const resumeWords = this.extractKeywords(resumeText);
    const jobWords = this.extractKeywords(jobDescription);

    const foundKeywords = resumeWords.filter((word) =>
      jobWords.some((jobWord) => jobWord.toLowerCase() === word.toLowerCase())
    );

    const missingKeywords = jobWords.filter(
      (word) =>
        !resumeWords.some(
          (resumeWord) => resumeWord.toLowerCase() === word.toLowerCase()
        )
    );

    const matchPercentage =
      jobWords.length > 0
        ? Math.round((foundKeywords.length / jobWords.length) * 100)
        : 0;

    return {
      matchPercentage,
      foundKeywords: foundKeywords.slice(0, 20), // Limit results
      missingKeywords: missingKeywords.slice(0, 20),
      suggestions: this.getKeywordSuggestions(missingKeywords.slice(0, 10)),
    };
  }

  /**
   * Analyze content quality
   * @param {string} resumeText - Resume text
   * @returns {Object} - Content analysis
   */
  analyzeContent(resumeText) {
    const metrics = {
      wordCount: resumeText.split(/\s+/).length,
      hasQuantifiableAchievements: this.hasQuantifiableAchievements(resumeText),
      hasActionVerbs: this.hasActionVerbs(resumeText),
      hasRelevantExperience: this.hasRelevantExperience(resumeText),
    };

    let score = 50; // Base score

    // Word count scoring
    if (metrics.wordCount > 200 && metrics.wordCount < 800) {
      score += 20;
    } else if (metrics.wordCount >= 100) {
      score += 10;
    }

    // Achievement scoring
    if (metrics.hasQuantifiableAchievements) score += 15;
    if (metrics.hasActionVerbs) score += 10;
    if (metrics.hasRelevantExperience) score += 5;

    return {
      score: Math.min(score, 100),
      metrics,
      suggestions: this.getContentSuggestions(metrics),
    };
  }

  /**
   * Analyze format quality
   * @param {string} resumeText - Resume text
   * @returns {Object} - Format analysis
   */
  analyzeFormat(resumeText) {
    const metrics = {
      hasProperSections: this.hasProperSections(resumeText),
      hasConsistentFormatting: this.hasConsistentFormatting(resumeText),
      hasContactInfo: this.hasContactInfo(resumeText),
      readableLength: this.hasReadableLength(resumeText),
    };

    const score = Object.values(metrics).filter(Boolean).length * 25;

    return {
      score,
      metrics,
      suggestions: this.getFormatSuggestions(metrics),
    };
  }

  /**
   * Extract keywords from text
   * @param {string} text - Text to analyze
   * @returns {Array} - Extracted keywords
   */
  extractKeywords(text) {
    // Simple keyword extraction - can be enhanced with NLP libraries
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3)
      .filter((word) => !this.isStopWord(word));

    // Get unique words
    return [...new Set(words)];
  }

  /**
   * Check if word is a stop word
   * @param {string} word - Word to check
   * @returns {boolean} - Is stop word
   */
  isStopWord(word) {
    const stopWords = [
      "this",
      "that",
      "with",
      "have",
      "will",
      "from",
      "they",
      "been",
      "their",
      "said",
      "each",
      "which",
      "were",
      "there",
      "what",
      "your",
    ];
    return stopWords.includes(word.toLowerCase());
  }

  // Helper methods for content analysis
  hasQuantifiableAchievements(text) {
    const quantifiers =
      /\d+[\s]*(%|percent|million|thousand|dollar|\$|increase|decrease|improve)/gi;
    return quantifiers.test(text);
  }

  hasActionVerbs(text) {
    const actionVerbs = [
      "developed",
      "created",
      "managed",
      "led",
      "implemented",
      "designed",
      "optimized",
    ];
    return actionVerbs.some((verb) => text.toLowerCase().includes(verb));
  }

  hasRelevantExperience(text) {
    return (
      text.toLowerCase().includes("experience") ||
      text.toLowerCase().includes("work")
    );
  }

  hasProperSections(text) {
    const sections = ["experience", "education", "skills"];
    return (
      sections.filter((section) => text.toLowerCase().includes(section))
        .length >= 2
    );
  }

  hasConsistentFormatting(text) {
    // Simple check for consistent line endings and spacing
    const lines = text.split("\n");
    return lines.length > 5; // Basic check
  }

  hasContactInfo(text) {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
    return emailRegex.test(text);
  }

  hasReadableLength(text) {
    const wordCount = text.split(/\s+/).length;
    return wordCount > 100 && wordCount < 1000;
  }

  // Feedback generation methods
  getATSSpecificFeedback(atsAnalysis) {
    const feedback = [];
    if (atsAnalysis.score < 70) {
      feedback.push({
        area: "ATS Compatibility",
        suggestion:
          "Improve ATS compatibility by using standard section headings and including contact information.",
        priority: "high",
      });
    }
    return feedback;
  }

  getKeywordSpecificFeedback(keywordAnalysis) {
    const feedback = [];
    if (keywordAnalysis.matchPercentage < 50) {
      feedback.push({
        area: "Keyword Optimization",
        suggestion:
          "Include more relevant keywords from the job description to improve match rate.",
        priority: "high",
      });
    }
    return feedback;
  }

  getContentSpecificFeedback(contentAnalysis) {
    const feedback = [];
    if (contentAnalysis.score < 70) {
      feedback.push({
        area: "Content Quality",
        suggestion:
          "Add quantifiable achievements and use strong action verbs to improve content quality.",
        priority: "medium",
      });
    }
    return feedback;
  }

  getFormatSpecificFeedback(formatAnalysis) {
    const feedback = [];
    if (formatAnalysis.score < 70) {
      feedback.push({
        area: "Format Optimization",
        suggestion:
          "Improve resume format with clear sections and consistent formatting.",
        priority: "medium",
      });
    }
    return feedback;
  }

  // Additional helper methods
  getATSRecommendations(factors) {
    const recommendations = [];
    if (factors.hasStandardSections < 80) {
      recommendations.push(
        "Add standard resume sections: Summary, Experience, Education, Skills"
      );
    }
    if (factors.hasContact < 100) {
      recommendations.push(
        "Include complete contact information (email and phone)"
      );
    }
    return recommendations;
  }

  getKeywordSuggestions(missingKeywords) {
    return missingKeywords
      .slice(0, 5)
      .map(
        (keyword) =>
          `Consider adding "${keyword}" if relevant to your experience`
      );
  }

  getContentSuggestions(metrics) {
    const suggestions = [];
    if (!metrics.hasQuantifiableAchievements) {
      suggestions.push(
        "Add specific numbers and percentages to quantify your achievements"
      );
    }
    if (!metrics.hasActionVerbs) {
      suggestions.push(
        'Use strong action verbs like "developed", "managed", "implemented"'
      );
    }
    return suggestions;
  }

  getFormatSuggestions(metrics) {
    const suggestions = [];
    if (!metrics.hasProperSections) {
      suggestions.push(
        "Organize content into clear sections (Experience, Education, Skills)"
      );
    }
    if (!metrics.hasContactInfo) {
      suggestions.push("Include complete contact information at the top");
    }
    return suggestions;
  }

  calculateComprehensiveScore(scores) {
    const weights = {
      ats: 0.25,
      keyword: 0.3,
      content: 0.3,
      format: 0.15,
    };

    return Math.round(
      scores.ats * weights.ats +
        scores.keyword * weights.keyword +
        scores.content * weights.content +
        scores.format * weights.format
    );
  }
}

module.exports = new OptimizerService();
