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

  if (typeof process.env.DNS_SERVERS === 'string' && process.env.DNS_SERVERS.trim()) {
    const dnsServers = process.env.DNS_SERVERS
      .split(',')
      .map((server) => server.trim())
      .filter(Boolean);

    if (dnsServers.length > 0) {
      dns.setServers(dnsServers);
    }
  }

  const conn = await mongoose.connect(mongoUri.trim());
  console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
