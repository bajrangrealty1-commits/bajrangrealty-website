// ============================================
// routes/propertyRoutes.js
// ============================================

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

const {
  getAllProperties,
  getFeaturedProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  togglePropertyStatus,
} = require('../controllers/propertyController');

const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');

// ── Validation rules for creating/updating a property ──
const propertyValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('Property title is required.')
    .isLength({ min: 5, max: 200 }).withMessage('Title must be 5–200 characters.'),

  body('description')
    .trim()
    .notEmpty().withMessage('Description is required.')
    .isLength({ min: 20, max: 2000 }).withMessage('Description must be 20–2000 characters.'),

  body('category')
    .notEmpty().withMessage('Category is required.')
    .isIn(['apartment', 'villa', 'plot', 'commercial', 'house', 'penthouse', 'studio', 'farmhouse'])
    .withMessage('Invalid category.'),
];

// ── Public Routes ──
router.get('/', getAllProperties);
router.get('/featured', getFeaturedProperties);
router.get('/:id', getProperty);

// ── Private Routes (Admin only) ──
// upload.array('images', 10) — accept up to 10 images with field name 'images'
router.post(
  '/',
  protect,
  upload.array('images', 10),
  propertyValidation,
  validate,
  createProperty
);

router.put(
  '/:id',
  protect,
  upload.array('images', 10),
  updateProperty
);

router.delete('/:id', protect, deleteProperty);

router.patch('/:id/toggle', protect, togglePropertyStatus);

module.exports = router;
