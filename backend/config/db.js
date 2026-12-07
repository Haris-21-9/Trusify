const dns = require('node:dns').promises;
const mongoose = require('mongoose');

const resolveSrvToStandardUri = async (srvUri) => {
  const parsed = new URL(srvUri);
  const srvHost = `_mongodb._tcp.${parsed.hostname}`;
  let srvRecords;
  try {
    srvRecords = await dns.resolveSrv(srvHost);
  } catch {
    const publicResolver = new dns.Resolver();
    publicResolver.setServers(['8.8.8.8', '1.1.1.1']);
    srvRecords = await publicResolver.resolveSrv(srvHost);
  }
  if (!srvRecords || srvRecords.length === 0) {
    throw new Error(`No SRV records found for ${parsed.hostname}`);
  }
  const hosts = srvRecords.map((rec) => `${rec.name}:${rec.port}`).join(',');
  const auth = parsed.username
    ? `${parsed.username}:${parsed.password}@`
    : '';
  const params = new URLSearchParams(parsed.search);
  if (!params.has('tls') && !params.has('ssl')) params.set('tls', 'true');
  if (!params.has('authSource')) params.set('authSource', 'admin');
  const query = params.toString();
  const dbPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/';
  return `mongodb://${auth}${hosts}${dbPath}${query ? `?${query}` : ''}`;
};

const cleanupLegacyIndexes = async (conn) => {
  try {
    const productsCol = conn.connection.db.collection('products');
    const indexes = await productsCol.indexes();
    const staleIdIdx = indexes.find((i) => i.name === 'id_1' && i.unique && !i.sparse);
    if (staleIdIdx) {
      await productsCol.dropIndex('id_1');
      console.log('[MongoDB] Dropped legacy non-sparse products.id_1 index.');
    }
  } catch {
    // Ignore if collection or index does not exist
  }
  try {
    const vsCol = conn.connection.db.collection('visitorsessions');
    const vsIndexes = await vsCol.indexes();
    const staleVisitorIdIdx = vsIndexes.find((i) => i.name === 'visitorId_1' && i.unique && !i.sparse);
    if (staleVisitorIdIdx) {
      await vsCol.dropIndex('visitorId_1');
      console.log('[MongoDB] Dropped legacy non-sparse visitorsessions.visitorId_1 index.');
    }
  } catch {
    // Ignore if collection or index does not exist
  }
};

/**
 * Establishes and monitors the Mongoose connection to MongoDB.
 * Reads MONGODB_URI from the shared root .env file.
 */
const connectDB = async ({ exitOnFailure = true } = {}) => {
  const primaryUri = process.env.MONGODB_URI;
  const localUri = process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/trusify';
  let atlasFailure = '';

  mongoose.set('strictQuery', true);

  if (primaryUri) {
    try {
      const conn = await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 8000,
      });
      console.log(`[MongoDB] Connected: ${conn.connection.host} (db: ${conn.connection.name})`);
      await cleanupLegacyIndexes(conn);
      return conn;
    } catch (primaryError) {
      atlasFailure = primaryError.message;
      console.warn(`[MongoDB] Primary URI unavailable (${primaryError.message}). Trying fallback...`);
      if (primaryUri.startsWith('mongodb+srv://')) {
        try {
          const directUri = await resolveSrvToStandardUri(primaryUri);
          const conn = await mongoose.connect(directUri, {
            serverSelectionTimeoutMS: 8000,
          });
          console.log(`[MongoDB] Connected via SRV seed list: ${conn.connection.host} (db: ${conn.connection.name})`);
          await cleanupLegacyIndexes(conn);
          return conn;
        } catch (srvFallbackError) {
          atlasFailure = srvFallbackError.message;
          console.warn(`[MongoDB] SRV seed-list fallback failed (${srvFallbackError.message}). Trying local fallback...`);
        }
      }
    }
  }

  if (process.env.VERCEL) {
    const detailedMessage = atlasFailure || 'MONGODB_URI environment variable is not configured in Vercel.';
    console.error(`[MongoDB] Serverless Connection Error: ${detailedMessage}`);
    if (exitOnFailure) {
      process.exit(1);
    }
    throw new Error(detailedMessage);
  }

  try {
    const conn = await mongoose.connect(localUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected (Local): ${conn.connection.host} (db: ${conn.connection.name})`);
    return conn;
  } catch (localError) {
    await mongoose.disconnect().catch(() => {});
    const detailedMessage = atlasFailure ? `${atlasFailure} (local fallback: ${localError.message})` : localError.message;
    console.error(`[MongoDB] Connection Error: ${detailedMessage}`);
    if (exitOnFailure) {
      process.exit(1);
    }
    throw new Error(detailedMessage);
  }
};

module.exports = connectDB;
