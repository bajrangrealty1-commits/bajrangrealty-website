// ============================================
// routes/adminRoutes.js
// ============================================

const express = require('express');
const router = express.Router();

const { login, getMe, changePassword, logout } = require('../controllers/adminController');
const { protect } = require('../middleware/auth');

// ── Public ──
router.post('/login', login);

// ── Protected ──
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);
router.post('/logout', protect, logout);

module.exports = router;
