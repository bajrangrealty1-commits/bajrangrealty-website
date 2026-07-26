// ============================================
// middleware/errorHandler.js — Global Error Handler
// ============================================

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // ── PostgreSQL Unique Violation (e.g. duplicate admin email) ──
  if (err.code === '23505') {
    const match = /Key \(([^)]+)\)=/.exec(err.detail || '');
    const field = match ? match[1] : 'Field';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists.`;
    statusCode = 400;
  }

  // ── PostgreSQL Check / Not-Null Violation (validation-equivalent) ──
  if (err.code === '23514' || err.code === '23502') {
    message = 'Validation failed. Please check your input.';
    statusCode = 400;
  }

  // ── PostgreSQL Foreign Key Violation ──
  if (err.code === '23503') {
    message = 'Related resource not found.';
    statusCode = 400;
  }

  // ── PostgreSQL Invalid Input (e.g. malformed id) ──
  if (err.code === '22P02') {
    message = 'Invalid ID: Resource not found.';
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

  // ── Always log server-side (message only — safe for production logs) ──
  // The full error, including stack trace, is only ever logged in
  // development and is never sent in the HTTP response outside of it.
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Error:', err);
  } else {
    console.error(`❌ Error [${statusCode}]: ${err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only show stack trace in development
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
