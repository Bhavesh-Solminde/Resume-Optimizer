const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: [true, "Resume must belong to a user"],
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
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for performance
resumeSchema.index({ user: 1 });
resumeSchema.index({ createdAt: -1 });
resumeSchema.index({ user: 1, createdAt: -1 });

// Update the updatedAt field before saving
resumeSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

// Instance method to add analysis
resumeSchema.methods.addAnalysis = function (jobDescription, score, feedback) {
  this.analyses.push({
    jobDescription,
    score,
    feedback,
  });
  return this.save();
};

// Static method to get user's resumes
resumeSchema.statics.getUserResumes = function (userId) {
  return this.find({ user: userId }).sort({ updatedAt: -1 });
};

module.exports = mongoose.model("Resume", resumeSchema);
