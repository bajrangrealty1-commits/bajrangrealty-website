// ============================================
// api/index.js — Vercel serverless entry point
// Wraps the existing Express app so every request
// (API routes, static frontend, uploads) is handled
// by the same server.js used for local development.
// ============================================

module.exports = require('../server');
