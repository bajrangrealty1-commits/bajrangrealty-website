// ============================================
// server.js — Main Entry Point
// Bajrang Realty Backend API
// ============================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const { connectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// ── Route Imports ──
const enquiryRoutes = require('./routes/enquiryRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const adminRoutes = require('./routes/adminRoutes');

// ── Connect to Supabase PostgreSQL ──
connectDB().catch((err) => console.error('❌ connectDB() rejected:', err.message));

// ── Initialize Express App ──
const app = express();

// Trust Vercel's (and other reverse proxies') X-Forwarded-* headers so
// req.protocol reports "https" correctly instead of always "http".
app.set('trust proxy', 1);

// ── Global Middlewares ──

// Security headers. CSP and COEP are disabled: the site loads Google Fonts
// from a different origin and uses inline style attributes, and Helmet's
// default policies for those two would block/alter that — everything else
// (HSTS, X-Frame-Options, X-Content-Type-Options, etc.) stays on.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// Rate limit the whole API — generous enough for normal use, enough to
// blunt basic abuse/DoS attempts. Note: on Vercel this counter lives in a
// single function instance's memory, so it's a per-instance limit, not a
// globally coordinated one (would need a shared store like Redis for that).
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// CORS — Allow requests from your frontend
app.use(
  cors({
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
// Parse JSON bodies
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Serve Frontend Statically ──
// The public/ folder (previously deployed separately via Firebase Hosting)
// is now served from this same app so the whole site lives on one origin.
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ──
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/admin', adminRoutes);

// ── Health Check Route ──
// Previously served at "/" — moved to "/api/health" now that "/" serves
// the actual site's index.html (see static middleware above).
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🏠 Bajrang Realty API is running!',
    version: '1.0.0',
    endpoints: {
      enquiries: '/api/enquiries',
      properties: '/api/properties',
      admin: '/api/admin',
    },
  });
});

// ── 404 Handler — Unknown Routes ──
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// ── Global Error Handler (must be last middleware) ──
app.use(errorHandler);

// ── Start Server ──
// Only bind to a port when this file is run directly (`node server.js` /
// `npm start` / `npm run dev`). On Vercel this file is `require()`-d by
// api/index.js instead, and the platform handles the request lifecycle —
// calling app.listen() there would be a no-op at best and a crash risk
// (port already bound) at worst.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;

  const server = app.listen(PORT, () => {
    console.log('');
    console.log('🏠 ================================');
    console.log('   BAJRANG REALTY API SERVER');
    console.log('🏠 ================================');
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📡 API Base URL: http://localhost:${PORT}`);
    console.log('🏠 ================================');
    console.log('');
  });

  // ── Handle Unhandled Promise Rejections ──
  process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err.message);
    server.close(() => process.exit(1));
  });

  // ── Handle Uncaught Exceptions ──
  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err.message);
    process.exit(1);
  });
}

module.exports = app;
