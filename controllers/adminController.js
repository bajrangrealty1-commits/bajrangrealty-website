// ============================================
// controllers/adminController.js
// ============================================

const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

// ── Helper: Generate JWT ──
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// ── Helper: Send token response ──
const sendTokenResponse = (res, statusCode, admin, message) => {
  const token = generateToken(admin.id);

  res.status(statusCode).json({
    success: true,
    message,
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  });
};

// ── @desc   Admin Login
// ── @route  POST /api/admin/login
// ── @access Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // Find admin (includes password hash for comparison)
    const admin = await Admin.findByEmail(email, { withPassword: true });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check password
    const isMatch = await Admin.comparePassword(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Update last login
    await Admin.updateLastLogin(admin.id);

    sendTokenResponse(res, 200, admin, 'Login successful.');
  } catch (error) {
    next(error);
  }
};

// ── @desc   Get current logged in admin profile
// ── @route  GET /api/admin/me
// ── @access Private (Admin)
const getMe = async (req, res, next) => {
  try {
    const admin = await Admin.findById(req.admin.id);

    res.status(200).json({
      success: true,
      data: admin,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Change admin password
// ── @route  PUT /api/admin/change-password
// ── @access Private (Admin)
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current and new password.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters.',
      });
    }

    const admin = await Admin.findById(req.admin.id, { withPassword: true });
    const isMatch = await Admin.comparePassword(currentPassword, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    await Admin.updatePassword(admin.id, newPassword);
    const updatedAdmin = await Admin.findById(admin.id);

    sendTokenResponse(res, 200, updatedAdmin, 'Password changed successfully.');
  } catch (error) {
    next(error);
  }
};

// ── @desc   Admin Logout (client-side token removal, server-side acknowledgement)
// ── @route  POST /api/admin/logout
// ── @access Private (Admin)
const logout = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully. Please remove the token from client.',
  });
};

module.exports = { login, getMe, changePassword, logout };
