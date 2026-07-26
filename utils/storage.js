// ============================================
// utils/storage.js — Property image storage via Supabase Storage
//
// Replaces the old local-disk multer storage (which didn't survive on
// Vercel's read-only filesystem). Images are uploaded as buffers straight
// to the "property-images" bucket and served back via its public URL.
// ============================================

const path = require('path');
const { getSupabase } = require('../config/supabase');

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'property-images';

const buildObjectPath = (filename) => `properties/${filename}`;

// ── Upload a single multer memory-storage file, return { filename, url } ──
const uploadPropertyImage = async (file) => {
  const supabase = getSupabase();

  const ext = path.extname(file.originalname).toLowerCase();
  const filename = `property-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
  const objectPath = buildObjectPath(filename);

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, file.buffer, { contentType: file.mimetype, upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);

  return { filename, url: data.publicUrl };
};

// ── Delete a previously uploaded image by filename ──
const deletePropertyImage = async (filename) => {
  const supabase = getSupabase();
  const { error } = await supabase.storage.from(BUCKET).remove([buildObjectPath(filename)]);
  if (error) throw error;
};

// ── Best-effort cleanup of multiple images (e.g. after a failed request or
// a replace/remove) — failures are swallowed since this is already a
// cleanup path and shouldn't mask the original error/response. ──
const cleanupPropertyImages = async (filenames = []) => {
  await Promise.all(filenames.map((f) => deletePropertyImage(f).catch(() => {})));
};

module.exports = { uploadPropertyImage, deletePropertyImage, cleanupPropertyImages };
