const dns = require('dns');
const mongoose = require('mongoose');

const globalCache =
  global.__blogifyMongoose || (global.__blogifyMongoose = { conn: null, promise: null });

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Caches the active connection and in-flight promise across serverless invocations.
 */
async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error(
      'MONGO_URI is not configured. Add your MongoDB Atlas connection string to the .env file.'
    );
  }

  if (mongoose.connection.readyState === 1) {
    if (!globalCache.conn) {
      globalCache.conn = mongoose;
    }
    return globalCache.conn;
  }

  if (mongoose.connection.readyState === 0 && (globalCache.conn || globalCache.promise)) {
    globalCache.conn = null;
    globalCache.promise = null;
  }

  if (!globalCache.promise) {
    if (typeof process.env.DNS_SERVERS === 'string' && process.env.DNS_SERVERS.trim()) {
      const dnsServers = process.env.DNS_SERVERS
        .split(',')
        .map((server) => server.trim())
        .filter(Boolean);

      if (dnsServers.length > 0) {
        dns.setServers(dnsServers);
      }
    }

    globalCache.promise = mongoose
      .connect(mongoUri.trim(), {
        serverSelectionTimeoutMS: 10000
      })
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

module.exports = connectDB;
