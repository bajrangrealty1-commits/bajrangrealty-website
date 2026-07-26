// ============================================
// middleware/errorHandler.js — Global Error Handler
// ============================================

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // ── Mongoose Duplicate Key Error (e.g. duplicate email) ──
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists.`;
    statusCode = 400;
  }

  // ── Mongoose Validation Error ──
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    message = errors.join('. ');
    statusCode = 400;
  }

  // ── Mongoose Cast Error (invalid ObjectId) ──
  if (err.name === 'CastError') {
    message = `Invalid ${err.path}: ${err.value}. Resource not found.`;
    statusCode = 404;
  }

  // ── JWT Errors ──
  if (err.name === 'JsonWebTokenError') {
    message = 'Invalid token. Please log in again.';
    statusCode = 401;
  }

  if (err.name === 'TokenExpiredError') {
    message = 'Your session has expired. Please log in again.';
    statusCode = 401;
  }

  // ── Multer Errors ──
  if (err.code === 'LIMIT_FILE_SIZE') {
    message = 'File size too large. Maximum allowed size is 5MB.';
    statusCode = 400;
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    message = 'Too many files. Maximum 10 images allowed per property.';
    statusCode = 400;
  }

  // ── Log in development ──
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only show stack trace in development
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
