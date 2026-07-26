// ============================================
// models/Admin.js — Admin data access (PostgreSQL / Supabase)
// ============================================

const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const PUBLIC_COLUMNS = `
  id, name, email, role,
  is_active AS "isActive",
  last_login AS "lastLogin",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

// ── Find an admin by email (used for login) ──
const findByEmail = async (email, { withPassword = false } = {}) => {
  const columns = withPassword ? `${PUBLIC_COLUMNS}, password` : PUBLIC_COLUMNS;
  const { rows } = await pool.query(`select ${columns} from admins where email = $1`, [email]);
  return rows[0] || null;
};

// ── Find an admin by id (used by auth middleware / getMe / changePassword) ──
const findById = async (id, { withPassword = false } = {}) => {
  const columns = withPassword ? `${PUBLIC_COLUMNS}, password` : PUBLIC_COLUMNS;
  const { rows } = await pool.query(`select ${columns} from admins where id = $1`, [id]);
  return rows[0] || null;
};

// ── Create a new admin (used by utils/seedAdmin.js) ──
const create = async ({ name, email, password, role = 'admin' }) => {
  const hashed = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `insert into admins (name, email, password, role)
     values ($1, $2, $3, $4)
     returning ${PUBLIC_COLUMNS}`,
    [name, email, hashed, role]
  );
  return rows[0];
};

const updateLastLogin = async (id) => {
  await pool.query(`update admins set last_login = now() where id = $1`, [id]);
};

const updatePassword = async (id, newPassword) => {
  const hashed = await bcrypt.hash(newPassword, 12);
  await pool.query(`update admins set password = $1 where id = $2`, [hashed, id]);
};

const comparePassword = async (candidatePassword, hashedPassword) => {
  return bcrypt.compare(candidatePassword, hashedPassword);
};

module.exports = {
  findByEmail,
  findById,
  create,
  updateLastLogin,
  updatePassword,
  comparePassword,
};
