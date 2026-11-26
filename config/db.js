const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error(
      'MONGO_URI is not configured. Add your MongoDB Atlas connection string to the .env file.'
    );
  }

  // Use Google Public DNS so SRV lookups (_mongodb._tcp) succeed reliably
  dns.setServers(['8.8.8.8', '8.8.4.4']);

  const conn = await mongoose.connect(mongoUri.trim());
  console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
