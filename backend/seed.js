const path = require('path');
const mongoose = require('mongoose');

// Load shared root Trusify/.env regardless of working directory
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const MasterOrder = require('./models/MasterOrder');
const SubOrder = require('./models/SubOrder');
const Review = require('./models/Review');

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('[Seed] Clearing existing collections...');

    await Promise.all([
      Review.deleteMany({}),
      SubOrder.deleteMany({}),
      MasterOrder.deleteMany({}),
      Product.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('[Seed] Creating Admin, Sellers, and Customers...');

    const admin = await User.create({
      name: 'Haris Javed',
      email: 'admin@admin1.com',
      password: '12345',
      issuedPassword: '12345',
      adminUserId: 'ADM-1001',
      role: 'admin',
      phone: '+92-300-1112233',
      isEmailVerified: true,
      storeStatus: 'Active',
    });

    const sellerAudioPeak = await User.create({
      name: 'Saad Tariq',
      email: 'audiopeak@trusify.pk',
      password: 'Password123!',
      role: 'seller',
      phone: '+92-321-4455667',
      isEmailVerified: true,
      storeName: 'AudioPeak Official',
      storeCode: 'VND-TR-1001',
      categoryFocus: 'Electronic Accessories & Audio',
      storeStatus: 'Active',
      commissionRate: 0.10,
      sentimentScore: 96,
      aiTrustScore: 98,
      payoutMethod: 'HBL IBFT •••• 9120',
    });

    const sellerAurelia = await User.create({
      name: 'Zainab Mansoor',
      email: 'aurelia@trusify.pk',
      password: 'Password123!',
      role: 'seller',
      phone: '+92-333-8877665',
      isEmailVerified: true,
      storeName: 'Aurelia Craft & Tech',
      storeCode: 'VND-TR-8492',
      categoryFocus: 'Leather Goods & Electronics',
      storeStatus: 'Flagged',
      isFlagged: true,
      flagReason: 'Quality concern reported on Wireless Studio Buds Pro batch',
      commissionRate: 0.10,
      sentimentScore: 86,
      aiTrustScore: 88,
      payoutMethod: 'Meezan Bank •••• 4819',
    });

    const sellerNovaHome = await User.create({
      name: 'Usman Farooq',
      email: 'novahome@trusify.pk',
      password: 'Password123!',
      role: 'seller',
      phone: '+92-345-2233445',
      isEmailVerified: true,
      storeName: 'NovaHome Studio',
      storeCode: 'VND-TR-4410',
      categoryFocus: 'Home & Lifestyle',
      storeStatus: 'Pending',
      commissionRate: 0.10,
      sentimentScore: 92,
      aiTrustScore: 92,
      payoutMethod: 'Bank Alfalah •••• 3304',
    });

    const customerAyesha = await User.create({
      name: 'Ayesha Khan',
      email: 'ayesha@trusify.pk',
      password: 'Password123!',
      role: 'customer',
      phone: '+92-301-9988776',
      isEmailVerified: true,
      address: {
        street: 'House 14-B, Block K, Gulberg III',
        city: 'Lahore',
        postalCode: '54660',
        country: 'Pakistan',
      },
      estimatedSavings: 84.0,
    });

    const customerBilal = await User.create({
      name: 'Bilal Ahmed',
      email: 'bilal@trusify.pk',
      password: 'Password123!',
      role: 'customer',
      phone: '+92-312-5544332',
      isEmailVerified: true,
      address: {
        street: 'Flat 8, Clifton Block 4',
        city: 'Karachi',
        postalCode: '75600',
        country: 'Pakistan',
      },
      estimatedSavings: 30.0,
    });

    console.log('[Seed] Creating Multi-Vendor Product Catalog...');

    const products = await Product.insertMany([
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'AUD-ANC-001',
        title: 'Studio ANC Wireless Over-Ear Headphones',
        description: '40dB hybrid active noise cancellation with 45-hour battery life.',
        category: 'Electronic Accessories',
        subCategory: 'Wireless Audio',
        price: 49.99,
        originalPrice: 99.99,
        discountPercent: 50,
        stock: 42,
        soldCount: 128,
        rating: 4.9,
        reviewCount: 1,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 95,
          confidenceScore: 94,
          trend: 'Surging',
          recommendedRestock: 60,
        },
      },
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'AUD-SPK-012',
        title: 'Pulse 360 Waterproof Bluetooth Speaker',
        description: 'IPX7 waterproof portable speaker with deep bass radiator.',
        category: 'Electronic Accessories',
        subCategory: 'Bluetooth Speakers',
        price: 39.0,
        originalPrice: 55.0,
        discountPercent: 29,
        stock: 30,
        soldCount: 74,
        rating: 4.7,
        reviewCount: 0,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 48,
          confidenceScore: 87,
          trend: 'Steady',
          recommendedRestock: 25,
        },
      },
      {
        sellerId: sellerAudioPeak._id,
        sellerName: sellerAudioPeak.storeName,
        sku: 'DEV-KBD-008',
        title: 'Tactile 75% Hot-Swappable Mechanical Keyboard',
        description: 'Gasket-mounted mechanical keyboard with PBT keycaps and tri-mode wireless.',
        category: 'Electronic Devices',
        subCategory: 'Mechanical Keyboards',
        price: 79.0,
        originalPrice: 110.0,
        discountPercent: 28,
        stock: 18,
        soldCount: 53,
        rating: 4.8,
        reviewCount: 0,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 64,
          confidenceScore: 91,
          trend: 'Surging',
          recommendedRestock: 40,
        },
      },
      {
        sellerId: sellerAurelia._id,
        sellerName: sellerAurelia.storeName,
        sku: 'LTH-CB-019',
        title: 'Handcrafted Genuine Leather Crossbody Bag',
        description: 'Full-grain vegetable-tanned leather crossbody bag with brass hardware.',
        category: 'Women\'s Fashion',
        subCategory: 'Handbags',
        price: 120.0,
        originalPrice: 150.0,
        discountPercent: 20,
        stock: 15,
        soldCount: 84,
        rating: 4.9,
        reviewCount: 1,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 40,
          confidenceScore: 90,
          trend: 'Steady',
          recommendedRestock: 25,
        },
      },
      {
        sellerId: sellerAurelia._id,
        sellerName: sellerAurelia.storeName,
        sku: 'ELC-SB-204',
        title: 'Noise-Cancelling Wireless Studio Buds Pro',
        description: 'Compact true wireless earbuds with spatial audio and Qi charging case.',
        category: 'Electronic Devices',
        subCategory: 'Smartphones',
        price: 90.0,
        originalPrice: 120.0,
        discountPercent: 25,
        stock: 28,
        soldCount: 118,
        rating: 2.0,
        reviewCount: 1,
        isFlashSale: true,
        imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 22,
          confidenceScore: 82,
          trend: 'Cooling',
          recommendedRestock: 10,
        },
      },
      {
        sellerId: sellerAurelia._id,
        sellerName: sellerAurelia.storeName,
        sku: 'LTH-MB-042',
        title: 'Leather Messenger Bag — Vintage Chestnut',
        description: '15-inch padded laptop compartment in hand-stitched chestnut leather.',
        category: 'Men\'s Fashion',
        subCategory: 'Everyday Accessories',
        price: 165.0,
        originalPrice: 195.0,
        discountPercent: 15,
        stock: 9,
        soldCount: 62,
        rating: 4.8,
        reviewCount: 0,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 32,
          confidenceScore: 86,
          trend: 'Steady',
          recommendedRestock: 20,
        },
      },
      {
        sellerId: sellerNovaHome._id,
        sellerName: sellerNovaHome.storeName,
        sku: 'HOM-LMP-301',
        title: 'Minimalist Warm-Glow Smart Desk Lamp',
        description: 'Touch-dimmable aluminum desk lamp with circadian color tuning.',
        category: 'Home & Lifestyle',
        subCategory: 'Smart Lighting',
        price: 45.0,
        originalPrice: 65.0,
        discountPercent: 31,
        stock: 50,
        soldCount: 41,
        rating: 4.6,
        reviewCount: 0,
        isFlashSale: false,
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
        demandPrediction: {
          predictedNext30Days: 38,
          confidenceScore: 85,
          trend: 'Steady',
          recommendedRestock: 15,
        },
      },
    ]);

    const [headphones, speaker, keyboard, leatherBag, studioBuds] = products;

    console.log('[Seed] Creating Sample Multi-Vendor MasterOrders & Split SubOrders...');

    // MasterOrder 1: Multi-vendor cart split across AudioPeak & Aurelia
    const masterOrder1 = await MasterOrder.create({
      orderNumber: 'ORD-774102',
      customerId: customerAyesha._id,
      customerName: customerAyesha.name,
      customerEmail: customerAyesha.email,
      shippingAddress: {
        fullName: customerAyesha.name,
        phone: customerAyesha.phone,
        street: customerAyesha.address.street,
        city: customerAyesha.address.city,
        postalCode: customerAyesha.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'Online Payment',
      paymentStatus: 'Paid',
      subtotal: 169.99,
      shippingFee: 0,
      totalAmount: 169.99,
      totalSavings: 80.0,
      overallStatus: 'Partially Shipped',
    });

    const subOrder1A = await SubOrder.create({
      masterOrderId: masterOrder1._id,
      customerId: customerAyesha._id,
      sellerId: sellerAudioPeak._id,
      sellerName: sellerAudioPeak.storeName,
      items: [
        {
          productId: headphones._id,
          title: headphones.title,
          sku: headphones.sku,
          quantity: 1,
          unitPrice: 49.99,
          originalPrice: 99.99,
          lineTotal: 49.99,
          imageUrl: headphones.imageUrl,
        },
      ],
      subtotal: 49.99,
      commissionRate: 0.10,
      commissionDeducted: 5.0,
      sellerNetEarning: 44.99,
      status: 'Shipped',
      courierName: 'TCS',
      trackingNumber: 'TRK-104821-PK',
      payoutStatus: 'Pending',
      timeline: [
        {
          status: 'Pending',
          courierName: 'Trusify Fulfillment',
          location: 'Order Placed',
          note: 'Sub-order routed to AudioPeak Official',
          timestamp: new Date(Date.now() - 86400000 * 2),
        },
        {
          status: 'Packed',
          courierName: 'TCS',
          location: 'AudioPeak Warehouse, Lahore',
          note: 'Quality verified and sealed for courier pickup',
          timestamp: new Date(Date.now() - 86400000),
        },
        {
          status: 'Shipped',
          courierName: 'TCS',
          location: 'TCS Lahore Central Hub',
          note: 'Dispatched via TCS Express Overnight',
          timestamp: new Date(Date.now() - 3600000 * 6),
        },
      ],
    });

    const subOrder1B = await SubOrder.create({
      masterOrderId: masterOrder1._id,
      customerId: customerAyesha._id,
      sellerId: sellerAurelia._id,
      sellerName: sellerAurelia.storeName,
      items: [
        {
          productId: leatherBag._id,
          title: leatherBag.title,
          sku: leatherBag.sku,
          quantity: 1,
          unitPrice: 120.0,
          originalPrice: 150.0,
          lineTotal: 120.0,
          imageUrl: leatherBag.imageUrl,
        },
      ],
      subtotal: 120.0,
      commissionRate: 0.10,
      commissionDeducted: 12.0,
      sellerNetEarning: 108.0,
      status: 'Delivered',
      courierName: 'Leopards',
      trackingNumber: 'TRK-209412-PK',
      payoutStatus: 'Settled',
      timeline: [
        {
          status: 'Pending',
          courierName: 'Trusify Fulfillment',
          location: 'Order Placed',
          note: 'Sub-order routed to Aurelia Craft & Tech',
          timestamp: new Date(Date.now() - 86400000 * 4),
        },
        {
          status: 'Shipped',
          courierName: 'Leopards',
          location: 'Karachi Hub',
          note: 'Handed over to Leopards Courier',
          timestamp: new Date(Date.now() - 86400000 * 2),
        },
        {
          status: 'Delivered',
          courierName: 'Leopards',
          location: 'Lahore Gulberg III',
          note: 'Signed by Ayesha Khan',
          timestamp: new Date(Date.now() - 86400000),
        },
      ],
    });

    masterOrder1.subOrderIds = [subOrder1A._id, subOrder1B._id];
    await masterOrder1.save();

    // MasterOrder 2: Delivered COD order with a return request sample
    const masterOrder2 = await MasterOrder.create({
      orderNumber: 'ORD-889310',
      customerId: customerBilal._id,
      customerName: customerBilal.name,
      customerEmail: customerBilal.email,
      shippingAddress: {
        fullName: customerBilal.name,
        phone: customerBilal.phone,
        street: customerBilal.address.street,
        city: customerBilal.address.city,
        postalCode: customerBilal.address.postalCode,
        country: 'Pakistan',
      },
      paymentMethod: 'COD',
      paymentStatus: 'Paid',
      subtotal: 90.0,
      shippingFee: 0,
      totalAmount: 90.0,
      totalSavings: 30.0,
      overallStatus: 'Delivered',
    });

    const subOrder2A = await SubOrder.create({
      masterOrderId: masterOrder2._id,
      customerId: customerBilal._id,
      sellerId: sellerAurelia._id,
      sellerName: sellerAurelia.storeName,
      items: [
        {
          productId: studioBuds._id,
          title: studioBuds.title,
          sku: studioBuds.sku,
          quantity: 1,
          unitPrice: 90.0,
          originalPrice: 120.0,
          lineTotal: 90.0,
          imageUrl: studioBuds.imageUrl,
        },
      ],
      subtotal: 90.0,
      commissionRate: 0.10,
      commissionDeducted: 9.0,
      sellerNetEarning: 81.0,
      status: 'Delivered',
      courierName: 'DHL',
      trackingNumber: 'TRK-305519-PK',
      payoutStatus: 'Pending',
      returnRequested: true,
      returnReason: 'Left earbud audio crackling out of the box',
      returnStatus: 'Requested',
      timeline: [
        {
          status: 'Pending',
          courierName: 'Trusify Fulfillment',
          location: 'Order Placed',
          note: 'COD order placed',
          timestamp: new Date(Date.now() - 86400000 * 3),
        },
        {
          status: 'Delivered',
          courierName: 'DHL',
          location: 'Karachi Clifton Block 4',
          note: 'COD collected by DHL rider',
          timestamp: new Date(Date.now() - 86400000),
        },
        {
          status: 'Return Requested',
          courierName: 'DHL',
          location: 'Customer Terminal',
          note: 'Left earbud audio crackling out of the box',
          timestamp: new Date(Date.now() - 3600000 * 4),
        },
      ],
    });

    masterOrder2.subOrderIds = [subOrder2A._id];
    await masterOrder2.save();

    console.log('[Seed] Creating AI Emotion-Tagged Reviews...');

    await Review.insertMany([
      {
        productId: headphones._id,
        sellerId: sellerAudioPeak._id,
        customerId: customerAyesha._id,
        subOrderId: subOrder1A._id,
        rating: 5,
        comment: 'Amazing noise cancellation and super fast TCS delivery! Truly delighted.',
        emotionTag: 'Delighted',
        sentimentScoreDelta: 1.5,
        isFlaggedAlert: false,
      },
      {
        productId: leatherBag._id,
        sellerId: sellerAurelia._id,
        customerId: customerAyesha._id,
        subOrderId: subOrder1B._id,
        rating: 5,
        comment: 'Excellent stitching and authentic leather scent. Perfect gift!',
        emotionTag: 'Delighted',
        sentimentScoreDelta: 1.5,
        isFlaggedAlert: false,
      },
      {
        productId: studioBuds._id,
        sellerId: sellerAurelia._id,
        customerId: customerBilal._id,
        subOrderId: subOrder2A._id,
        rating: 2,
        comment: 'Left earbud arrived defective and not working properly. Very disappointed and want a refund.',
        emotionTag: 'Quality Concern',
        sentimentScoreDelta: -6,
        isFlaggedAlert: true,
        alertReason: 'Quality concern keywords detected: defective, not working',
        matchedKeywords: ['defective', 'not working', 'disappointed', 'refund'],
      },
    ]);

    console.log('====================================================');
    console.log('[Seed] Trusify database seeded successfully!');
    console.log('Sample Credentials (Password for all: Password123!):');
    console.log(`  Admin    : ${admin.email} (${admin._id})`);
    console.log(`  Seller 1 : ${sellerAudioPeak.email} (${sellerAudioPeak._id}) [Active]`);
    console.log(`  Seller 2 : ${sellerAurelia.email} (${sellerAurelia._id}) [Flagged]`);
    console.log(`  Seller 3 : ${sellerNovaHome.email} (${sellerNovaHome._id}) [Pending]`);
    console.log(`  Customer1: ${customerAyesha.email} (${customerAyesha._id})`);
    console.log(`  Customer2: ${customerBilal.email} (${customerBilal._id})`);
    console.log('Sample Tracking Numbers: TRK-104821-PK, TRK-209412-PK, TRK-305519-PK');
    console.log('====================================================');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error seeding database:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
