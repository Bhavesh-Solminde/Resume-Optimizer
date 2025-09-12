const mongoose = require("mongoose");

const optimizationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: [true, "Optimization must belong to a user"],
      index: true,
    },
    resume: {
      type: mongoose.Schema.ObjectId,
      ref: "Resume",
      required: [true, "Optimization must be linked to a resume"],
      index: true,
    },
    jobDescription: {
      type: String,
      required: [true, "Job description is required for optimization"],
      maxlength: [10000, "Job description cannot exceed 10000 characters"],
    },
    originalResumeText: {
      type: String,
      required: [true, "Original resume text is required"],
    },
    analysisResult: {
      review: {
        score: {
          type: Number,
          min: 0,
          max: 100,
          required: true,
        },
        atsFriendly: {
          type: Boolean,
          default: true,
        },
        summary: {
          type: String,
          maxlength: [500, "Summary cannot exceed 500 characters"],
        },
      },
      actionableFeedback: [
        {
          area: {
            type: String,
            required: true,
          },
          suggestion: {
            type: String,
            required: true,
          },
          priority: {
            type: String,
            enum: ["high", "medium", "low"],
            default: "medium",
          },
        },
      ],
      skillAnalysis: {
        matchedSkills: [String],
        missingSkills: [
          {
            skill: {
              type: String,
              required: true,
            },
            recommendation: {
              name: String,
              url: String,
            },
          },
        ],
        skillScore: {
          type: Number,
          min: 0,
          max: 100,
        },
      },
      diffView: {
        originalText: String,
        suggestedText: String,
      },
      keywords: {
        found: [String],
        missing: [String],
        suggestions: [String],
      },
    },
    optimizationType: {
      type: String,
      enum: ["ats", "keyword", "content", "format", "comprehensive"],
      default: "comprehensive",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    processingTime: {
      type: Number, // Time in milliseconds
      default: 0,
    },
    aiModel: {
      type: String,
      default: "gpt-4o",
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    feedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      comment: String,
      isHelpful: Boolean,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
optimizationSchema.index({ user: 1, createdAt: -1 });
optimizationSchema.index({ resume: 1, createdAt: -1 });
optimizationSchema.index({ status: 1 });
optimizationSchema.index({ optimizationType: 1 });
optimizationSchema.index({ "analysisResult.review.score": -1 });

// Virtual for improvement percentage
optimizationSchema.virtual("improvementPotential").get(function () {
  if (this.analysisResult && this.analysisResult.review) {
    const currentScore = this.analysisResult.review.score;
    return Math.max(0, 100 - currentScore);
  }
  return 0;
});

// Virtual for performance category
optimizationSchema.virtual("performanceCategory").get(function () {
  if (this.analysisResult && this.analysisResult.review) {
    const score = this.analysisResult.review.score;
    if (score >= 90) return "excellent";
    if (score >= 80) return "good";
    if (score >= 70) return "average";
    if (score >= 60) return "needs_improvement";
    return "poor";
  }
  return "unknown";
});

// Pre-save middleware to update processing time
optimizationSchema.pre("save", function (next) {
  if (this.isModified("status") && this.status === "completed") {
    if (!this.processingTime) {
      this.processingTime = Date.now() - this.createdAt.getTime();
    }
  }
  next();
});

// Instance method to mark as completed
optimizationSchema.methods.markCompleted = function (analysisResult) {
  this.status = "completed";
  this.analysisResult = analysisResult;
  this.processingTime = Date.now() - this.createdAt.getTime();
  return this.save();
};

// Instance method to mark as failed
optimizationSchema.methods.markFailed = function (error) {
  this.status = "failed";
  this.error = error;
  return this.save();
};

// Instance method to add user feedback
optimizationSchema.methods.addFeedback = function (rating, comment, isHelpful) {
  this.feedback = {
    rating,
    comment,
    isHelpful,
  };
  return this.save();
};

// Static method to get user's optimization history
optimizationSchema.statics.getUserOptimizations = function (
  userId,
  limit = 20
) {
  return this.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("resume", "title")
    .populate("user", "name email");
};

// Static method to get optimization statistics
optimizationSchema.statics.getOptimizationStats = function (userId) {
  return this.aggregate([
    { $match: { user: mongoose.Types.ObjectId(userId), status: "completed" } },
    {
      $group: {
        _id: null,
        totalOptimizations: { $sum: 1 },
        averageScore: { $avg: "$analysisResult.review.score" },
        averageProcessingTime: { $avg: "$processingTime" },
        optimizationTypes: { $addToSet: "$optimizationType" },
      },
    },
  ]);
};

// Static method to get recent optimizations
optimizationSchema.statics.getRecentOptimizations = function (days = 7) {
  const dateThreshold = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  return this.find({
    createdAt: { $gte: dateThreshold },
    status: "completed",
  })
    .sort({ createdAt: -1 })
    .populate("user", "name email")
    .populate("resume", "title");
};

module.exports = mongoose.model("Optimization", optimizationSchema);
