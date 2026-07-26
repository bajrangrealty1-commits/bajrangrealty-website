// ============================================
// utils/uploadPath.js — Resolve the property image upload directory
//
// Vercel's deployment bundle is read-only outside of /tmp, so writes to the
// configured UPLOAD_PATH (project directory) would throw EROFS in
// production. On Vercel we fall back to /tmp, which IS writable but is
// wiped between invocations/cold starts — see README for the follow-up
// migration to persistent storage (Supabase Storage / Cloudinary).
// ============================================

const path = require('path');
const os = require('os');

const getUploadDir = () => {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'uploads', 'properties');
  }
  return process.env.UPLOAD_PATH || './uploads/properties';
};

module.exports = { getUploadDir };
