// ============================================
// middleware/validate.js — Request Validation
// ============================================

const { validationResult } = require('express-validator');

// ── Run validation and return errors if any ──
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please check your input.',
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }

  next();
};

module.exports = validate;
