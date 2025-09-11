const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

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
    },
    maxAnalyses: {
      type: Number,
      default: 5, // Free tier limit
    },
    dailyAnalysisCount: {
      type: Number,
      default: 0,
    },
    lastAnalysisDate: {
      type: Date,
      default: null,
    },
    maxDailyAnalyses: {
      type: Number,
      default: 3, // Daily limit after initial 5 uses
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: String,
    createdAt: {
      type: Date,
      default: Date.now,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for full name
userSchema.virtual("name").get(function () {
  if (this.lastName) {
    return `${this.firstName} ${this.lastName}`.trim();
  }
  return this.firstName || "";
});

// Hash password before saving
userSchema.pre("save", async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified("password")) return next();

  // Only hash if password exists (Google users might not have password)
  if (this.password) {
    // Hash password with cost of 12
    const hashedPassword = await bcrypt.hash(this.password, 12);
    this.password = hashedPassword;
  }

  next();
});

// Instance method to check password
userSchema.methods.correctPassword = async function (
  candidatePassword,
  userPassword
) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Instance method to check if user can make more analyses
userSchema.methods.canAnalyze = function () {
  if (this.isPremium) return true;

  // Check if user has used initial 5 analyses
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
userSchema.methods.incrementAnalysisCount = function () {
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

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Ensure virtual fields are serialized
userSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("User", userSchema);
