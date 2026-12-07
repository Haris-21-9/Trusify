const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

// Load shared root Trusify/.env
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const sellerRoutes = require('./routes/sellerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const sentimentRoutes = require('./routes/sentimentRoutes');
const loginConfigRoutes = require('./routes/loginConfigRoutes');
const brandRoutes = require('./routes/brandRoutes');
const tcsRoutes = require('./routes/tcsRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
];

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : defaultOrigins;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Postman, curl, server-to-server) or listed terminals
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

let dbConnectPromise = null;
let lastDbError = '';
let serverStarted = false;

const attemptDatabaseConnect = () => {
  if (mongoose.connection.readyState === 1 || dbConnectPromise) {
    return dbConnectPromise;
  }
  dbConnectPromise = connectDB({ exitOnFailure: false })
    .then((conn) => {
      lastDbError = '';
      return conn;
    })
    .catch((err) => {
      lastDbError = err?.message || 'Database connection failed';
      return null;
    })
    .finally(() => {
      dbConnectPromise = null;
    });
  return dbConnectPromise;
};

// Wait for initial/on-demand MongoDB connection so transient drops recover without 503 gaps
app.use('/api', async (req, res, next) => {
  if (
    req.path === '/health' ||
    req.path === '/brand/config' ||
    mongoose.connection.readyState === 1
  ) {
    return next();
  }
  // Only block routes when startServer() is active; unit tests connect mongoose directly.
  if (!serverStarted) {
    return next();
  }
  const pendingConnect = dbConnectPromise || attemptDatabaseConnect();
  if (pendingConnect) {
    await pendingConnect;
  }
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  return res.status(503).json({
    success: false,
    message: `Database unavailable: ${lastDbError || 'MongoDB not connected yet'}. Whitelist your IP in MongoDB Atlas Network Access or start local MongoDB.`,
  });
});

// Health check & root status endpoint
app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    service: 'Trusify Unified Multi-Vendor API',
    port: Number(PORT),
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    databaseError: lastDbError || undefined,
    allowedOrigins,
    timestamp: new Date().toISOString(),
  });
});

// Mount terminal & auth routes
app.use('/api/auth', authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/sentiment', sentimentRoutes);
app.use('/api/brand', brandRoutes);
app.use('/api/tcs', tcsRoutes);
app.use('/api', loginConfigRoutes);

// 404 fallback
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const startServer = () => {
  serverStarted = true;
  // Guard against transient network/sleep-wake/library rejections crashing port 5000
  if (!process.listenerCount('unhandledRejection')) {
    process.on('unhandledRejection', (reason) => {
      console.error('[Trusify Backend] Unhandled Rejection:', reason?.message || reason);
    });
  }
  if (!process.listenerCount('uncaughtException')) {
    process.on('uncaughtException', (err) => {
      console.error('[Trusify Backend] Uncaught Exception:', err?.message || err);
    });
  }

  // Bind port immediately so Vite proxy does not hit ECONNREFUSED during Atlas connect,
  // and duplicate watcher processes exit on EADDRINUSE before opening DB/Puppeteer sessions.
  let dbRetryTimer = null;
  const server = app.listen(PORT, () => {
    console.log(`[Trusify Backend] Running on http://localhost:${PORT}`);
    console.log(`[CORS] Allowed origins: ${allowedOrigins.join(', ')}`);

    attemptDatabaseConnect();
    dbRetryTimer = setInterval(() => {
      if (mongoose.connection.readyState === 0) {
        attemptDatabaseConnect();
      }
    }, 15000);
    dbRetryTimer.unref();
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Trusify Backend] Port ${PORT} is already in use by another active backend instance.`);
      process.exit(0);
    }
    throw err;
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
