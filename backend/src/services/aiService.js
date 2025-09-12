const OpenAI = require("openai");
const config = require("../config/env");
const logger = require("../config/logger");

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.OPENAI_API_KEY,
    });
    this.isConfigured = !!config.OPENAI_API_KEY;
    this.defaultModel = "gpt-4o";
  }

  /**
   * Check if AI service is properly configured
   * @returns {boolean} - Configuration status
   */
  isAvailable() {
    return this.isConfigured;
  }

  /**
   * Generate comprehensive resume analysis
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description (optional)
   * @returns {Promise<Object>} - Analysis result
   */
  async analyzeResume(resumeText, jobDescription = "") {
    try {
      if (!this.isAvailable()) {
        return this.getFallbackAnalysis(resumeText, jobDescription);
      }

      const prompt = this.buildAnalysisPrompt(resumeText, jobDescription);

      logger.debug("Starting AI resume analysis", {
        resumeLength: resumeText.length,
        hasJobDescription: !!jobDescription,
      });

      const response = await this.openai.chat.completions.create({
        model: this.defaultModel,
        messages: [
          {
            role: "system",
            content:
              "You are an expert career coach and resume analyst. Provide detailed feedback followed by a JSON object.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI service");
      }

      return this.parseAIResponse(content);
    } catch (error) {
      logger.error("AI analysis failed", { error: error.message });
      return this.getFallbackAnalysis(resumeText, jobDescription);
    }
  }

  /**
   * Stream resume analysis for real-time feedback
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description (optional)
   * @returns {AsyncGenerator} - Streaming response
   */
  async *streamAnalysis(resumeText, jobDescription = "") {
    try {
      if (!this.isAvailable()) {
        yield* this.streamFallbackAnalysis(resumeText, jobDescription);
        return;
      }

      const prompt = this.buildAnalysisPrompt(resumeText, jobDescription);

      const stream = await this.openai.chat.completions.create({
        model: this.defaultModel,
        messages: [
          {
            role: "system",
            content:
              "You are an expert career coach and resume analyst. Provide detailed feedback followed by a JSON object.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: true,
        temperature: 0.7,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield { text: content };
        }
      }

      yield { event: "done" };
    } catch (error) {
      logger.error("AI streaming analysis failed", { error: error.message });
      yield* this.streamFallbackAnalysis(resumeText, jobDescription);
    }
  }

  /**
   * Quick score calculation for resume
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @returns {Promise<number>} - Score (0-100)
   */
  async calculateQuickScore(resumeText, jobDescription) {
    try {
      if (!this.isAvailable()) {
        return this.calculateFallbackScore(resumeText, jobDescription);
      }

      const prompt = `Rate this resume against the job description on a scale of 0-100. Consider ATS compatibility, keyword matching, relevant experience, and overall quality. Respond with just a number.

Resume: ${resumeText.substring(0, 2000)}
Job Description: ${jobDescription.substring(0, 1000)}`;

      const response = await this.openai.chat.completions.create({
        model: this.defaultModel,
        messages: [
          {
            role: "system",
            content:
              "You are a resume scoring AI. Respond with only a number between 0-100.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 10,
      });

      const score =
        parseInt(response.choices[0]?.message?.content?.trim()) || 0;
      return Math.min(Math.max(score, 0), 100);
    } catch (error) {
      logger.error("AI scoring failed", { error: error.message });
      return this.calculateFallbackScore(resumeText, jobDescription);
    }
  }

  /**
   * Build analysis prompt
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @returns {string} - Formatted prompt
   */
  buildAnalysisPrompt(resumeText, jobDescription) {
    const basePrompt = `You are an expert AI career coach and resume analyst. Analyze the following resume and provide comprehensive feedback to improve it.`;

    let prompt = basePrompt;

    if (jobDescription) {
      prompt += `\n\nJob Description:\n${jobDescription}\n\nAnalyze this resume against the above job description.`;
    } else {
      prompt += `\n\nAnalyze this resume and provide detailed insights, recommendations, and suggestions for improvement.`;
    }

    prompt += `\n\nResume:\n${resumeText}`;

    prompt += `\n\nPlease provide your analysis and then end with a JSON object in this EXACT format:
{
  "review": {
    "score": [number 0-100],
    "atsFriendly": [boolean],
    "summary": "[brief one-sentence summary]"
  },
  "actionableFeedback": [
    { "area": "[area name]", "suggestion": "[specific suggestion]" }
  ],
  "skillAnalysis": {
    "matchedSkills": ["[skill1]", "[skill2]"],
    "missingSkills": [
      { "skill": "[skill name]", "recommendation": { "name": "[resource name]", "url": "[resource url]" } }
    ]
  },
  "diffView": {
    "originalText": "[original resume section]",
    "suggestedText": "[improved version of the same section]"
  }
}`;

    return prompt;
  }

  /**
   * Parse AI response to extract JSON data
   * @param {string} content - AI response content
   * @returns {Object} - Parsed analysis
   */
  parseAIResponse(content) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonData = JSON.parse(jsonMatch[0]);
        return {
          success: true,
          analysis: content,
          data: jsonData,
        };
      }

      throw new Error("No valid JSON found in response");
    } catch (error) {
      logger.warn("Failed to parse AI response JSON", { error: error.message });

      // Return the content as analysis even if JSON parsing fails
      return {
        success: true,
        analysis: content,
        data: this.createFallbackData(),
      };
    }
  }

  /**
   * Create fallback data structure
   * @returns {Object} - Fallback analysis data
   */
  createFallbackData() {
    return {
      review: {
        score: 72,
        atsFriendly: true,
        summary:
          "Good foundation with room for improvement in quantification and keyword optimization.",
      },
      actionableFeedback: [
        {
          area: "Impact Quantification",
          suggestion:
            "Add specific metrics and numbers to demonstrate the impact of your work.",
        },
        {
          area: "Technical Keywords",
          suggestion:
            "Incorporate more relevant technical keywords from the job description.",
        },
        {
          area: "Action Verbs",
          suggestion:
            "Replace weak verbs with strong action verbs like 'developed', 'implemented', 'optimized'.",
        },
      ],
      skillAnalysis: {
        matchedSkills: ["JavaScript", "HTML", "CSS", "Frontend Development"],
        missingSkills: [
          {
            skill: "React.js",
            recommendation: {
              name: "React Official Tutorial",
              url: "https://react.dev/learn",
            },
          },
          {
            skill: "Node.js",
            recommendation: {
              name: "Node.js Documentation",
              url: "https://nodejs.org/en/docs/",
            },
          },
        ],
      },
      diffView: {
        originalText: "Worked on web development projects using JavaScript.",
        suggestedText:
          "Developed 5+ responsive web applications using JavaScript, React, and modern CSS frameworks.",
      },
    };
  }

  /**
   * Get fallback analysis when AI is not available
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @returns {Object} - Fallback analysis
   */
  getFallbackAnalysis(resumeText, jobDescription) {
    const score = this.calculateFallbackScore(resumeText, jobDescription);
    const analysis = this.generateFallbackAnalysis(score);

    return {
      success: true,
      analysis,
      data: {
        ...this.createFallbackData(),
        review: {
          ...this.createFallbackData().review,
          score,
        },
      },
      isDemo: true,
    };
  }

  /**
   * Stream fallback analysis
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   */
  async *streamFallbackAnalysis(resumeText, jobDescription) {
    const analysis = this.generateFallbackAnalysis(
      this.calculateFallbackScore(resumeText, jobDescription)
    );

    // Stream the analysis character by character
    for (let i = 0; i < analysis.length; i += 10) {
      const chunk = analysis.slice(i, i + 10);
      yield { text: chunk };
      // Add small delay to simulate streaming
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    yield { event: "done" };
  }

  /**
   * Calculate fallback score
   * @param {string} resumeText - Resume content
   * @param {string} jobDescription - Job description
   * @returns {number} - Calculated score
   */
  calculateFallbackScore(resumeText, jobDescription) {
    if (!resumeText) return 0;

    let score = 50; // Base score

    // Length-based scoring
    const wordCount = resumeText.split(/\s+/).length;
    if (wordCount > 100 && wordCount < 800) {
      score += 15;
    } else if (wordCount >= 50) {
      score += 10;
    }

    // Keyword matching if job description provided
    if (jobDescription) {
      const resumeWords = resumeText.toLowerCase().split(/\s+/);
      const jobWords = jobDescription
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3);

      const matchingWords = resumeWords.filter(
        (word) => word.length > 3 && jobWords.includes(word)
      );

      const matchPercentage =
        matchingWords.length / Math.max(jobWords.length, 1);
      score += Math.min(matchPercentage * 30, 25);
    }

    // Common resume sections check
    const sections = [
      "experience",
      "education",
      "skills",
      "summary",
      "objective",
    ];
    const foundSections = sections.filter((section) =>
      resumeText.toLowerCase().includes(section)
    );
    score += foundSections.length * 2;

    return Math.min(Math.max(Math.round(score), 0), 100);
  }

  /**
   * Generate fallback analysis text
   * @param {number} score - Calculated score
   * @returns {string} - Analysis text
   */
  generateFallbackAnalysis(score) {
    return `🎯 **AI Resume Analysis - Demo Mode**

Thank you for testing our AI Resume Co-Pilot! Due to API limitations, we're showing you a demo analysis.

## 📊 Resume Overview (Score: ${score}/100)
Your resume shows strong technical foundations, but there are several areas where we can enhance your presentation to better match the job requirements.

## 🔍 Key Findings:
• **Strong Points**: Good technical background and relevant experience
• **Areas for Improvement**: Need to quantify achievements and add missing skills
• **ATS Compatibility**: Some formatting improvements needed

## 💡 Specific Recommendations:
1. **Add Metrics**: Include numbers to quantify your impact (e.g., "Improved performance by 40%")
2. **Keywords**: Add more relevant technical keywords from the job description
3. **Action Verbs**: Replace passive language with strong action verbs

## 🎯 Skill Gap Analysis:
Based on the job description, you're missing some key skills that should be highlighted or learned.

Ready to see the detailed breakdown? Check the sections below for actionable improvements!`;
  }
}

module.exports = new AIService();
