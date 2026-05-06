// backend/middleware/auth.js
const jwt      = require('jsonwebtoken');
const { query } = require('../config/database');
const Joi      = require('joi');
const { createClient } = require('@supabase/supabase-js');

// ── Supabase client (service role for server-side) ────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ═══════════════════════════════════════════════════════════════
// SUPABASE AUTH (for routes using Supabase tokens)
// ═══════════════════════════════════════════════════════════════

/**
 * Verify Supabase JWT from Authorization: Bearer <token>
 * Attaches req.user (Supabase user) and req.profile (from profiles table)
 */
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ error: 'Unauthorized' });

  req.user = user;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  req.profile = profile;
  next();
}

/**
 * Role guard — use after requireAuth
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.profile || !roles.includes(req.profile.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}` });
    }
    next();
  };
}

// ═══════════════════════════════════════════════════════════════
// JWT AUTH (for routes using your own backend JWT tokens)
// ═══════════════════════════════════════════════════════════════

/**
 * Verify JWT access token (your backend-issued tokens)
 * Attaches req.user from your users table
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
    const result  = await query(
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
 * Role-based access control (for your backend JWT routes)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  next();
};

// ═══════════════════════════════════════════════════════════════
// JOI VALIDATORS
// ═══════════════════════════════════════════════════════════════

const validateRegistration = (req, res, next) => {
  const schema = Joi.object({
    full_name:    Joi.string().min(2).max(50).required()
      .messages({
        'string.empty': 'Full name is required.',
        'string.min':   'Full name must be at least 2 characters.',
        'string.max':   'Full name must not exceed 50 characters.',
      })
      .label('Full Name'),

    email:        Joi.string().email().required()
      .messages({
        'string.empty': 'Email address is required.',
        'string.email': 'Please enter a valid email address.',
      })
      .label('Email Address'),

    password:     Joi.string()
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&\\.])[A-Za-z\\d@$!%*?&\\.]{8,}$'))
      .required()
      .messages({
        'string.empty':        'Password is required.',
        'string.pattern.base': 'Password must be 8+ chars with Uppercase, Lowercase, Number, and Special Char (dots allowed).',
      })
      .label('Password'),

    phone_number: Joi.string().pattern(/^[0-9]{11}$/).optional().allow('', null)
      .messages({
        'string.pattern.base': 'Phone number must be exactly 11 digits (e.g. 09123456789).',
      })
      .label('Phone Number'),

    barangay:     Joi.string().min(2).max(100).optional().allow('', null)
      .messages({
        'string.min': 'Barangay must be at least 2 characters.',
        'string.max': 'Barangay must not exceed 100 characters.',
      })
      .label('Barangay'),

    role:         Joi.string().valid('farmer', 'vendor', 'buyer').required()
      .messages({
        'any.only': 'Role must be farmer, vendor, or buyer.',
        'string.empty': 'Role is required.',
      })
      .label('Role'),
  });

  const { error, value } = schema.validate(req.body, { abortEarly: false });
  if (error) {
    const errors = {};
    error.details.forEach(d => {
      const key = d.path[0];
      errors[key] = d.message;
    });
    return res.status(400).json({ success: false, message: error.details[0].message, errors });
  }
  req.validatedBody = value;
  next();
};

const validateLogin = (req, res, next) => {
  const schema = Joi.object({
    email:        Joi.string().email().optional().label('Email Address'),
    phone_number: Joi.string().pattern(/^[0-9+]{10,15}$/).optional().label('Phone Number'),
    password:     Joi.string().required().label('Password'),
  }).or('email', 'phone_number');

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.validatedBody = value;
  next();
};

const validateAdminLogin = (req, res, next) => {
  const schema = Joi.object({
    email:    Joi.string().email().required().label('Email Address'),
    password: Joi.string().required().label('Password'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.validatedBody = value;
  next();
};

const validateGoogleAuth = (req, res, next) => {
  const schema = Joi.object({
    id_token: Joi.string().required().label('Google ID Token'),
    role:     Joi.string().valid('farmer', 'vendor', 'buyer').optional().label('Role'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.validatedBody = value;
  next();
};

const validateForgotPassword = (req, res, next) => {
  const schema = Joi.object({
    email:        Joi.string().email().optional().label('Email Address'),
    phone_number: Joi.string().pattern(/^[0-9+]{10,15}$/).optional().label('Phone Number'),
  }).or('email', 'phone_number');

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.validatedBody = value;
  next();
};

const validateResetPassword = (req, res, next) => {
  const schema = Joi.object({
    user_id:      Joi.string().uuid().required().label('User ID'),
    otp:          Joi.string().length(6).required().label('Reset Code'),
    new_password: Joi.string()
      .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&\\.])[A-Za-z\\d@$!%*?&\\.]{8,}$'))
      .required()
      .messages({ 'string.pattern.base': 'Password must be 8+ chars with Uppercase, Lowercase, Number, and Special Char.' })
      .label('New Password'),
  });

  const { error, value } = schema.validate(req.body);
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });
  req.validatedBody = value;
  next();
};

const validateRoleSelection = (req, res, next) => {
  const { role } = req.body;
  const allowedPublicRoles = ['farmer', 'vendor', 'buyer'];
  if (role && !allowedPublicRoles.includes(role)) {
    return res.status(400).json({ success: false, message: 'Invalid role selection.' });
  }
  next();
};

// ═══════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════
module.exports = {
  // Supabase auth
  requireAuth,
  requireRole,
  // Backend JWT auth
  authenticate,
  authorize,
  // Validators
  validateRoleSelection,
  validateRegistration,
  validateLogin,
  validateAdminLogin,
  validateGoogleAuth,
  validateForgotPassword,
  validateResetPassword,
};