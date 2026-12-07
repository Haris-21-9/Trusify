const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const MasterOrder = require('../models/MasterOrder');
const SubOrder = require('../models/SubOrder');
const ReturnRequest = require('../models/ReturnRequest');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const VisitorSession = require('../models/VisitorSession');
const ClosetItem = require('../models/ClosetItem');
const TradeIn = require('../models/TradeIn');
const {
  computeLongevityPrediction,
  computeTradeInValuation,
} = require('../utils/aiInsightsHelper');

// Tiny valid silent/tone WAV data URI so <audio controls> plays cleanly offline/in tests
const SAMPLE_AUDIO_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const clearSeededRecords = async () => {
  const [
    users,
    products,
    masterOrders,
    subOrders,
    returns,
    reviews,
    notifications,
    visitors,
    closet,
    tradeIns,
  ] = await Promise.all([
    User.deleteMany({ isSeeded: true, role: { $ne: 'admin' } }),
    Product.deleteMany({ isSeeded: true }),
    MasterOrder.deleteMany({ isSeeded: true }),
    SubOrder.deleteMany({ isSeeded: true }),
    ReturnRequest.deleteMany({ isSeeded: true }),
    Review.deleteMany({ isSeeded: true }),
    Notification.deleteMany({ isSeeded: true }),
    VisitorSession.deleteMany({ isSeeded: true }),
    ClosetItem.deleteMany({ isSeeded: true }),
    TradeIn.deleteMany({ isSeeded: true }),
  ]);

  return {
    users: users.deletedCount || 0,
    products: products.deletedCount || 0,
    masterOrders: masterOrders.deletedCount || 0,
    subOrders: subOrders.deletedCount || 0,
    returns: returns.deletedCount || 0,
    reviews: reviews.deletedCount || 0,
    notifications: notifications.deletedCount || 0,
    visitors: visitors.deletedCount || 0,
    closet: closet.deletedCount || 0,
    tradeIns: tradeIns.deletedCount || 0,
  };
};

const runLiveSeed = async () => {
  const isClearOnly = process.argv.includes('--clear');

  try {
    await connectDB();

    if (isClearOnly) {
      console.log('[Seed:Clear] Removing all isSeeded: true test records from MongoDB...');
      const deleted = await clearSeededRecords();
      console.log('[Seed:Clear] Completed:', deleted);
      await mongoose.connection.close();
      process.exit(0);
    }

    console.log('[Seed:Live] Cleaning previous & legacy seeded records (preserving custom accounts)...');
    await clearSeededRecords();

    const legacySeedEmails = [
      'aurelia@trusify.pk',
      'novahome@trusify.pk',
      'techpulse@trusify.pk',
      'ayesha@trusify.pk',
      'bilal@trusify.pk',
      'sara@trusify.pk',
      'hamza@trusify.pk',
      'zara@trusify.pk',
      'omar@trusify.pk',
    ];
    const legacyUsers = await User.find({ email: { $in: legacySeedEmails } }).select('_id').lean();
    const legacyIds = legacyUsers.map((u) => u._id);

    await User.deleteMany({ email: { $in: legacySeedEmails }, role: { $ne: 'admin' } });

    const validUserIds = (await User.find({}).select('_id').lean()).map((u) => u._id);
    await Promise.all([
      Product.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ sellerId: { $in: legacyIds } }] : []),
          { sellerId: { $nin: validUserIds } },
        ],
      }),
      SubOrder.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ sellerId: { $in: legacyIds } }, { customerId: { $in: legacyIds } }] : []),
          { sellerId: { $nin: validUserIds } },
          { customerId: { $nin: validUserIds } },
        ],
      }),
      MasterOrder.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ customerId: { $in: legacyIds } }] : []),
          { customerId: { $nin: validUserIds } },
        ],
      }),
      Review.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ sellerId: { $in: legacyIds } }, { customerId: { $in: legacyIds } }] : []),
          { sellerId: { $nin: validUserIds } },
          { customerId: { $nin: validUserIds } },
        ],
      }),
      ReturnRequest.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ sellerId: { $in: legacyIds } }, { customerId: { $in: legacyIds } }] : []),
          { sellerId: { $nin: validUserIds } },
        ],
      }),
      VisitorSession.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ userId: { $in: legacyIds } }] : []),
          { visitorKey: { $exists: false } },
        ],
      }),
      ClosetItem.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ customerId: { $in: legacyIds } }] : []),
          { customerId: { $nin: validUserIds } },
        ],
      }),
      TradeIn.deleteMany({
        $or: [
          ...(legacyIds.length ? [{ customerId: { $in: legacyIds } }, { sellerId: { $in: legacyIds } }] : []),
          { customerId: { $nin: validUserIds } },
        ],
      }),
    ]);

    // Also remove stale seeded emails if left over without isSeeded flag
    await User.deleteMany({
      email: {
        $in: [
          'multanleather@trusify.pk',
          'audiopeak@trusify.pk',
          'ayesha@buyer.pk',
          'usman@buyer.pk',
        ],
      },
      role: { $ne: 'admin' },
    });

    console.log('[Seed:Live] Upserting Super Admin & creating Verified Sellers and Buyers...');
    let admin = await User.findOne({ email: 'admin@trusify.pk' });
    if (!admin) {
      admin = await User.create({
        name: 'Trusify Super Admin',
        email: 'admin@trusify.pk',
        password: 'Admin@12345',
        issuedPassword: 'Admin@12345',
        adminUserId: 'ADM-LIVE',
        role: 'admin',
        phone: '+92-300-1112233',
        storeStatus: 'Active',
        isSeeded: false,
      });
    } else {
      admin.password = 'Admin@12345';
      admin.issuedPassword = 'Admin@12345';
      await admin.save();
    }

    const sellerMultan = await User.create({
      name: 'Tariq Mahmood',
      email: 'multanleather@trusify.pk',
      password: 'Seller@12345',
      issuedPassword: 'Seller@12345',
      passwordResetBy: 'admin',
      passwordLastResetAt: new Date(),
      vendorUserId: 'VND-1001',
      storeCode: 'STR-1001',
      role: 'seller',
      phone: '+92-301-4455667',
      whatsappNumber: '+923014455667',
      isWhatsAppVerified: true,
      storeName: 'Multan Leather Craft',
      categoryFocus: 'Leather Goods',
      address: { city: 'Multan', country: 'Pakistan' },
      storeStatus: 'Active',
      commissionRate: 0.1,
      sentimentScore: 96,
      aiTrustScore: 97,
      payoutMethod: 'Meezan Bank IBFT •••• 4819',
      loginCount: 4,
      isSeeded: true,
    });

    const sellerAudioPeak = await User.create({
      name: 'Saad Tariq',
      email: 'audiopeak@trusify.pk',
      password: 'Seller@12345',
      issuedPassword: 'Seller@12345',
      passwordResetBy: 'admin',
      passwordLastResetAt: new Date(),
      vendorUserId: 'VND-1002',
      storeCode: 'STR-1002',
      role: 'seller',
      phone: '+92-321-8877665',
      whatsappNumber: '+923218877665',
      isWhatsAppVerified: true,
      storeName: 'AudioPeak Official',
      categoryFocus: 'Electronic Accessories',
      address: { city: 'Lahore', country: 'Pakistan' },
      storeStatus: 'Flagged',
      isFlagged: true,
      flagReason: 'Quality concern detected on Studio Buds batch (1-star alert)',
      commissionRate: 0.1,
      sentimentScore: 82,
      aiTrustScore: 84,
      payoutMethod: 'HBL IBFT •••• 9120',
      loginCount: 3,
      isSeeded: true,
    });

    const buyerAyesha = await User.create({
      name: 'Ayesha Khan',
      email: 'ayesha@buyer.pk',
      password: 'Buyer@12345',
      role: 'customer',
      phone: '+92-302-9988776',
      whatsappNumber: '+923029988776',
      isWhatsAppVerified: true,
      address: {
        street: 'House 14-B, Gulberg III',
        city: 'Lahore',
        postalCode: '54660',
        country: 'Pakistan',
      },
      estimatedSavings: 4500,
      loginCount: 9,
      isSeeded: true,
    });

    const buyerUsman = await User.create({
      name: 'Usman Raza',
      email: 'usman@buyer.pk',
      password: 'Buyer@12345',
      role: 'customer',
      phone: '+92-333-5544332',
      whatsappNumber: '+923335544332',
      isWhatsAppVerified: true,
      address: {
        street: 'Street 7, F-8/3',
        city: 'Islamabad',
        postalCode: '44000',
        country: 'Pakistan',
      },
      estimatedSavings: 1200,
      loginCount: 1,
      isSeeded: true,
    });

    console.log('[Seed:Live] Creating First-Time vs Returning Visitor Sessions...');
    await VisitorSession.insertMany([
      {
        visitorKey: 'seed-vis-ayesha-returning',
        userId: buyerAyesha._id,
        visitCount: 9,
        isFirstTimeVisitor: false,
        firstVisitedAt: new Date(Date.now() - 86400000 * 30),
        lastVisitedAt: new Date(),
        landingPage: '/',
        deviceType: 'Desktop',
        city: 'Lahore',
        convertedToOrder: true,
        isSeeded: true,
      },
      {
        visitorKey: 'seed-vis-usman-first',
        userId: buyerUsman._id,
        visitCount: 1,
        isFirstTimeVisitor: true,
        firstVisitedAt: new Date(Date.now() - 3600000 * 5),
        lastVisitedAt: new Date(Date.now() - 3600000 * 5),
        landingPage: '/#flash-sale-section',
        deviceType: 'Mobile',
        city: 'Islamabad',
        convertedToOrder: true,
        isSeeded: true,
      },
      {
        visitorKey: 'seed-vis-guest-first-1',
        userId: null,
        visitCount: 1,
        isFirstTimeVisitor: true,
        firstVisitedAt: new Date(Date.now() - 3600000 * 2),
        lastVisitedAt: new Date(Date.now() - 3600000 * 2),
        landingPage: '/',
        deviceType: 'Mobile',
        city: 'Karachi',
        convertedToOrder: false,
        isSeeded: true,
      },
    ]);

    console.log('[Seed:Live] Creating 6 Live Products with Demand & Longevity Predictions...');
    const productInputs = [
      {
        sellerId: sellerMultan._id,
        sellerName: sellerMultan.storeName,
        sku: 'MLC-BAG-101',
        title: 'Handcrafted Multani Camel Leather Crossbody',
        description: 'Full-grain vegetable-tanned Multani leather bag with solid brass buckles.',
        category: 'Leather Goods',
        subCategory: 'Crossbody Bags',
        price: 8500,
        originalPrice: 11000,
        discountPercent: 23,
        stock: 18,
        soldCount: 64,
        rating: 5.0,
        reviewCount: 1,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 42, confidenceScore: 93, trend: 'Surging', recommendedRestock: 25 },
      },
      {
        sellerId: sellerMultan._id,
        sellerName: sellerMultan.storeName,
        sku: 'MLC-WAL-102',
        title: 'Artisan Stitched Heritage Leather Wallet',
        description: 'RFID-shielded slim bifold wallet handcrafted in Multan.',
        category: 'Leather Goods',
        subCategory: 'Wallets',
        price: 3200,
        originalPrice: 4000,
        discountPercent: 20,
        stock: 35,
        soldCount: 92,
        rating: 4.5,
        reviewCount: 1,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 55, confidenceScore: 90, trend: 'Steady', recommendedRestock: 20 },
      },
      {
        sellerId: sellerMultan._id,
        sellerName: sellerMultan.storeName,
        sku: 'MLC-MES-103',
        title: 'Vintage Chestnut 15-Inch Laptop Satchel',
        description: 'Padded laptop sleeve with quick-release heritage straps.',
        category: 'Leather Goods',
        subCategory: 'Satchels',
        price: 14500,
        originalPrice: 17500,
        discountPercent: 17,
        stock: 4,
        soldCount: 38,
        rating: 4.8,
        reviewCount: 0,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 29, confidenceScore: 88, trend: 'Steady', recommendedRestock: 15 },
      },
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'APK-ANC-201',
        title: 'AudioPeak Studio ANC Wireless Headphones',
        description: '40dB hybrid active noise cancellation with 45-hour battery.',
        category: 'Electronic Accessories',
        subCategory: 'Headphones',
        price: 9800,
        originalPrice: 14500,
        discountPercent: 32,
        stock: 24,
        soldCount: 112,
        rating: 5.0,
        reviewCount: 1,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 88, confidenceScore: 95, trend: 'Surging', recommendedRestock: 40 },
      },
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'APK-BUD-202',
        title: 'AudioPeak Studio Buds Pro',
        description: 'True wireless spatial earbuds with USB-C fast charging case.',
        category: 'Electronic Accessories',
        subCategory: 'Earbuds',
        price: 6400,
        originalPrice: 8500,
        discountPercent: 25,
        stock: 19,
        soldCount: 77,
        rating: 1.0,
        reviewCount: 1,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 20, confidenceScore: 81, trend: 'Cooling', recommendedRestock: 10 },
      },
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'APK-SPK-203',
        title: 'Pulse 360 Waterproof Bluetooth Speaker',
        description: 'IPX7 outdoor wireless speaker with 360-degree acoustic dispersion.',
        category: 'Electronic Accessories',
        subCategory: 'Speakers',
        price: 7200,
        originalPrice: 9000,
        discountPercent: 20,
        stock: 28,
        soldCount: 49,
        rating: 4.7,
        reviewCount: 0,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80',
        demandPrediction: { predictedNext30Days: 44, confidenceScore: 87, trend: 'Steady', recommendedRestock: 20 },
      },
    ].map((p) => ({
      ...p,
      longevityPrediction: computeLongevityPrediction(p),
      isSeeded: true,
    }));

    const products = await Product.insertMany(productInputs);
    const [bag, wallet, satchel, headphones, buds, speaker] = products;

    console.log('[Seed:Live] Creating 4 Multi-Vendor Orders & SubOrders...');
    // Order 1: Ayesha multi-vendor order (1 Delivered, 1 Shipped)
    const master1 = await MasterOrder.create({
      orderNumber: 'ORD-LIVE-101',
      customerId: buyerAyesha._id,
      customerName: buyerAyesha.name,
      customerEmail: buyerAyesha.email,
      shippingAddress: {
        fullName: buyerAyesha.name,
        phone: buyerAyesha.phone,
        street: buyerAyesha.address.street,
        city: buyerAyesha.address.city,
        postalCode: buyerAyesha.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'Online Payment',
      paymentStatus: 'Paid',
      subtotal: 18300,
      shippingFee: 0,
      totalAmount: 18300,
      totalSavings: 7200,
      overallStatus: 'Partially Shipped',
      isSeeded: true,
    });

    const sub1A = await SubOrder.create({
      masterOrderId: master1._id,
      customerId: buyerAyesha._id,
      sellerId: sellerMultan._id,
      sellerName: sellerMultan.storeName,
      items: [{
        productId: bag._id,
        title: bag.title,
        sku: bag.sku,
        quantity: 1,
        unitPrice: bag.price,
        originalPrice: bag.originalPrice,
        lineTotal: bag.price,
        imageUrl: bag.imageUrl,
      }],
      subtotal: 8500,
      commissionRate: 0.1,
      commissionDeducted: 850,
      sellerNetEarning: 7650,
      status: 'Delivered',
      courierName: 'TCS',
      trackingNumber: 'TRK-101101-PK',
      payoutStatus: 'Settled',
      timeline: [
        { status: 'Pending', courierName: 'Trusify Fulfillment', location: 'Order Placed', note: 'Confirmed with Multan Leather Craft', timestamp: new Date(Date.now() - 86400000 * 5) },
        { status: 'Packed', courierName: 'TCS', location: 'Multan Workshop', note: 'Quality checked & wax-sealed', timestamp: new Date(Date.now() - 86400000 * 4) },
        { status: 'Shipped', courierName: 'TCS', location: 'TCS Multan Hub', note: 'Dispatched overnight', timestamp: new Date(Date.now() - 86400000 * 3) },
        { status: 'Delivered', courierName: 'TCS', location: 'Lahore Gulberg III', note: 'Delivered to Ayesha Khan', timestamp: new Date(Date.now() - 86400000 * 2) },
      ],
      isSeeded: true,
    });

    const sub1B = await SubOrder.create({
      masterOrderId: master1._id,
      customerId: buyerAyesha._id,
      sellerId: sellerAudioPeak._id,
      sellerName: sellerAudioPeak.storeName,
      items: [{
        productId: headphones._id,
        title: headphones.title,
        sku: headphones.sku,
        quantity: 1,
        unitPrice: headphones.price,
        originalPrice: headphones.originalPrice,
        lineTotal: headphones.price,
        imageUrl: headphones.imageUrl,
      }],
      subtotal: 9800,
      commissionRate: 0.1,
      commissionDeducted: 980,
      sellerNetEarning: 8820,
      status: 'Shipped',
      courierName: 'Leopards',
      trackingNumber: 'TRK-101102-PK',
      payoutStatus: 'Pending',
      timeline: [
        { status: 'Pending', courierName: 'Trusify Fulfillment', location: 'Order Placed', note: 'Routed to AudioPeak Official', timestamp: new Date(Date.now() - 86400000 * 2) },
        { status: 'Shipped', courierName: 'Leopards', location: 'Lahore Hub', note: 'In transit via Leopards Express', timestamp: new Date(Date.now() - 3600000 * 8) },
      ],
      isSeeded: true,
    });

    master1.subOrderIds = [sub1A._id, sub1B._id];
    await master1.save();

    // Order 2: Ayesha repeat order (Delivered + ReturnRequest)
    const master2 = await MasterOrder.create({
      orderNumber: 'ORD-LIVE-102',
      customerId: buyerAyesha._id,
      customerName: buyerAyesha.name,
      customerEmail: buyerAyesha.email,
      shippingAddress: {
        fullName: buyerAyesha.name,
        phone: buyerAyesha.phone,
        street: buyerAyesha.address.street,
        city: buyerAyesha.address.city,
        postalCode: buyerAyesha.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'COD',
      paymentStatus: 'Paid',
      subtotal: 6400,
      shippingFee: 0,
      totalAmount: 6400,
      totalSavings: 2100,
      overallStatus: 'Delivered',
      isSeeded: true,
    });

    const sub2A = await SubOrder.create({
      masterOrderId: master2._id,
      customerId: buyerAyesha._id,
      sellerId: sellerAudioPeak._id,
      sellerName: sellerAudioPeak.storeName,
      items: [{
        productId: buds._id,
        title: buds.title,
        sku: buds.sku,
        quantity: 1,
        unitPrice: buds.price,
        originalPrice: buds.originalPrice,
        lineTotal: buds.price,
        imageUrl: buds.imageUrl,
      }],
      subtotal: 6400,
      commissionRate: 0.1,
      commissionDeducted: 640,
      sellerNetEarning: 5760,
      status: 'Delivered',
      courierName: 'DHL',
      trackingNumber: 'TRK-102201-PK',
      payoutStatus: 'Pending',
      returnRequested: true,
      returnCategory: 'Defective Hardware',
      returnReason: 'Left earbud crackling out of the box',
      returnStatus: 'Requested',
      timeline: [
        { status: 'Pending', courierName: 'Trusify Fulfillment', location: 'Order Placed', note: 'COD order placed', timestamp: new Date(Date.now() - 86400000 * 4) },
        { status: 'Delivered', courierName: 'DHL', location: 'Lahore Gulberg III', note: 'Delivered via DHL', timestamp: new Date(Date.now() - 86400000 * 2) },
        { status: 'Return Requested', courierName: 'DHL', location: 'Customer Terminal', note: 'Defective Hardware: Left earbud crackling out of the box', timestamp: new Date(Date.now() - 3600000 * 6) },
      ],
      isSeeded: true,
    });

    master2.subOrderIds = [sub2A._id];
    await master2.save();

    // Order 3: Usman order (Cancelled with reason)
    const master3 = await MasterOrder.create({
      orderNumber: 'ORD-LIVE-103',
      customerId: buyerUsman._id,
      customerName: buyerUsman.name,
      customerEmail: buyerUsman.email,
      shippingAddress: {
        fullName: buyerUsman.name,
        phone: buyerUsman.phone,
        street: buyerUsman.address.street,
        city: buyerUsman.address.city,
        postalCode: buyerUsman.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      subtotal: 3200,
      shippingFee: 0,
      totalAmount: 3200,
      totalSavings: 800,
      overallStatus: 'Cancelled',
      isSeeded: true,
    });

    const sub3A = await SubOrder.create({
      masterOrderId: master3._id,
      customerId: buyerUsman._id,
      sellerId: sellerMultan._id,
      sellerName: sellerMultan.storeName,
      items: [{
        productId: wallet._id,
        title: wallet.title,
        sku: wallet.sku,
        quantity: 1,
        unitPrice: wallet.price,
        originalPrice: wallet.originalPrice,
        lineTotal: wallet.price,
        imageUrl: wallet.imageUrl,
      }],
      subtotal: 3200,
      commissionRate: 0.1,
      commissionDeducted: 320,
      sellerNetEarning: 2880,
      status: 'Cancelled',
      courierName: 'Pending Assignment',
      trackingNumber: 'TRK-103301-PK',
      payoutStatus: 'Pending',
      cancellationCategory: 'Delivery Timeline',
      cancellationReason: 'Needed parcel earlier for an out-of-town trip',
      cancelledAt: new Date(Date.now() - 3600000 * 12),
      timeline: [
        { status: 'Pending', courierName: 'Trusify Fulfillment', location: 'Order Placed', note: 'COD order placed', timestamp: new Date(Date.now() - 86400000) },
        { status: 'Cancelled', courierName: 'Pending Assignment', location: 'Customer Terminal', note: 'Delivery Timeline: Needed parcel earlier for an out-of-town trip', timestamp: new Date(Date.now() - 3600000 * 12) },
      ],
      isSeeded: true,
    });

    master3.subOrderIds = [sub3A._id];
    await master3.save();

    // Order 4: Usman active pending order
    const master4 = await MasterOrder.create({
      orderNumber: 'ORD-LIVE-104',
      customerId: buyerUsman._id,
      customerName: buyerUsman.name,
      customerEmail: buyerUsman.email,
      shippingAddress: {
        fullName: buyerUsman.name,
        phone: buyerUsman.phone,
        street: buyerUsman.address.street,
        city: buyerUsman.address.city,
        postalCode: buyerUsman.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'Online Payment',
      paymentStatus: 'Paid',
      subtotal: 7200,
      shippingFee: 0,
      totalAmount: 7200,
      totalSavings: 1800,
      overallStatus: 'Processing',
      isSeeded: true,
    });

    const sub4A = await SubOrder.create({
      masterOrderId: master4._id,
      customerId: buyerUsman._id,
      sellerId: sellerAudioPeak._id,
      sellerName: sellerAudioPeak.storeName,
      items: [{
        productId: speaker._id,
        title: speaker.title,
        sku: speaker.sku,
        quantity: 1,
        unitPrice: speaker.price,
        originalPrice: speaker.originalPrice,
        lineTotal: speaker.price,
        imageUrl: speaker.imageUrl,
      }],
      subtotal: 7200,
      commissionRate: 0.1,
      commissionDeducted: 720,
      sellerNetEarning: 6480,
      status: 'Pending',
      courierName: 'Pending Assignment',
      trackingNumber: 'TRK-104401-PK',
      payoutStatus: 'Pending',
      timeline: [
        { status: 'Pending', courierName: 'Trusify Fulfillment', location: 'Order Placed', note: 'Awaiting seller packing', timestamp: new Date(Date.now() - 3600000 * 3) },
      ],
      isSeeded: true,
    });

    master4.subOrderIds = [sub4A._id];
    await master4.save();

    console.log('[Seed:Live] Creating ReturnRequests (Return + Cancellation Insights)...');
    await ReturnRequest.insertMany([
      {
        subOrderId: sub2A._id,
        masterOrderId: master2._id,
        customerId: buyerAyesha._id,
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        trackingNumber: sub2A.trackingNumber,
        requestType: 'Return',
        reasonCategory: 'Defective Hardware',
        reason: 'Left earbud crackling out of the box',
        amount: 6400,
        status: 'Requested',
        aiRootCauseSummary: 'Audio hardware QC issue on Studio Buds Pro',
        isSeeded: true,
      },
      {
        subOrderId: sub3A._id,
        masterOrderId: master3._id,
        customerId: buyerUsman._id,
        sellerId: sellerMultan._id,
        sellerName: sellerMultan.storeName,
        trackingNumber: sub3A.trackingNumber,
        requestType: 'Cancellation',
        reasonCategory: 'Delivery Timeline',
        reason: 'Needed parcel earlier for an out-of-town trip',
        amount: 3200,
        status: 'Completed',
        aiRootCauseSummary: 'Pre-dispatch cancellation due to urgent timeline',
        isSeeded: true,
      },
    ]);

    console.log('[Seed:Live] Creating 4 Verified Reviews (5-star to 1-star + Audio Review)...');
    await Review.insertMany([
      {
        productId: bag._id,
        sellerId: sellerMultan._id,
        customerId: buyerAyesha._id,
        subOrderId: sub1A._id,
        rating: 5,
        comment: 'Authentic Multani leather craftsmanship and fast delivery! Truly delighted.',
        reviewType: 'audio',
        audioUrl: SAMPLE_AUDIO_DATA_URI,
        audioDurationSec: 12,
        transcript: 'Authentic Multani leather craftsmanship and fast delivery! Truly delighted.',
        emotionTag: 'Delighted',
        sentimentScoreDelta: 1.5,
        isFlaggedAlert: false,
        sellerReply: 'Thank you Ayesha! Handcrafted with genuine camel leather.',
        repliedAt: new Date(Date.now() - 86400000),
        isSeeded: true,
      },
      {
        productId: headphones._id,
        sellerId: sellerAudioPeak._id,
        customerId: buyerAyesha._id,
        subOrderId: sub1B._id,
        rating: 4,
        comment: 'Great active noise cancellation and comfortable cushions for long calls.',
        reviewType: 'text',
        emotionTag: 'Satisfied',
        sentimentScoreDelta: 0.5,
        isFlaggedAlert: false,
        isSeeded: true,
      },
      {
        productId: wallet._id,
        sellerId: sellerMultan._id,
        customerId: buyerUsman._id,
        rating: 3,
        comment: 'Good stitching and fair price, though packaging box was slightly dented.',
        reviewType: 'text',
        emotionTag: 'Neutral',
        sentimentScoreDelta: 0,
        isFlaggedAlert: false,
        isSeeded: true,
      },
      {
        productId: buds._id,
        sellerId: sellerAudioPeak._id,
        customerId: buyerAyesha._id,
        subOrderId: sub2A._id,
        rating: 1,
        comment: 'Left earbud is defective and not working out of the box. Very disappointed, need a refund.',
        reviewType: 'text',
        emotionTag: 'Quality Concern',
        sentimentScoreDelta: -6,
        isFlaggedAlert: true,
        alertReason: 'Quality concern keywords detected: defective, not working',
        matchedKeywords: ['defective', 'not working', 'disappointed', 'refund'],
        isSeeded: true,
      },
    ]);

    console.log('[Seed:Live] Creating Smart Closet Items & AI Trade-In Request...');
    const closetItem = await ClosetItem.create({
      customerId: buyerAyesha._id,
      productId: bag._id,
      subOrderId: sub1A._id,
      title: bag.title,
      category: bag.category,
      brand: sellerMultan.storeName,
      imageUrl: bag.imageUrl,
      purchasePrice: bag.price,
      purchasedAt: new Date(Date.now() - 86400000 * 2),
      condition: 'Mint',
      usageFrequency: 'Weekly',
      aiCareTip: bag.longevityPrediction.careAndUpgradeTip,
      isSeeded: true,
    });

    const quote = computeTradeInValuation({
      itemTitle: 'Previous Gen Wireless Headphones',
      category: 'Electronic Accessories',
      originalPrice: 8000,
      condition: 'Good',
      monthsUsed: 8,
      defectsNote: 'Minor earpad wear',
      upgradeTargetPrice: headphones.price,
    });

    await TradeIn.create({
      customerId: buyerAyesha._id,
      sellerId: sellerAudioPeak._id,
      closetItemId: closetItem._id,
      itemTitle: 'Previous Gen Wireless Headphones',
      category: 'Electronic Accessories',
      originalPrice: 8000,
      condition: 'Good',
      monthsUsed: 8,
      defectsNote: 'Minor earpad wear',
      aiEstimatedValue: quote.aiEstimatedValue,
      valuationConfidence: quote.valuationConfidence,
      valuationBreakdown: quote.valuationBreakdown,
      upgradeTargetProductId: headphones._id,
      upgradeTargetTitle: headphones.title,
      upgradeTargetPrice: headphones.price,
      netPayableAfterTrade: quote.netPayableAfterTrade,
      status: 'Submitted',
      isSeeded: true,
    });

    console.log('[Seed:Live] Creating Cross-Terminal Notifications...');
    await Notification.insertMany([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'ai_sentiment',
        title: 'Vendor Flagged: AudioPeak Official',
        message: '1-star Quality Concern detected on AudioPeak Studio Buds Pro (defective, not working).',
        severity: 'critical',
        targetRoute: 'overview',
        referenceId: String(sellerAudioPeak._id),
        isSeeded: true,
      },
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'return_request',
        title: 'Return Request Submitted',
        message: 'Ayesha Khan requested a return for TRK-102201-PK (Defective Hardware).',
        severity: 'warning',
        targetRoute: 'returns',
        referenceId: 'TRK-102201-PK',
        isSeeded: true,
      },
      {
        recipientRole: 'seller',
        recipientId: sellerMultan._id,
        type: 'low_stock',
        title: 'Low Stock: Vintage Chestnut 15-Inch Laptop Satchel',
        message: 'Only 4 units left in stock — AI recommends restocking +15 units.',
        severity: 'warning',
        targetRoute: 'products',
        referenceId: String(satchel._id),
        isSeeded: true,
      },
      {
        recipientRole: 'seller',
        recipientId: sellerAudioPeak._id,
        type: 'order',
        title: 'New Order Assigned (TRK-104401-PK)',
        message: 'Usman Raza ordered Pulse 360 Waterproof Bluetooth Speaker (PKR 7,200).',
        severity: 'info',
        targetRoute: 'orders',
        referenceId: 'TRK-104401-PK',
        isSeeded: true,
      },
      {
        recipientRole: 'customer',
        recipientId: buyerAyesha._id,
        type: 'dispatch',
        title: 'Parcel Shipped via Leopards',
        message: 'Your AudioPeak Studio ANC Wireless Headphones (TRK-101102-PK) are in transit.',
        severity: 'info',
        targetRoute: 'tracking',
        referenceId: 'TRK-101102-PK',
        isSeeded: true,
      },
    ]);

    console.log('====================================================');
    console.log('[Seed:Live] Full Trusify Relational Database Seeded!');
    console.log('  Admin   : admin@trusify.pk / Admin@12345');
    console.log('  Seller 1: multanleather@trusify.pk / Seller@12345 (VND-1001)');
    console.log('  Seller 2: audiopeak@trusify.pk / Seller@12345 (VND-1002)');
    console.log('  Buyer 1 : ayesha@buyer.pk / Buyer@12345');
    console.log('  Buyer 2 : usman@buyer.pk / Buyer@12345');
    console.log('  Tracking: TRK-101101-PK, TRK-101102-PK, TRK-102201-PK, TRK-103301-PK, TRK-104401-PK');
    console.log('====================================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed:Live] Error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

runLiveSeed();
