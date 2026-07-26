// ============================================
// middleware/upload.js — Multer Image Upload
//
// Uses memoryStorage: files are held as in-memory buffers and handed to
// utils/storage.js, which uploads them to Supabase Storage. No local disk
// writes at all, so this works unchanged on Vercel's read-only filesystem.
// ============================================

const multer = require('multer');

// ── File Filter — Allow only images ──
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true); // Accept file
  } else {
    cb(
      new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'),
      false
    );
  }
};

// ── Multer Instance ──
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB default
    files: 10, // Max 10 images per property
  },
});

module.exports = upload;
