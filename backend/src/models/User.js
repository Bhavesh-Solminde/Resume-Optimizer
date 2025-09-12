const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const config = require("../config/env");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email",
      ],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId; // Password required if not Google user
      },
      minlength: [6, "Password must be at least 6 characters long"],
      select: false, // Don't include password in queries by default
    },
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      maxlength: [50, "First name cannot be more than 50 characters"],
    },
    lastName: {
      type: String,
      required: false, // Allow users to have just a first name
      trim: true,
      maxlength: [50, "Last name cannot be more than 50 characters"],
    },
    googleId: {
      type: String,
      sparse: true, // Allow multiple null values but unique non-null values
    },
    avatar: {
      type: String,
      default: null,
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    analysisCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAnalyses: {
      type: Number,
      default: config.FREE_TIER_MAX_ANALYSES,
      min: 0,
    },
    dailyAnalysisCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastAnalysisDate: {
      type: Date,
      default: null,
    },
    maxDailyAnalyses: {
      type: Number,
      default: config.FREE_TIER_MAX_DAILY_ANALYSES,
      min: 0,
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: String,
    lastLogin: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 }, { sparse: true });
userSchema.index({ isActive: 1 });
userSchema.index({ lastActive: -1 });

// Virtual for full name
userSchema.virtual("name").get(function () {
  if (this.lastName) {
    return `${this.firstName} ${this.lastName}`.trim();
  }
  return this.firstName || "";
});

userSchema.virtual("fullName").get(function () {
  return this.name;
});

// Hash password before saving
userSchema.pre("save", async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified("password")) return next();

  // Only hash if password exists (Google users might not have password)
  if (this.password) {
    // Hash password with cost of 12
    this.password = await bcrypt.hash(this.password, 12);
  }

  next();
});

// Update lastActive when user is saved
userSchema.pre("save", function (next) {
  if (this.isNew || this.isModified()) {
    this.lastActive = new Date();
  }
  next();
});

// Instance method to check password
userSchema.methods.correctPassword = async function (
  candidatePassword,
  userPassword
) {
  if (!candidatePassword || !userPassword) {
    return false;
  }
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Instance method to check if user can make more analyses
userSchema.methods.canAnalyze = function () {
  if (this.isPremium) return true;

  // Check if user has used initial analyses
  if (this.analysisCount < this.maxAnalyses) {
    return true;
  }

  // Check daily limit after initial uses
  const today = new Date();
  const lastAnalysis = this.lastAnalysisDate;

  // Reset daily count if it's a new day
  if (!lastAnalysis || !this.isSameDay(lastAnalysis, today)) {
    return true;
  }

  return this.dailyAnalysisCount < this.maxDailyAnalyses;
};

// Instance method to increment analysis count
userSchema.methods.incrementAnalysisCount = async function () {
  if (this.isPremium) {
    this.lastActive = new Date();
    return this.save();
  }

  const today = new Date();
  const lastAnalysis = this.lastAnalysisDate;

  // Reset daily count if it's a new day
  if (!lastAnalysis || !this.isSameDay(lastAnalysis, today)) {
    this.dailyAnalysisCount = 0;
  }

  // Increment appropriate counter
  if (this.analysisCount < this.maxAnalyses) {
    this.analysisCount += 1;
  } else {
    this.dailyAnalysisCount += 1;
  }

  this.lastAnalysisDate = today;
  this.lastActive = new Date();
  return this.save();
};

// Helper method to check if two dates are the same day
userSchema.methods.isSameDay = function (date1, date2) {
  if (!date1 || !date2) return false;

  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

// Method to get remaining analyses
userSchema.methods.getRemainingAnalyses = function () {
  if (this.isPremium) {
    return {
      unlimited: true,
      totalUsed: this.analysisCount,
      remaining: -1, // Unlimited
      remainingAnalyses: -1, // Unlimited
      type: "premium",
    };
  }

  let totalUsed = this.analysisCount;
  let remainingAnalyses = 0;

  if (this.analysisCount < this.maxAnalyses) {
    // Still in initial analyses
    remainingAnalyses = this.maxAnalyses - this.analysisCount;
    return {
      type: "initial",
      totalUsed: totalUsed,
      remaining: remainingAnalyses,
      remainingAnalyses: remainingAnalyses,
      maxInitial: this.maxAnalyses,
    };
  }

  const today = new Date();
  const lastAnalysis = this.lastAnalysisDate;

  // Reset daily count if it's a new day
  if (!lastAnalysis || !this.isSameDay(lastAnalysis, today)) {
    remainingAnalyses = this.maxDailyAnalyses;
  } else {
    remainingAnalyses = Math.max(
      0,
      this.maxDailyAnalyses - this.dailyAnalysisCount
    );
  }

  return {
    type: "daily",
    totalUsed: totalUsed,
    remaining: remainingAnalyses,
    remainingAnalyses: remainingAnalyses,
    maxDaily: this.maxDailyAnalyses,
    dailyUsed: this.dailyAnalysisCount,
  };
};

// Instance method to upgrade to premium
userSchema.methods.upgradeToPremium = async function () {
  this.isPremium = true;
  return this.save();
};

// Static method to find by email
userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to find active users
userSchema.statics.findActiveUsers = function () {
  return this.find({ isActive: true });
};

module.exports = mongoose.model("User", userSchema);
