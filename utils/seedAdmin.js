// ============================================
// utils/seedAdmin.js — Create the first admin user
// Run: node utils/seedAdmin.js
// ============================================

require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');
const connectDB = require('../config/db');

const seedAdmin = async () => {
  try {
    await connectDB();

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: process.env.ADMIN_EMAIL });

    if (existingAdmin) {
      console.log('⚠️  Admin already exists with email:', process.env.ADMIN_EMAIL);
      console.log('   If you want to reset, delete the admin from MongoDB first.');
      process.exit(0);
    }

    // Create admin
    const admin = await Admin.create({
      name: 'Bajrang Realty Admin',
      email: process.env.ADMIN_EMAIL || 'admin@bajrangrealty.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@12345',
      role: 'superadmin',
    });

    console.log('✅ Admin user created successfully!');
    console.log('   Email   :', admin.email);
    console.log('   Password:', process.env.ADMIN_PASSWORD || 'Admin@12345');
    console.log('   Role    :', admin.role);
    console.log('\n🔐 Please change the password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
