const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const Joi = require('joi');

/**
 * Validates Registration Data
 */
const validateRegistration = (req, res, next) => {
  const schema = Joi.object({
    // ADDED .label() HERE
    full_name: Joi.string().min(2).max(50).required().label('Full Name'), 
    email: Joi.string().email().optional().label('Email Address'),
    password: Joi.string()
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&\\.])[A-Za-z\\d@$!%*?&\\.]{8,}$'))
      .required()
      .messages({
        'string.pattern.base': 'Password must be 8+ chars with Uppercase, Lowercase, Number, and Special Char (dots allowed).',
      })
      .label('Password'),
    phone_number: Joi.string().pattern(/^[0-9+]{10,15}$/).optional().label('Phone Number'),
    role: Joi.string().valid('farmer', 'vendor', 'buyer').required().label('Role'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    // This now uses the label "Full Name" instead of "full_name"
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Validates Login Data
 */
const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().optional().label('Email Address'),
    phone_number: Joi.string().pattern(/^[0-9+]{10,15}$/).optional().label('Phone Number'),
    password: Joi.string().required().label('Password'),
  }).or('email', 'phone_number');

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Validates Admin Login Data
 */
const validateAdminLogin = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().required().label('Email Address'),
    password: Joi.string().required().label('Password'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Validates Google SSO Auth Data
 */
const validateGoogleAuth = (req, res, next) => {
  const schema = Joi.object({
    id_token: Joi.string().required().label('Google ID Token'),
    role: Joi.string().valid('farmer', 'vendor', 'buyer').optional().label('Role'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Validates Forgot Password Data
 */
const validateForgotPassword = (req, res, next) => {
  const schema = Joi.object({
    email: Joi.string().email().optional().label('Email Address'),
    phone_number: Joi.string().pattern(/^[0-9+]{10,15}$/).optional().label('Phone Number'),
  }).or('email', 'phone_number');

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Validates Reset Password Data
 */
const validateResetPassword = (req, res, next) => {
  const schema = Joi.object({
    user_id: Joi.string().uuid().required().label('User ID'),
    otp: Joi.string().length(6).required().label('Reset Code'),
    new_password: Joi.string()
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&\\.])[A-Za-z\\d@$!%*?&\\.]{8,}$'))
      .required()
      .messages({
        'string.pattern.base': 'Password must be 8+ chars with Uppercase, Lowercase, Number, and Special Char.',
      })
      .label('New Password'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }
  req.validatedBody = value;
  next();
};

/**
 * Verify JWT access token
 */
const authenticate = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else if (req.cookies && req.cookies.access_token) {
      token = req.cookies.access_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const result = await query(
      `SELECT id, full_name, email, role, account_status FROM users WHERE id = $1`,
      [decoded.sub]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, message: 'User session invalid' });
    }

    const user = result.rows[0];
    if (user.account_status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Account restricted.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
  }
};

/**
 * Role-based access control
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  next();
};

/**
 * Validates Role Selection
 */
const validateRoleSelection = (req, res, next) => {
  const { role } = req.body;
  const allowedPublicRoles = ['farmer', 'vendor', 'buyer'];
  if (role && !allowedPublicRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role selection.' });
  }
  next();
};

// EXPORT ALL FUNCTIONS
module.exports = {
  authenticate,
  authorize,
  validateRoleSelection,
  validateRegistration,
  validateLogin,
  validateAdminLogin,
  validateGoogleAuth,
  validateForgotPassword,
  validateResetPassword,
};