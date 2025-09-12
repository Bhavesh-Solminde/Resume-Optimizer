const express = require("express");
const authController = require("../controllers/authController");
const {
  authenticateToken,
  loginAttemptLimiter,
  apiLimiter,
} = require("../middleware");

const router = express.Router();

// Apply API rate limiting to all auth routes
router.use(apiLimiter);

/**
 * @route   POST /api/auth/signup
 * @desc    Register new user
 * @access  Public
 */
router.post("/signup", authController.signup);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post("/login", loginAttemptLimiter, authController.login);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Public
 */
router.post("/logout", authController.logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get("/me", authenticateToken, authController.getCurrentUser);

/**
 * @route   PUT /api/auth/update-profile
 * @desc    Update user profile
 * @access  Private
 */
router.put("/update-profile", authenticateToken, authController.updateProfile);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
router.put(
  "/change-password",
  authenticateToken,
  authController.changePassword
);

/**
 * @route   POST /api/auth/upgrade
 * @desc    Upgrade user to premium
 * @access  Private
 */
router.post("/upgrade", authenticateToken, authController.upgradeToPremium);

/**
 * @route   GET /api/auth/usage
 * @desc    Get user usage information
 * @access  Private
 */
router.get("/usage", authenticateToken, authController.getUsage);

module.exports = router;
