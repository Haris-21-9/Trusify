const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the MONGODB_URI environment variable.
 * @returns {Promise<boolean>} True if connection succeeded, false otherwise.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI is not defined in backend/.env');
    return false;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host} (db: ${conn.connection.name})`);
    return true;
  } catch (err) {
    console.error(`❌ MongoDB connection error: ${err.message}`);
    return false;
  }
};

module.exports = connectDB;
