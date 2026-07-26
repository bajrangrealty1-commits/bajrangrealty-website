// ============================================
// models/Enquiry.js — Enquiry data access (PostgreSQL / Supabase)
//
// getAll/getById LEFT JOIN properties to reproduce the old
// `.populate('propertyId', 'title location.address[, price]')` behavior —
// propertyId becomes the populated { id, title, location, [price] } object
// when a matching property exists, or null otherwise.
// ============================================

const { pool } = require('../config/db');

const BASE_SELECT = `
  e.id, e.name, e.email, e.phone, e.message,
  e.property_id, e.property_title,
  e.status, e.admin_notes, e.created_at, e.updated_at
`;

const mapRow = (row, { withPrice } = {}) => {
  const result = {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    propertyTitle: row.property_title,
    status: row.status,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (row.property_id) {
    result.propertyId = {
      id: row.property_id,
      title: row.p_title,
      location: { address: row.p_address },
    };
    if (withPrice) {
      result.propertyId.price = {
        amount: row.p_price_amount === null || row.p_price_amount === undefined
          ? undefined
          : Number(row.p_price_amount),
      };
    }
  } else {
    result.propertyId = null;
  }

  return result;
};

const create = async ({ name, email, phone, message, propertyId, propertyTitle }) => {
  const { rows } = await pool.query(
    `insert into enquiries (name, email, phone, message, property_id, property_title)
     values ($1, $2, $3, $4, $5, $6)
     returning id, name, email, created_at AS "createdAt"`,
    [name, email, phone, message, propertyId || null, propertyTitle || null]
  );
  return rows[0];
};

const getAll = async ({ page = 1, limit = 20, status, email }) => {
  const conditions = [];
  const params = [];
  let i = 1;

  if (status) {
    conditions.push(`e.status = $${i++}`);
    params.push(status);
  }
  if (email) {
    conditions.push(`e.email ilike $${i++}`);
    params.push(`%${email}%`);
  }
  const whereClause = conditions.length ? `where ${conditions.join(' and ')}` : '';

  const { rows: countRows } = await pool.query(
    `select count(*)::int as total from enquiries e ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];
  const { rows } = await pool.query(
    `select ${BASE_SELECT}, p.title as p_title, p.address as p_address
     from enquiries e
     left join properties p on p.id = e.property_id
     ${whereClause}
     order by e.created_at desc
     limit $${i++} offset $${i++}`,
    dataParams
  );

  return { total, enquiries: rows.map((r) => mapRow(r, { withPrice: false })) };
};

const getById = async (id) => {
  const { rows } = await pool.query(
    `select ${BASE_SELECT}, p.title as p_title, p.address as p_address, p.price_amount as p_price_amount
     from enquiries e
     left join properties p on p.id = e.property_id
     where e.id = $1`,
    [id]
  );
  return rows[0] ? mapRow(rows[0], { withPrice: true }) : null;
};

const updateById = async (id, { status, adminNotes }) => {
  const { rows } = await pool.query(
    `update enquiries
     set status = coalesce($1, status), admin_notes = coalesce($2, admin_notes)
     where id = $3
     returning id`,
    [status ?? null, adminNotes ?? null, id]
  );
  if (!rows[0]) return null;
  return getById(id);
};

const deleteById = async (id) => {
  const { rows } = await pool.query(`delete from enquiries where id = $1 returning id`, [id]);
  return rows[0] || null;
};

module.exports = { create, getAll, getById, updateById, deleteById };
