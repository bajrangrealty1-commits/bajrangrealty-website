// ============================================
// utils/seedProperties.js — Seed a sample property
// Run: node utils/seedProperties.js
// ============================================

require('dotenv').config();
const { connectDB, pool } = require('../config/db');
const Property = require('../models/Property');

const seedProperties = async () => {
  try {
    await connectDB();

    const { rows } = await pool.query('select count(*)::int as total from properties');
    if (rows[0].total > 0) {
      console.log(`⚠️  Properties table already has ${rows[0].total} row(s) — skipping seed.`);
      await pool.end();
      process.exit(0);
    }

    await Property.createProperty(
      {
        title: 'Jacob & Co. Residences Sec-97 Noida',
        description:
          'Ultra luxury branded residency project in prime Noida location with world class amenities.',

        category: 'apartment',
        listingType: 'buy',

        price: {
          amount: 250,
          currency: '₹',
          unit: 'Lakh',
          label: 'onwards',
        },

        location: {
          address: 'Sector 97',
          city: 'Noida',
          state: 'Uttar Pradesh',
        },

        features: {
          bedrooms: 4,
          bathrooms: 5,
          area: 5000,
          areaUnit: 'sq ft',
        },

        status: 'ready-to-move',
        isFeatured: true,
      },
      [
        {
          filename: 'house1.jpg',
          url: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994',
          isPrimary: true,
        },
      ]
    );

    console.log('✅ Properties Seeded Successfully!');
    await pool.end();
    process.exit();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

seedProperties();
