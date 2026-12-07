const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Order = require('./models/Order');
const NewsletterSubscriber = require('./models/NewsletterSubscriber');
const { seedDatabase } = require('./seed/seedData');

const app = express();
const PORT = process.env.PORT || 5000;
const FREE_SHIPPING_THRESHOLD = 75;

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Trusify Backend Server is running!',
    status: 'active',
    port: PORT,
    database: DB_STATES[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// Products API
app.get('/api/products', async (req, res, next) => {
  try {
    const query = {};
    if (req.query.category) {
      query.category = req.query.category;
    }
    if (req.query.flash === 'true') {
      query.isFlashSale = true;
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      query.$or = [{ title: regex }, { category: regex }, { vendorName: regex }];
    }

    const products = await Product.find(query).sort({ id: 1 }).lean();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

app.post('/api/products', async (req, res, next) => {
  try {
    const lastProduct = await Product.findOne().sort({ id: -1 }).lean();
    const nextId = req.body.id ?? (lastProduct ? lastProduct.id + 1 : 1);
    const product = await Product.create({ ...req.body, id: nextId });
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// Categories API
app.get('/api/categories', async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ id: 1 }).lean();
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// Orders & Live Parcel Tracking API
app.get('/api/orders', async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(10).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

app.get('/api/orders/:trackingId', async (req, res, next) => {
  try {
    const trackingId = req.params.trackingId.trim().toUpperCase();
    const order = await Order.findOne({ trackingId }).lean();
    if (!order) {
      return res.status(404).json({
        error: 'Not Found',
        message: `No parcel found for tracking ID ${trackingId}`,
      });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
});

app.post('/api/orders', async (req, res, next) => {
  try {
    const { items = [], paymentMethod = 'cod' } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' });
    }

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    const savings = items.reduce((sum, item) => {
      const diff = item.originalPrice
        ? Math.max(0, Number(item.originalPrice) - Number(item.price))
        : 0;
      return sum + diff * Number(item.quantity);
    }, 0);
    const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 4.99;
    const total = subtotal + shippingCost;

    const vendors = Array.from(
      new Set(items.map((i) => i.vendorName || 'Trusify Verified Store'))
    );
    const firstTitle = items[0].title;
    const itemSummary =
      items.length > 1
        ? `${firstTitle} + ${items.length - 1} more item(s)`
        : firstTitle;

    const randomCode = Math.floor(10000 + Math.random() * 90000);
    const trackingId = `TRK-${randomCode}`;
    const nowLabel = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

    const newOrder = await Order.create({
      trackingId,
      itemSummary,
      vendorName: vendors.length > 1 ? `${vendors[0]} (+${vendors.length - 1})` : vendors[0],
      vendorCount: vendors.length,
      items: items.map((item) => ({
        productId: item.id,
        title: item.title,
        price: Number(item.price),
        originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
        quantity: Number(item.quantity),
        vendorName: item.vendorName || 'Trusify Verified Store',
        image: item.image,
      })),
      paymentMethod: paymentMethod === 'online' ? 'online' : 'cod',
      subtotal: Number(subtotal.toFixed(2)),
      shippingCost: Number(shippingCost.toFixed(2)),
      total: Number(total.toFixed(2)),
      savings: Number(savings.toFixed(2)),
      courier: 'Trusify Express Logistics',
      eta: '2 - 3 Business Days',
      currentStepIndex: 0,
      steps: [
        {
          title: 'Order Placed',
          detail:
            paymentMethod === 'online'
              ? 'Online payment verified & AI escrow activated'
              : 'Confirmed with Cash on Delivery buyer protection',
          time: nowLabel,
        },
        {
          title: 'Packed by Vendor',
          detail: `Awaiting fulfillment scan from ${vendors.join(', ')}`,
          time: 'Pending',
        },
        {
          title: 'In Transit',
          detail: 'Scheduled for regional courier dispatch',
          time: 'Pending',
        },
        {
          title: 'Out for Delivery',
          detail: 'Courier assignment upon hub arrival',
          time: 'Pending',
        },
      ],
    });

    res.status(201).json(newOrder);
  } catch (err) {
    next(err);
  }
});

// Newsletter Subscription API
app.post('/api/newsletter', async (req, res, next) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      { email },
      { upsert: true, returnDocument: 'after' }
    );
    res.status(201).json({
      message: 'Subscribed to Trusify Insider Drops',
      email: subscriber.email,
    });
  } catch (err) {
    next(err);
  }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const readyState = mongoose.connection.readyState;
  let productCount = 0;
  let orderCount = 0;

  if (readyState === 1) {
    [productCount, orderCount] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
    ]);
  }

  res.json({
    status: 'OK',
    message: 'Server is healthy',
    database: {
      state: DB_STATES[readyState] || 'unknown',
      name: mongoose.connection.name || null,
      host: mongoose.connection.host || null,
      products: productCount,
      orders: orderCount,
    },
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message,
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
  });
});

const startServer = async () => {
  const connected = await connectDB();
  if (connected) {
    try {
      await seedDatabase();
    } catch (err) {
      console.error(`❌ Database seed error: ${err.message}`);
    }
  }

  app.listen(PORT, () => {
    console.log(`🚀 Trusify Backend Server is running on http://localhost:${PORT}`);
    console.log(`🌐 Backend URL: http://localhost:${PORT}`);
    console.log(`📊 API Endpoints:`);
    console.log(`   GET  http://localhost:${PORT}/                  - Server status`);
    console.log(`   GET  http://localhost:${PORT}/api/products      - Get all products`);
    console.log(`   POST http://localhost:${PORT}/api/products      - Create product`);
    console.log(`   GET  http://localhost:${PORT}/api/categories    - Get all categories`);
    console.log(`   GET  http://localhost:${PORT}/api/orders        - Recent orders`);
    console.log(`   GET  http://localhost:${PORT}/api/orders/:id    - Track order`);
    console.log(`   POST http://localhost:${PORT}/api/orders        - Place order`);
    console.log(`   POST http://localhost:${PORT}/api/newsletter    - Subscribe alerts`);
    console.log(`   GET  http://localhost:${PORT}/api/health        - Health check`);
    console.log(`📅 Started at: ${new Date().toLocaleString()}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
