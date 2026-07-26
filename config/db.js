// ============================================
// config/db.js — MongoDB Connection
// ============================================

const mongoose = require('mongoose');

const connectDB = async () => {
  // Reuse the existing connection across warm serverless invocations
  // instead of reconnecting on every request.
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // These options are no longer needed in Mongoose 7+ but kept for clarity
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    // On a traditional long-running server, a failed DB connection is fatal
    // and we exit immediately. On Vercel, process.exit() would tear down the
    // whole serverless function for no reason — let the error surface to the
    // request instead so only that invocation fails.
    if (!process.env.VERCEL) {
      process.exit(1);
    }
    throw error;
  }
};

module.exports = connectDB;
