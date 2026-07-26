// ============================================
// config/supabase.js — Supabase client (Storage only)
//
// All relational data goes through the PostgreSQL pool in config/db.js.
// This client exists solely so utils/storage.js can talk to Supabase
// Storage using the service role key (server-side only — never expose this
// key to the browser).
// ============================================

const { createClient } = require('@supabase/supabase-js');

let supabase = null;

const getSupabase = () => {
  if (!supabase) {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to use Supabase Storage.'
      );
    }
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }
  return supabase;
};

module.exports = { getSupabase };
