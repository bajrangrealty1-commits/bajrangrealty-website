// ============================================
// routes/enquiryRoutes.js
// ============================================

const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { body } = require('express-validator');

const {
  submitEnquiry,
  getAllEnquiries,
  getEnquiry,
  updateEnquiry,
  deleteEnquiry,
} = require('../controllers/enquiryController');

const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

// ── Spam protection on the public contact form ──
const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many enquiries submitted. Please try again later.' },
});

// ── Validation rules for submitting enquiry ──
const enquiryValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please enter a valid email address.')
    .normalizeEmail(),

  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required.')
    .matches(/^[+]?[\d\s\-()]{7,15}$/).withMessage('Please enter a valid phone number.'),

  body('message')
    .trim()
    .notEmpty().withMessage('Message is required.')
    .isLength({ min: 10, max: 1000 }).withMessage('Message must be 10–1000 characters.'),
];

// ── Public Routes ──
router.post('/', enquiryLimiter, enquiryValidation, validate, submitEnquiry);

// ── Private Routes (Admin only) ──
router.get('/', protect, getAllEnquiries);
router.get('/:id', protect, getEnquiry);
router.patch('/:id', protect, updateEnquiry);
router.delete('/:id', protect, deleteEnquiry);

module.exports = router;
