// ============================================
// models/Property.js — Property data access (PostgreSQL / Supabase)
//
// Reconstructs the same nested JSON shape the old Mongoose schema produced
// (location/price/features/images sub-objects) from the flattened SQL
// columns, so controllers and API responses don't need to change shape.
// ============================================

const { pool } = require('../config/db');

const BASE_COLUMNS = `
  id, title, description,
  address, city, state, pincode,
  price_amount, price_currency, price_unit, price_label,
  bedrooms, bathrooms, area, area_unit, parking, furnished, floor, total_floors,
  category, listing_type, status, amenities,
  is_featured, is_active, created_by, view_count,
  created_at, updated_at
`;

const mapRow = (row, images = []) => {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    location: {
      address: row.address,
      city: row.city,
      state: row.state,
      pincode: row.pincode,
    },
    price: {
      amount: Number(row.price_amount),
      currency: row.price_currency,
      unit: row.price_unit,
      label: row.price_label,
    },
    images: images.map((img) => ({
      filename: img.filename,
      url: img.url,
      isPrimary: img.is_primary,
    })),
    features: {
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      area: row.area === null || row.area === undefined ? null : Number(row.area),
      areaUnit: row.area_unit,
      parking: row.parking,
      furnished: row.furnished,
      floor: row.floor,
      totalFloors: row.total_floors,
    },
    category: row.category,
    listingType: row.listing_type,
    status: row.status,
    amenities: row.amenities || [],
    isFeatured: row.is_featured,
    isActive: row.is_active,
    createdBy: row.created_by,
    viewCount: row.view_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const getImagesForPropertyIds = async (ids) => {
  if (!ids.length) return {};
  const { rows } = await pool.query(
    `select property_id, filename, url, is_primary
     from property_images
     where property_id = any($1::uuid[])
     order by is_primary desc, created_at asc`,
    [ids]
  );
  const map = {};
  for (const r of rows) {
    if (!map[r.property_id]) map[r.property_id] = [];
    map[r.property_id].push(r);
  }
  return map;
};

// ── Public listing with filters, sort & pagination ──
const getAllProperties = async ({
  page = 1,
  limit = 12,
  category,
  listingType,
  status,
  isFeatured,
  city,
  minPrice,
  maxPrice,
  search,
  sort,
}) => {
  const conditions = ['is_active = true'];
  const params = [];
  let i = 1;

  if (category) {
    conditions.push(`category = $${i++}`);
    params.push(category);
  }
  if (listingType) {
    conditions.push(`listing_type = $${i++}`);
    params.push(listingType);
  }
  if (status) {
    conditions.push(`status = $${i++}`);
    params.push(status);
  }
  if (isFeatured !== undefined) {
    conditions.push(`is_featured = $${i++}`);
    params.push(isFeatured);
  }
  if (city) {
    conditions.push(`city ilike $${i++}`);
    params.push(`%${city}%`);
  }
  if (minPrice) {
    conditions.push(`price_amount >= $${i++}`);
    params.push(Number(minPrice));
  }
  if (maxPrice) {
    conditions.push(`price_amount <= $${i++}`);
    params.push(Number(maxPrice));
  }
  if (search) {
    conditions.push(`search_vector @@ plainto_tsquery('english', $${i++})`);
    params.push(search);
  }

  const whereClause = `where ${conditions.join(' and ')}`;

  let orderBy = 'created_at desc';
  if (sort === 'price_asc') orderBy = 'price_amount asc';
  if (sort === 'price_desc') orderBy = 'price_amount desc';
  if (sort === 'popular') orderBy = 'view_count desc';

  const { rows: countRows } = await pool.query(
    `select count(*)::int as total from properties ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];
  const { rows } = await pool.query(
    `select ${BASE_COLUMNS} from properties ${whereClause}
     order by ${orderBy}
     limit $${i++} offset $${i++}`,
    dataParams
  );

  const imagesMap = await getImagesForPropertyIds(rows.map((r) => r.id));
  const properties = rows.map((r) => mapRow(r, imagesMap[r.id] || []));

  return { total, properties };
};

const getFeaturedProperties = async () => {
  const { rows } = await pool.query(
    `select ${BASE_COLUMNS} from properties
     where is_active = true and is_featured = true
     order by created_at desc
     limit 6`
  );
  const imagesMap = await getImagesForPropertyIds(rows.map((r) => r.id));
  return rows.map((r) => mapRow(r, imagesMap[r.id] || []));
};

const getPropertyById = async (id) => {
  const { rows } = await pool.query(`select ${BASE_COLUMNS} from properties where id = $1`, [id]);
  if (!rows[0]) return null;
  const imagesMap = await getImagesForPropertyIds([id]);
  return mapRow(rows[0], imagesMap[id] || []);
};

// Fire-and-forget, matching the old `.exec()` (no await in the controller).
const incrementViewCount = (id) => {
  pool
    .query(`update properties set view_count = view_count + 1 where id = $1`, [id])
    .catch((err) => console.error('Failed to increment view count:', err.message));
};

const createProperty = async (data, images = []) => {
  const location = data.location || {};
  const price = data.price || {};
  const features = data.features || {};

  const client = await pool.connect();
  try {
    await client.query('begin');

    const { rows } = await client.query(
      `insert into properties (
        title, description, address, city, state, pincode,
        price_amount, price_currency, price_unit, price_label,
        bedrooms, bathrooms, area, area_unit, parking, furnished, floor, total_floors,
        category, listing_type, status, amenities, is_featured, created_by
      ) values (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17, $18,
        $19, $20, $21, $22, $23, $24
      )
      returning ${BASE_COLUMNS}`,
      [
        data.title,
        data.description,
        location.address,
        location.city ?? 'Noida',
        location.state ?? 'Uttar Pradesh',
        location.pincode ?? null,
        price.amount,
        price.currency ?? '₹',
        price.unit ?? 'Lakh',
        price.label ?? '',
        features.bedrooms ?? 0,
        features.bathrooms ?? 0,
        features.area ?? null,
        features.areaUnit ?? 'sq ft',
        features.parking ?? false,
        features.furnished ?? 'N/A',
        features.floor ?? null,
        features.totalFloors ?? null,
        data.category,
        data.listingType ?? 'buy',
        data.status ?? 'ready-to-move',
        data.amenities ?? [],
        data.isFeatured ?? false,
        data.createdBy ?? null,
      ]
    );

    const property = rows[0];

    for (const img of images) {
      await client.query(
        `insert into property_images (property_id, filename, url, is_primary)
         values ($1, $2, $3, $4)`,
        [property.id, img.filename, img.url, !!img.isPrimary]
      );
    }

    await client.query('commit');

    const imagesMap = await getImagesForPropertyIds([property.id]);
    return mapRow(property, imagesMap[property.id] || []);
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
};

const updateProperty = async (id, patch = {}, { removeFilenames = [], newImages = [] } = {}) => {
  const client = await pool.connect();
  try {
    await client.query('begin');

    const setClauses = [];
    const params = [];
    let i = 1;
    const setField = (column, value) => {
      setClauses.push(`${column} = $${i++}`);
      params.push(value);
    };

    if (patch.title !== undefined) setField('title', patch.title);
    if (patch.description !== undefined) setField('description', patch.description);
    if (patch.category !== undefined) setField('category', patch.category);
    if (patch.listingType !== undefined) setField('listing_type', patch.listingType);
    if (patch.status !== undefined) setField('status', patch.status);
    if (patch.amenities !== undefined) setField('amenities', patch.amenities);
    if (patch.isFeatured !== undefined) setField('is_featured', patch.isFeatured);

    if (patch.location) {
      if (patch.location.address !== undefined) setField('address', patch.location.address);
      if (patch.location.city !== undefined) setField('city', patch.location.city);
      if (patch.location.state !== undefined) setField('state', patch.location.state);
      if (patch.location.pincode !== undefined) setField('pincode', patch.location.pincode);
    }
    if (patch.price) {
      if (patch.price.amount !== undefined) setField('price_amount', patch.price.amount);
      if (patch.price.currency !== undefined) setField('price_currency', patch.price.currency);
      if (patch.price.unit !== undefined) setField('price_unit', patch.price.unit);
      if (patch.price.label !== undefined) setField('price_label', patch.price.label);
    }
    if (patch.features) {
      if (patch.features.bedrooms !== undefined) setField('bedrooms', patch.features.bedrooms);
      if (patch.features.bathrooms !== undefined) setField('bathrooms', patch.features.bathrooms);
      if (patch.features.area !== undefined) setField('area', patch.features.area);
      if (patch.features.areaUnit !== undefined) setField('area_unit', patch.features.areaUnit);
      if (patch.features.parking !== undefined) setField('parking', patch.features.parking);
      if (patch.features.furnished !== undefined) setField('furnished', patch.features.furnished);
      if (patch.features.floor !== undefined) setField('floor', patch.features.floor);
      if (patch.features.totalFloors !== undefined) setField('total_floors', patch.features.totalFloors);
    }

    if (setClauses.length) {
      params.push(id);
      await client.query(`update properties set ${setClauses.join(', ')} where id = $${i}`, params);
    }

    if (removeFilenames.length) {
      await client.query(
        `delete from property_images where property_id = $1 and filename = any($2::text[])`,
        [id, removeFilenames]
      );
    }

    for (const img of newImages) {
      await client.query(
        `insert into property_images (property_id, filename, url, is_primary)
         values ($1, $2, $3, false)`,
        [id, img.filename, img.url]
      );
    }

    // Ensure exactly one primary image remains if any images exist.
    const { rows: remaining } = await client.query(
      `select id, is_primary from property_images where property_id = $1 order by created_at asc`,
      [id]
    );
    if (remaining.length && !remaining.some((r) => r.is_primary)) {
      await client.query(`update property_images set is_primary = true where id = $1`, [remaining[0].id]);
    }

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }

  return getPropertyById(id);
};

const deletePropertyById = async (id) => {
  const { rows } = await pool.query(`delete from properties where id = $1 returning id`, [id]);
  return rows[0] || null;
};

const toggleActive = async (id) => {
  const { rows } = await pool.query(
    `update properties set is_active = not is_active where id = $1
     returning is_active AS "isActive"`,
    [id]
  );
  return rows[0] || null;
};

module.exports = {
  getAllProperties,
  getFeaturedProperties,
  getPropertyById,
  incrementViewCount,
  createProperty,
  updateProperty,
  deletePropertyById,
  toggleActive,
};
