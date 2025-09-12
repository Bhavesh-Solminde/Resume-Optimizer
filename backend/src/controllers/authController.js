const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { User } = require("../models");
const config = require("../config/env");
const logger = require("../config/logger");
const { validateEmail, validatePassword } = require("../utils/validators");

class AuthController {
  /**
   * Generate JWT token
   * @param {string} id - User ID
   * @returns {string} - JWT token
   */
  generateToken(id) {
    return jwt.sign({ id }, config.JWT_SECRET, {
      expiresIn: config.JWT_EXPIRES_IN,
    });
  }

  /**
   * Create and send token response
   * @param {Object} user - User object
   * @param {number} statusCode - HTTP status code
   * @param {Object} res - Express response object
   * @param {string} message - Response message
   */
  createSendToken(user, statusCode, res, message = "Success") {
    const token = this.generateToken(user._id);
    const cookieOptions = {
      expires: new Date(
        Date.now() + config.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000
      ),
      httpOnly: true,
      secure: config.NODE_ENV === "production",
      sameSite: "lax",
    };

    res.cookie("jwt", token, cookieOptions);

    // Remove password from output
    const userResponse = user.toObject();
    delete userResponse.password;

    // Add usage information
    const usageInfo = user.getRemainingAnalyses();

    res.status(statusCode).json({
      status: "success",
      message,
      token,
      data: {
        user: {
          ...userResponse,
          usage: usageInfo,
        },
      },
    });
  }

  /**
   * Register new user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async signup(req, res) {
    try {
      const { name, email, password, passwordConfirm } = req.body;

      // Validation
      if (!name || !email || !password || !passwordConfirm) {
        return res.status(400).json({
          status: "fail",
          message: "Please provide all required fields",
        });
      }

      // Email validation
      const emailValidation = validateEmail(email);
      if (!emailValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: emailValidation.error,
        });
      }

      // Password validation
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: passwordValidation.error,
        });
      }

      if (password !== passwordConfirm) {
        return res.status(400).json({
          status: "fail",
          message: "Passwords do not match",
        });
      }

      // Check if user already exists
      const existingUser = await User.findByEmail(email);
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
        email: email.toLowerCase(),
        password,
      };

      // Only add lastName if it's not empty
      if (lastName) {
        userData.lastName = lastName;
      }

      const newUser = await User.create(userData);

      logger.info("New user registered", {
        userId: newUser._id,
        email: newUser.email,
      });

      this.createSendToken(newUser, 201, res, "Account created successfully!");
    } catch (error) {
      logger.error("Signup error", { error: error.message });

      // Handle duplicate key error
      if (error.code === 11000) {
        return res.status(400).json({
          status: "fail",
          message: "User already exists with this email",
        });
      }

      res.status(500).json({
        status: "error",
        message: "Error creating account. Please try again.",
      });
    }
  }

  /**
   * Login user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Check if email and password exist
      if (!email || !password) {
        return res.status(400).json({
          status: "fail",
          message: "Please provide email and password",
        });
      }

      // Email validation
      const emailValidation = validateEmail(email);
      if (!emailValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: "Please provide a valid email address",
        });
      }

      // Check if user exists and password is correct
      const user = await User.findOne({ email: email.toLowerCase() }).select(
        "+password"
      );

      if (!user || !(await user.correctPassword(password, user.password))) {
        return res.status(401).json({
          status: "fail",
          message: "Incorrect email or password",
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          status: "fail",
          message: "Your account has been deactivated. Please contact support.",
        });
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      logger.info("User logged in", {
        userId: user._id,
        email: user.email,
      });

      this.createSendToken(user, 200, res, "Logged in successfully!");
    } catch (error) {
      logger.error("Login error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error logging in. Please try again.",
      });
    }
  }

  /**
   * Logout user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  logout(req, res) {
    try {
      res.cookie("jwt", "loggedout", {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
      });

      logger.info("User logged out", {
        userId: req.user?._id,
      });

      res.status(200).json({
        status: "success",
        message: "Logged out successfully",
      });
    } catch (error) {
      logger.error("Logout error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error during logout",
      });
    }
  }

  /**
   * Get current user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getCurrentUser(req, res) {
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
      const decoded = jwt.verify(token, config.JWT_SECRET);

      // Check if user still exists
      const currentUser = await User.findById(decoded.id);
      if (!currentUser) {
        return res.status(401).json({
          status: "fail",
          message: "The user belonging to this token no longer exists",
        });
      }

      // Check if user is active
      if (!currentUser.isActive) {
        return res.status(401).json({
          status: "fail",
          message: "Your account has been deactivated",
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
      logger.error("Get current user error", { error: error.message });
      res.status(401).json({
        status: "fail",
        message: "Invalid token",
      });
    }
  }

  /**
   * Update user profile
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async updateProfile(req, res) {
    try {
      const { name, email } = req.body;
      const user = req.user;

      // Update allowed fields
      if (name) {
        const nameParts = name
          .trim()
          .split(" ")
          .filter((part) => part.length > 0);

        user.firstName = nameParts[0] || user.firstName;
        user.lastName =
          nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";
      }

      if (email) {
        // Email validation
        const emailValidation = validateEmail(email);
        if (!emailValidation.isValid) {
          return res.status(400).json({
            status: "fail",
            message: emailValidation.error,
          });
        }

        // Check if email is already taken
        const existingUser = await User.findByEmail(email);
        if (
          existingUser &&
          existingUser._id.toString() !== user._id.toString()
        ) {
          return res.status(400).json({
            status: "fail",
            message: "Email is already taken",
          });
        }
        user.email = email.toLowerCase();
      }

      await user.save();

      logger.info("Profile updated", {
        userId: user._id,
        email: user.email,
      });

      res.status(200).json({
        status: "success",
        message: "Profile updated successfully",
        data: {
          user: {
            ...user.toObject(),
            usage: user.getRemainingAnalyses(),
          },
        },
      });
    } catch (error) {
      logger.error("Update profile error", { error: error.message });

      // Handle duplicate key error
      if (error.code === 11000) {
        return res.status(400).json({
          status: "fail",
          message: "Email is already taken",
        });
      }

      res.status(500).json({
        status: "error",
        message: "Error updating profile",
      });
    }
  }

  /**
   * Change user password
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword, passwordConfirm } = req.body;
      const user = await User.findById(req.user._id).select("+password");

      if (!currentPassword || !newPassword || !passwordConfirm) {
        return res.status(400).json({
          status: "fail",
          message:
            "Please provide current password, new password, and confirmation",
        });
      }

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

      // Password validation
      const passwordValidation = validatePassword(newPassword);
      if (!passwordValidation.isValid) {
        return res.status(400).json({
          status: "fail",
          message: passwordValidation.error,
        });
      }

      // Update password
      user.password = newPassword;
      await user.save();

      logger.info("Password changed", {
        userId: user._id,
        email: user.email,
      });

      // Send new token
      this.createSendToken(user, 200, res, "Password changed successfully!");
    } catch (error) {
      logger.error("Change password error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error changing password",
      });
    }
  }

  /**
   * Upgrade user to premium
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async upgradeToPremium(req, res) {
    try {
      const user = req.user;

      if (user.isPremium) {
        return res.status(400).json({
          status: "fail",
          message: "User is already premium",
        });
      }

      // Upgrade user to premium
      await user.upgradeToPremium();

      logger.info("User upgraded to premium", {
        userId: user._id,
        email: user.email,
      });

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
      logger.error("Upgrade error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error upgrading account. Please try again.",
      });
    }
  }

  /**
   * Get user usage information
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  async getUsage(req, res) {
    try {
      const user = req.user;

      res.status(200).json({
        status: "success",
        data: {
          usage: user.getRemainingAnalyses(),
          canAnalyze: user.canAnalyze(),
          isPremium: user.isPremium,
        },
      });
    } catch (error) {
      logger.error("Usage fetch error", { error: error.message });
      res.status(500).json({
        status: "error",
        message: "Error fetching usage information. Please try again.",
      });
    }
  }
}

module.exports = new AuthController();
