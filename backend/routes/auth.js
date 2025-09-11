const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const passport = require("passport");
const User = require("../models/User");
const { loginAttemptLimiter } = require("../middleware/auth");

const router = express.Router();

// Generate JWT token
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "fallback-secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// Send token response
const createSendToken = (user, statusCode, res, message = "Success") => {
  const token = signToken(user._id);
  const cookieOptions = {
    expires: new Date(
      Date.now() +
        (process.env.JWT_COOKIE_EXPIRES_IN || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };

  res.cookie("jwt", token, cookieOptions);

  // Remove password from output
  user.password = undefined;

  // Add usage information
  const usageInfo = user.getRemainingAnalyses();

  res.status(statusCode).json({
    status: "success",
    message,
    token,
    data: {
      user: {
        ...user.toObject(),
        usage: usageInfo,
      },
    },
  });
};

// @route   POST /api/auth/signup
// @desc    Register new user
// @access  Public
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password, passwordConfirm } = req.body;

    // Validation
    if (!name || !email || !password || !passwordConfirm) {
      return res.status(400).json({
        status: "fail",
        message: "Please provide all required fields",
      });
    }

    if (password !== passwordConfirm) {
      return res.status(400).json({
        status: "fail",
        message: "Passwords do not match",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        status: "fail",
        message: "Password must be at least 8 characters long",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: "fail",
        message: "User already exists with this email",
      });
    }

    // Parse name into firstName and lastName
    const nameParts = name
      .trim()
      .split(" ")
      .filter((part) => part.length > 0);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";

    // Validate that we at least have a first name
    if (!firstName) {
      return res.status(400).json({
        status: "fail",
        message: "Please provide at least a first name",
      });
    }

    // Create new user
    const userData = {
      firstName,
      email,
      password,
    };

    // Only add lastName if it's not empty
    if (lastName) {
      userData.lastName = lastName;
    }

    const newUser = await User.create(userData);

    createSendToken(newUser, 201, res, "Account created successfully!");
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({
      status: "error",
      message: "Error creating account. Please try again.",
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post("/login", loginAttemptLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password exist
    if (!email || !password) {
      return res.status(400).json({
        status: "fail",
        message: "Please provide email and password",
      });
    }

    // Check if user exists and password is correct
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.correctPassword(password, user.password))) {
      return res.status(401).json({
        status: "fail",
        message: "Incorrect email or password",
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    createSendToken(user, 200, res, "Logged in successfully!");
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      status: "error",
      message: "Error logging in. Please try again.",
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Public
router.post("/logout", (req, res) => {
  res.cookie("jwt", "loggedout", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  if (req.logout) {
    req.logout((err) => {
      if (err) {
        console.error("Logout error:", err);
      }
    });
  }

  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get("/me", async (req, res) => {
  try {
    // Check for JWT token
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback-secret"
    );

    // Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: "fail",
        message: "The user belonging to this token does no longer exist",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        user: {
          ...currentUser.toObject(),
          usage: currentUser.getRemainingAnalyses(),
        },
      },
    });
  } catch (error) {
    res.status(401).json({
      status: "fail",
      message: "Invalid token",
    });
  }
});

// @route   POST /api/auth/upgrade
// @desc    Upgrade user to premium
// @access  Private
router.post("/upgrade", async (req, res) => {
  try {
    // Check for JWT token
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback-secret"
    );

    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "The user belonging to this token does no longer exist",
      });
    }

    // Upgrade user to premium
    user.isPremium = true;
    await user.save();

    res.status(200).json({
      status: "success",
      message: "Successfully upgraded to premium!",
      data: {
        user: {
          ...user.toObject(),
          usage: user.getRemainingAnalyses(),
        },
      },
    });
  } catch (error) {
    console.error("Upgrade error:", error);
    res.status(500).json({
      status: "error",
      message: "Error upgrading account. Please try again.",
    });
  }
});

// @route   GET /api/auth/usage
// @desc    Get user usage information
// @access  Private
router.get("/usage", async (req, res) => {
  try {
    // Check for JWT token
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback-secret"
    );

    // Check if user still exists
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "The user belonging to this token does no longer exist",
      });
    }

    res.status(200).json({
      status: "success",
      data: {
        usage: user.getRemainingAnalyses(),
        canAnalyze: user.canAnalyze(),
        isPremium: user.isPremium,
      },
    });
  } catch (error) {
    console.error("Usage fetch error:", error);
    res.status(500).json({
      status: "error",
      message: "Error fetching usage information. Please try again.",
    });
  }
});

// @route   GET /api/auth/google
// @desc    Auth with Google
// @access  Public
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// @route   GET /api/auth/google/callback
// @desc    Google auth callback
// @access  Public
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${process.env.CLIENT_URL}/login?error=google-auth-failed`,
  }),
  async (req, res) => {
    try {
      // Successful authentication
      const token = signToken(req.user._id);

      // Set cookie
      const cookieOptions = {
        expires: new Date(
          Date.now() +
            (process.env.JWT_COOKIE_EXPIRES_IN || 7) * 24 * 60 * 60 * 1000
        ),
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
      };

      res.cookie("jwt", token, cookieOptions);

      // Redirect to frontend with success
      res.redirect(`${process.env.CLIENT_URL}/?auth=success&token=${token}`);
    } catch (error) {
      console.error("Google auth callback error:", error);
      res.redirect(`${process.env.CLIENT_URL}/login?error=auth-failed`);
    }
  }
);

// @route   PUT /api/auth/update-profile
// @desc    Update user profile
// @access  Private
router.put("/update-profile", async (req, res) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback-secret"
    );
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "No user found with that ID",
      });
    }

    // Update allowed fields
    const { name, email } = req.body;

    if (name) user.name = name;
    if (email) {
      // Check if email is already taken
      const existingUser = await User.findOne({ email });
      if (existingUser && existingUser._id.toString() !== user._id.toString()) {
        return res.status(400).json({
          status: "fail",
          message: "Email is already taken",
        });
      }
      user.email = email;
    }

    await user.save();

    res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      status: "error",
      message: "Error updating profile",
    });
  }
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put("/change-password", async (req, res) => {
  try {
    const token = req.headers.authorization?.startsWith("Bearer")
      ? req.headers.authorization.split(" ")[1]
      : req.cookies?.jwt;

    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "You are not logged in",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "fallback-secret"
    );
    const user = await User.findById(decoded.id).select("+password");

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "No user found with that ID",
      });
    }

    const { currentPassword, newPassword, passwordConfirm } = req.body;

    // Check if current password is correct
    if (!(await user.correctPassword(currentPassword, user.password))) {
      return res.status(400).json({
        status: "fail",
        message: "Your current password is incorrect",
      });
    }

    // Check if new password and confirm match
    if (newPassword !== passwordConfirm) {
      return res.status(400).json({
        status: "fail",
        message: "New passwords do not match",
      });
    }

    // Check password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        status: "fail",
        message: "New password must be at least 8 characters long",
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Send new token
    createSendToken(user, 200, res, "Password changed successfully!");
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      status: "error",
      message: "Error changing password",
    });
  }
});

module.exports = router;
