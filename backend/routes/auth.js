// routes/auth.js
const express = require('express');
const router = express.Router();

// 1. Import controllers from authController.js
const {
  register,
  login,
  adminLogin,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  googleAuth,
} = require('../controllers/authController');

// 2. Import middleware from middleware/auth.js
const {
  authenticate,
  validateRegistration,
  validateLogin,
  validateAdminLogin,
  validateGoogleAuth,
  validateForgotPassword,
  validateResetPassword,
} = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (Farmer, Vendor, or Buyer)
 * @access  Public
 */
router.post('/register', validateRegistration, register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user & get token
 * @access  Public
 */
router.post('/login', validateLogin, login);

/**
 * @route   POST /api/auth/admin/login
 * @desc    Admin login
 * @access  Public
 */
router.post('/admin/login', validateAdminLogin, adminLogin);

/**
 * @route   POST /api/auth/google
 * @desc    Google SSO login / register
 * @access  Public
 */
router.post('/google', validateGoogleAuth, googleAuth);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Request password reset code
 * @access  Public
 */
router.post('/forgot-password', validateForgotPassword, forgotPassword);

/**
 * @route   PUT /api/auth/reset-password/:resetToken
 * @desc    Reset password using OTP code
 * @access  Public
 */
router.put('/reset-password/:resetToken', validateResetPassword, resetPassword);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user & clear cookie
 * @access  Private
 */
router.post('/logout', authenticate, logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user profile
 * @access  Private
 */
router.get('/me', authenticate, getMe);

module.exports = router;