// ============================================
// routes/adminRoutes.js
// ============================================

const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const { login, getMe, changePassword, logout } = require('../controllers/adminController');
const { protect } = require('../middleware/auth');

// ── Brute-force protection on login ──
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
});

// ── Public ──
router.post('/login', loginLimiter, login);

// ── Protected ──
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);
router.post('/logout', protect, logout);

module.exports = router;
