const Product = require('../models/Product');
const MasterOrder = require('../models/MasterOrder');
const SubOrder = require('../models/SubOrder');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const VisitorSession = require('../models/VisitorSession');
const User = require('../models/User');
const { computeLongevityPrediction } = require('./aiInsightsHelper');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const PRODUCT_TEMPLATES_BY_CATEGORY = {
  leather: [
    {
      title: 'Artisan Full-Grain Leather Messenger',
      category: 'Leather Goods',
      subCategory: 'Bags',
      price: 11200,
      originalPrice: 14500,
      stock: 18,
      soldCount: 34,
      rating: 4.8,
      imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop&q=80',
      description: 'Hand-stitched genuine full-grain leather messenger bag with brass clasps.',
      trend: 'Surging',
      predictedNext30Days: 42,
    },
    {
      title: 'Heritage Slim Cardholder & Wallet',
      category: 'Leather Goods',
      subCategory: 'Wallets',
      price: 3600,
      originalPrice: 4500,
      stock: 4,
      soldCount: 52,
      rating: 4.7,
      imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&auto=format&fit=crop&q=80',
      description: 'RFID-shielded slim leather bifold wallet crafted with waxed saddle thread.',
      trend: 'Surging',
      predictedNext30Days: 58,
    },
    {
      title: 'Weekender Chestnut Travel Duffel',
      category: 'Leather Goods',
      subCategory: 'Travel',
      price: 16500,
      originalPrice: 19800,
      stock: 9,
      soldCount: 19,
      rating: 4.9,
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
      description: 'Carry-on friendly camel leather travel duffel with padded laptop divider.',
      trend: 'Steady',
      predictedNext30Days: 26,
    },
    {
      title: 'Hand-Braided Formal Belt Set',
      category: 'Leather Goods',
      subCategory: 'Accessories',
      price: 2950,
      originalPrice: 3800,
      stock: 22,
      soldCount: 41,
      rating: 4.6,
      imageUrl: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=600&auto=format&fit=crop&q=80',
      description: 'Reversible genuine calfskin belt with brushed steel buckle.',
      trend: 'Steady',
      predictedNext30Days: 30,
    },
  ],
  electronics: [
    {
      title: 'ProBeat Wireless ANC Over-Ear Headset',
      category: 'Electronic Accessories',
      subCategory: 'Headphones',
      price: 10500,
      originalPrice: 13900,
      stock: 16,
      soldCount: 46,
      rating: 4.9,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
      description: 'Hybrid active noise cancellation with 45-hour USB-C fast charging battery.',
      trend: 'Surging',
      predictedNext30Days: 55,
    },
    {
      title: 'AeroPods True Wireless Earbuds',
      category: 'Electronic Accessories',
      subCategory: 'Earbuds',
      price: 5800,
      originalPrice: 7400,
      stock: 3,
      soldCount: 63,
      rating: 4.6,
      imageUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80',
      description: 'Low-latency Bluetooth 5.3 earbuds with dual ENC microphones.',
      trend: 'Surging',
      predictedNext30Days: 68,
    },
    {
      title: 'ChronoFit AMOLED Smart Watch',
      category: 'Wearables & Watches',
      subCategory: 'Smartwatches',
      price: 12800,
      originalPrice: 15500,
      stock: 14,
      soldCount: 28,
      rating: 4.8,
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      description: 'Always-on AMOLED display with heart-rate tracking and 10-day battery.',
      trend: 'Steady',
      predictedNext30Days: 32,
    },
    {
      title: 'Pulse Mini 360 Portable Speaker',
      category: 'Electronic Accessories',
      subCategory: 'Speakers',
      price: 6900,
      originalPrice: 8500,
      stock: 20,
      soldCount: 31,
      rating: 4.7,
      imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80',
      description: 'IPX7 waterproof stereo Bluetooth speaker with deep bass radiator.',
      trend: 'Steady',
      predictedNext30Days: 28,
    },
  ],
  general: [
    {
      title: 'ChronoFit Signature Titanium Smartwatch',
      category: 'Wearables & Watches',
      subCategory: 'Smartwatches',
      price: 12400,
      originalPrice: 15200,
      stock: 19,
      soldCount: 38,
      rating: 4.9,
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
      description: 'Precision titanium-bezel smartwatch with fitness sensors and sapphire glass.',
      trend: 'Surging',
      predictedNext30Days: 45,
    },
    {
      title: 'Nordic Minimalist Matte Desk Lamp',
      category: 'Home & Lifestyle',
      subCategory: 'Lighting',
      price: 4800,
      originalPrice: 6000,
      stock: 4,
      soldCount: 44,
      rating: 4.8,
      imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
      description: 'Stepless warm-to-cool LED task lamp with weighted anodized aluminum base.',
      trend: 'Surging',
      predictedNext30Days: 52,
    },
    {
      title: 'Urban Canvas & Leather Daypack',
      category: 'Leather Goods',
      subCategory: 'Backpacks',
      price: 7900,
      originalPrice: 9800,
      stock: 15,
      soldCount: 27,
      rating: 4.7,
      imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=80',
      description: 'Weather-resistant commuter backpack with 16-inch padded laptop compartment.',
      trend: 'Steady',
      predictedNext30Days: 29,
    },
    {
      title: 'Studio Wireless Acoustic Headphones',
      category: 'Electronic Accessories',
      subCategory: 'Audio',
      price: 9400,
      originalPrice: 12000,
      stock: 21,
      soldCount: 33,
      rating: 4.8,
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
      description: 'Balanced studio soundstage headphones with memory-foam ear cushions.',
      trend: 'Steady',
      predictedNext30Days: 34,
    },
  ],
};

const pickTemplateSet = (seller) => {
  const focus = `${seller.categoryFocus || ''} ${seller.storeName || ''}`.toLowerCase();
  if (focus.includes('leather') || focus.includes('craft') || focus.includes('bag')) {
    return PRODUCT_TEMPLATES_BY_CATEGORY.leather;
  }
  if (focus.includes('audio') || focus.includes('electron') || focus.includes('tech')) {
    return PRODUCT_TEMPLATES_BY_CATEGORY.electronics;
  }
  return PRODUCT_TEMPLATES_BY_CATEGORY.general;
};

const buildSellerPrefix = (seller) => {
  const cleanCode = String(seller.vendorUserId || seller.storeCode || seller._id)
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
  return cleanCode.slice(-6) || 'VND';
};

const ensureDemoBuyers = async () => {
  let buyers = await User.find({ role: 'customer' }).select('-password').lean();
  const seeds = [
    {
      name: 'Ayesha Khan',
      email: 'ayesha@buyer.pk',
      phone: '+92-301-9988776',
      city: 'Lahore',
      street: 'House 14-B, Gulberg III',
    },
    {
      name: 'Usman Raza',
      email: 'usman@buyer.pk',
      phone: '+92-333-4455661',
      city: 'Islamabad',
      street: 'Street 7, F-8/3',
    },
    {
      name: 'Zainab Tariq',
      email: 'zainab@buyer.com',
      phone: '+92-322-7788990',
      city: 'Karachi',
      street: 'Block 4, Clifton',
    },
  ];

  for (const s of seeds) {
    const exists = buyers.find((b) => b.email === s.email);
    if (!exists) {
      // eslint-disable-next-line no-await-in-loop
      const created = await User.create({
        name: s.name,
        email: s.email,
        password: 'Buyer@12345',
        issuedPassword: 'Buyer@12345',
        role: 'customer',
        phone: s.phone,
        whatsappNumber: s.phone,
        isWhatsAppVerified: true,
        address: {
          street: s.street,
          city: s.city,
          postalCode: '54660',
          country: 'Pakistan',
        },
        isSeeded: true,
      });
      buyers.push(created.toObject());
    }
  }

  for (let i = 0; i < buyers.length; i += 1) {
    const b = buyers[i];
    // eslint-disable-next-line no-await-in-loop
    await VisitorSession.findOneAndUpdate(
      { visitorKey: `demo-buyer-${String(b._id)}` },
      {
        $setOnInsert: {
          visitorKey: `demo-buyer-${String(b._id)}`,
          userId: b._id,
          visitCount: i % 2 === 0 ? 4 : 2,
          isFirstTimeVisitor: false,
          city: b.address?.city || 'Lahore',
          deviceType: i % 2 === 0 ? 'Mobile' : 'Desktop',
          convertedToOrder: true,
          isSeeded: true,
        },
      },
      { upsert: true, new: true }
    );
  }

  return buyers;
};

/**
 * Ensures any seller in the Admin Vendor Management list has a realistic baseline of
 * Products, MasterOrders, SubOrders, Reviews, and Notifications so Admin metrics
 * and the launched Seller Terminal display matching, non-empty operational data.
 */
const ensureDummyDataForSeller = async (seller, buyers = []) => {
  if (!seller?._id) return { sellerId: '', created: {} };

  const sellerId = seller._id;
  const storeName = seller.storeName || seller.name || 'Verified Store';
  const sellerPrefix = buildSellerPrefix(seller);
  const commissionRate =
    typeof seller.commissionRate === 'number' && seller.commissionRate > 0 && seller.commissionRate <= 0.5
      ? seller.commissionRate
      : 0.1;

  const activeBuyers = buyers.length > 0 ? buyers : await ensureDemoBuyers();
  const created = { products: 0, orders: 0, reviews: 0, notifications: 0 };

  // 1. Ensure at least 4 products
  let products = await Product.find({ sellerId }).sort({ createdAt: 1 });
  if (products.length < 4) {
    const templates = pickTemplateSet(seller);
    const existingTitles = new Set(products.map((p) => p.title));
    const needed = 4 - products.length;
    let offset = 0;

    for (const tpl of templates) {
      if (offset >= needed) break;
      if (existingTitles.has(tpl.title)) continue;

      const idxNum = products.length + offset + 1;
      const sku = `SKU-${sellerPrefix}-${String(idxNum).padStart(2, '0')}`;
      const discountPercent =
        tpl.originalPrice > tpl.price
          ? Math.round(((tpl.originalPrice - tpl.price) / tpl.originalPrice) * 100)
          : 0;
      const longevityPrediction = computeLongevityPrediction({
        category: tpl.category,
        price: tpl.price,
        rating: tpl.rating,
        isFlashSale: idxNum === 1,
        soldCount: tpl.soldCount,
      });

      // eslint-disable-next-line no-await-in-loop
      const doc = await Product.create({
        sellerId,
        sellerName: storeName,
        sku,
        title: tpl.title,
        description: tpl.description,
        category: tpl.category,
        subCategory: tpl.subCategory,
        price: tpl.price,
        originalPrice: tpl.originalPrice,
        discountPercent,
        stock: tpl.stock,
        soldCount: tpl.soldCount,
        rating: tpl.rating,
        reviewCount: 1,
        imageUrl: tpl.imageUrl,
        isFlashSale: idxNum === 1,
        isActive: true,
        demandPrediction: {
          predictedNext30Days: tpl.predictedNext30Days,
          confidenceScore: 91,
          trend: tpl.trend,
          recommendedRestock: tpl.stock <= 5 ? 25 : 12,
        },
        longevityPrediction,
        isSeeded: true,
      });
      products.push(doc);
      created.products += 1;
      offset += 1;
    }
  }

  // 2. Ensure at least 4 non-cancelled sub-orders
  let subOrders = await SubOrder.find({ sellerId, status: { $ne: 'Cancelled' } }).sort({
    createdAt: -1,
  });

  if (subOrders.length < 4 && products.length > 0) {
    const orderTemplates = [
      {
        status: 'Delivered',
        courierName: 'TCS',
        payoutStatus: 'Settled',
        paymentMethod: 'Online Payment',
        qty: 2,
        daysAgo: 6,
      },
      {
        status: 'Delivered',
        courierName: 'Leopards',
        payoutStatus: 'Pending',
        paymentMethod: 'COD',
        qty: 1,
        daysAgo: 3,
      },
      {
        status: 'Shipped',
        courierName: 'TCS',
        payoutStatus: 'Pending',
        paymentMethod: 'Online Payment',
        qty: 1,
        daysAgo: 1,
      },
      {
        status: 'Pending',
        courierName: 'Pending Assignment',
        payoutStatus: 'Pending',
        paymentMethod: 'COD',
        qty: 2,
        daysAgo: 0,
      },
    ];

    const missingOrders = 4 - subOrders.length;
    for (let i = 0; i < missingOrders; i += 1) {
      const tpl = orderTemplates[(subOrders.length + i) % orderTemplates.length];
      const product = products[(subOrders.length + i) % products.length];
      const buyer = activeBuyers[(subOrders.length + i) % activeBuyers.length];
      const qty = tpl.qty;
      const subtotal = round2(Number(product.price || 1000) * qty);
      const commissionDeducted = round2(subtotal * commissionRate);
      const sellerNetEarning = round2(subtotal - commissionDeducted);
      const uniqueSuffix = `${sellerPrefix}-${Date.now().toString().slice(-4)}${i + 1}`;
      const orderNumber = `ORD-${uniqueSuffix}`;
      const trackingNumber = `TRK-${uniqueSuffix}`;
      const createdAt = new Date(Date.now() - tpl.daysAgo * 86400000);

      // eslint-disable-next-line no-await-in-loop
      const masterOrder = await MasterOrder.create({
        orderNumber,
        customerId: buyer._id,
        customerName: buyer.name,
        customerEmail: buyer.email,
        shippingAddress: {
          fullName: buyer.name,
          phone: buyer.phone || '+92-300-1234567',
          street: buyer.address?.street || 'Main Boulevard Gulberg',
          city: buyer.address?.city || seller.address?.city || 'Lahore',
          postalCode: buyer.address?.postalCode || '54660',
          country: 'Pakistan',
        },
        paymentMethod: tpl.paymentMethod,
        paymentStatus:
          tpl.status === 'Delivered' || tpl.paymentMethod === 'Online Payment'
            ? 'Paid'
            : 'Pending',
        subtotal,
        shippingFee: 0,
        totalAmount: subtotal,
        totalSavings: round2(
          Math.max(0, (Number(product.originalPrice || product.price) - Number(product.price)) * qty)
        ),
        overallStatus: tpl.status === 'Delivered' ? 'Delivered' : 'Processing',
        isSeeded: true,
        createdAt,
      });

      // eslint-disable-next-line no-await-in-loop
      const sub = await SubOrder.create({
        masterOrderId: masterOrder._id,
        customerId: buyer._id,
        sellerId,
        sellerName: storeName,
        items: [
          {
            productId: product._id,
            title: product.title,
            sku: product.sku || '',
            quantity: qty,
            unitPrice: product.price,
            originalPrice: product.originalPrice || product.price,
            lineTotal: subtotal,
            imageUrl: product.imageUrl || '',
          },
        ],
        subtotal,
        commissionRate,
        commissionDeducted,
        sellerNetEarning,
        status: tpl.status,
        courierName: tpl.courierName,
        trackingNumber,
        payoutStatus: tpl.payoutStatus,
        timeline: [
          {
            status: 'Order Placed',
            courierName: 'Trusify Fulfillment',
            location: buyer.address?.city || 'Lahore',
            note: `Order placed for ${storeName}`,
            timestamp: createdAt,
          },
          ...(tpl.status !== 'Pending'
            ? [
                {
                  status: tpl.status,
                  courierName: tpl.courierName,
                  location: `${seller.address?.city || 'Lahore'} Dispatch Hub`,
                  note: `Parcel marked as ${tpl.status}`,
                  timestamp: new Date(createdAt.getTime() + 3600000 * 6),
                },
              ]
            : []),
        ],
        isSeeded: true,
        createdAt,
      });

      masterOrder.subOrderIds = [sub._id];
      // eslint-disable-next-line no-await-in-loop
      await masterOrder.save();

      subOrders.push(sub);
      created.orders += 1;
    }
  }

  // 3. Ensure at least 3 verified reviews
  const existingReviews = await Review.find({ sellerId }).lean();
  if (existingReviews.length < 3 && products.length > 0) {
    const reviewTemplates = [
      {
        rating: 5,
        emotionTag: 'Delighted',
        sentimentScoreDelta: 4,
        comment:
          'Outstanding quality and very quick dispatch. Packaging was secure and matches photos 100%.',
        isFlaggedAlert: false,
      },
      {
        rating: 5,
        emotionTag: 'Delighted',
        sentimentScoreDelta: 3,
        comment:
          'Smooth delivery experience across Lahore. Definitely ordering again from this store!',
        isFlaggedAlert: false,
      },
      {
        rating: 4,
        emotionTag: 'Satisfied',
        sentimentScoreDelta: 1,
        comment:
          'Good finish and value for money. Courier arrived on schedule with neat branding.',
        isFlaggedAlert: false,
      },
    ];

    const missingReviews = 3 - existingReviews.length;
    for (let i = 0; i < missingReviews; i += 1) {
      const tpl = reviewTemplates[(existingReviews.length + i) % reviewTemplates.length];
      const product = products[(existingReviews.length + i) % products.length];
      const buyer = activeBuyers[(existingReviews.length + i) % activeBuyers.length];
      const subOrder = subOrders[(existingReviews.length + i) % Math.max(1, subOrders.length)];

      // eslint-disable-next-line no-await-in-loop
      await Review.create({
        productId: product._id,
        sellerId,
        customerId: buyer._id,
        subOrderId: subOrder?._id,
        rating: tpl.rating,
        comment: tpl.comment,
        reviewType: 'text',
        emotionTag: tpl.emotionTag,
        sentimentScoreDelta: tpl.sentimentScoreDelta,
        isFlaggedAlert: tpl.isFlaggedAlert,
        isSeeded: true,
      });
      created.reviews += 1;
    }

    // Recalculate sentimentScore from reviews if seller didn't have flagged score
    const allSellerReviews = await Review.find({ sellerId }).select('rating').lean();
    if (allSellerReviews.length > 0 && seller.storeStatus !== 'Flagged') {
      const avgStars =
        allSellerReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
        allSellerReviews.length;
      const computedScore = Math.min(99, Math.max(70, Math.round(avgStars * 19.2)));
      await User.findByIdAndUpdate(sellerId, {
        $set: {
          sentimentScore: computedScore,
          aiTrustScore: Math.min(99, computedScore + 1),
        },
      });
    }
  }

  // 4. Ensure Seller Notifications exist so Notification bell & feed are populated
  const existingNotifCount = await Notification.countDocuments({
    recipientRole: 'seller',
    recipientId: sellerId,
  });

  if (existingNotifCount === 0) {
    const latestOrder = subOrders[0];
    const lowStockProduct =
      products.find((p) => Number(p.stock) <= 5) || products[0];
    const notifDocs = [
      ...(latestOrder
        ? [
            {
              recipientRole: 'seller',
              recipientId: sellerId,
              type: 'order',
              title: `New Sub-Order (${latestOrder.trackingNumber})`,
              message: `${storeName} received an order worth PKR ${Number(
                latestOrder.subtotal || 0
              ).toLocaleString('en-PK')}.`,
              severity: 'info',
              targetRoute: 'orders',
              referenceId: latestOrder.trackingNumber,
              isSeeded: true,
            },
          ]
        : []),
      ...(lowStockProduct
        ? [
            {
              recipientRole: 'seller',
              recipientId: sellerId,
              type: 'low_stock',
              title: `Low Stock Alert: ${lowStockProduct.title}`,
              message: `Only ${lowStockProduct.stock} unit(s) remaining — AI recommends restocking soon.`,
              severity: 'warning',
              targetRoute: 'products',
              referenceId: String(lowStockProduct._id),
              isSeeded: true,
            },
          ]
        : []),
      {
        recipientRole: 'seller',
        recipientId: sellerId,
        type: 'ai_sentiment',
        title: 'AI Sentiment Score Updated',
        message: `${storeName} verified buyer reviews synced to Admin & Seller Terminal.`,
        severity: 'success',
        targetRoute: 'payouts',
        referenceId: String(sellerId),
        isSeeded: true,
      },
    ];

    if (notifDocs.length > 0) {
      await Notification.insertMany(notifDocs);
      created.notifications = notifDocs.length;
    }
  }

  return {
    sellerId: String(sellerId),
    storeName,
    created,
  };
};

module.exports = {
  ensureDemoBuyers,
  ensureDummyDataForSeller,
};
