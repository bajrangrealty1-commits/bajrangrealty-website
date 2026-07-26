// ============================================
// config/db.js — PostgreSQL (Supabase) connection pool
// ============================================

const { Pool } = require('pg');

// DATABASE_URL is Supabase's pooled (PgBouncer) connection string — meant
// for the app's normal runtime traffic, including many short-lived
// connections from serverless invocations. DIRECT_URL (used by
// utils/seedAdmin.js, utils/seedProperties.js and the SQL migration) is the
// non-pooled connection, better suited to one-off scripts and DDL.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // Supabase requires SSL
  max: process.env.VERCEL ? 1 : 10,
});

pool.on('error', (err) => {
  console.error('❌ Unexpected PostgreSQL pool error:', err.message);
});

const connectDB = async () => {
  try {
    const client = await pool.connect();
    try {
      const { rows } = await client.query('select now()');
      console.log(`✅ Supabase PostgreSQL connected: ${rows[0].now}`);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error(`❌ PostgreSQL connection error: ${error.message}`);
    // On a traditional long-running server, a failed DB connection is fatal
    // and we exit immediately. On Vercel, process.exit() would tear down the
    // whole serverless function for no reason, and — unlike Mongoose's lazy
    // connect — pg fails fast, so rethrowing here would become an unhandled
    // rejection at the top-level `connectDB()` call and crash the process
    // anyway. Instead we just log and return: individual pool.query() calls
    // will fail on their own and are already caught by each controller's
    // try/catch, producing a normal error response instead of a crash.
    if (!process.env.VERCEL) {
      process.exit(1);
    }
  }
};

module.exports = { pool, connectDB };
