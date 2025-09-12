const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: [true, "Resume must belong to a user"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Resume title is required"],
      trim: true,
      maxlength: [100, "Resume title cannot be more than 100 characters"],
    },
    content: {
      type: String,
      required: [true, "Resume content is required"],
    },
    originalFileName: {
      type: String,
      default: null,
    },
    fileType: {
      type: String,
      enum: ["pdf", "doc", "docx", "text"],
      default: "text",
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    analyses: [
      {
        jobDescription: {
          type: String,
          required: true,
        },
        score: {
          type: Number,
          min: 0,
          max: 100,
        },
        feedback: {
          type: Object, // Store the analysis result as JSON
          default: {},
        },
        analysisType: {
          type: String,
          enum: ["quick", "detailed", "ats"],
          default: "detailed",
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    isPublic: {
      type: Boolean,
      default: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
resumeSchema.index({ user: 1 });
resumeSchema.index({ createdAt: -1 });
resumeSchema.index({ user: 1, createdAt: -1 });
resumeSchema.index({ user: 1, isActive: 1 });
resumeSchema.index({ title: "text", content: "text" }); // Text search

// Virtual for latest analysis
resumeSchema.virtual("latestAnalysis").get(function () {
  if (this.analyses && this.analyses.length > 0) {
    return this.analyses[this.analyses.length - 1];
  }
  return null;
});

// Virtual for analysis count
resumeSchema.virtual("analysisCount").get(function () {
  return this.analyses ? this.analyses.length : 0;
});

// Update the updatedAt field before saving
resumeSchema.pre("save", function (next) {
  if (this.isModified() && !this.isNew) {
    this.version += 1;
  }
  next();
});

// Instance method to add analysis
resumeSchema.methods.addAnalysis = function (
  jobDescription,
  score,
  feedback,
  analysisType = "detailed"
) {
  this.analyses.push({
    jobDescription,
    score,
    feedback,
    analysisType,
  });
  return this.save();
};

// Instance method to get latest score
resumeSchema.methods.getLatestScore = function () {
  if (this.analyses && this.analyses.length > 0) {
    const latest = this.analyses[this.analyses.length - 1];
    return latest.score || 0;
  }
  return 0;
};

// Instance method to get score history
resumeSchema.methods.getScoreHistory = function () {
  if (!this.analyses || this.analyses.length === 0) {
    return [];
  }

  return this.analyses.map((analysis) => ({
    score: analysis.score,
    date: analysis.createdAt,
    analysisType: analysis.analysisType,
  }));
};

// Instance method to archive/soft delete
resumeSchema.methods.archive = function () {
  this.isActive = false;
  return this.save();
};

// Instance method to restore
resumeSchema.methods.restore = function () {
  this.isActive = true;
  return this.save();
};

// Static method to get user's active resumes
resumeSchema.statics.getUserActiveResumes = function (userId) {
  return this.find({ user: userId, isActive: true }).sort({ updatedAt: -1 });
};

// Static method to get user's resumes with pagination
resumeSchema.statics.getUserResumesPaginated = function (
  userId,
  page = 1,
  limit = 10
) {
  const skip = (page - 1) * limit;
  return this.find({ user: userId, isActive: true })
    .sort({ updatedAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("user", "name email");
};

// Static method for text search
resumeSchema.statics.searchResumes = function (userId, searchText) {
  return this.find({
    user: userId,
    isActive: true,
    $text: { $search: searchText },
  }).sort({ score: { $meta: "textScore" } });
};

module.exports = mongoose.model("Resume", resumeSchema);
