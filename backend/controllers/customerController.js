const crypto = require('crypto');
const Product = require('../models/Product');
const User = require('../models/User');
const MasterOrder = require('../models/MasterOrder');
const SubOrder = require('../models/SubOrder');
const Review = require('../models/Review');
const ReturnRequest = require('../models/ReturnRequest');
const VisitorSession = require('../models/VisitorSession');
const PlatformSettings = require('../models/PlatformSettings');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { notifyTerminals } = require('../utils/notifyTerminals');
const { computeLongevityPrediction } = require('../utils/aiInsightsHelper');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const QUALITY_CONCERN_KEYWORDS = [
  'broken',
  'damaged',
  'defective',
  'fake',
  'counterfeit',
  'scam',
  'poor quality',
  'terrible',
  'worst',
  'cracked',
  'ripped',
  'not working',
  'stopped working',
  'missing',
  'expired',
  'cheap material',
  'faulty',
];

const FRUSTRATED_KEYWORDS = [
  'late',
  'delayed',
  'slow',
  'rude',
  'disappointed',
  'frustrated',
  'angry',
  'never arrived',
  'wrong item',
  'unacceptable',
  'horrible',
  'bad',
  'waste',
  'refund',
];

const DELIGHTED_KEYWORDS = [
  'amazing',
  'love',
  'excellent',
  'perfect',
  'outstanding',
  'superb',
  'fantastic',
  'delighted',
  'authentic',
  'fast delivery',
  'best',
  'awesome',
];

/**
 * Deterministic AI Emotion & Sentiment Classifier for post-purchase reviews.
 */
const analyzeReviewEmotion = (rating, comment = '') => {
  const normalized = comment.toLowerCase();
  const matchedQuality = QUALITY_CONCERN_KEYWORDS.filter((kw) => normalized.includes(kw));
  const matchedFrustrated = FRUSTRATED_KEYWORDS.filter((kw) => normalized.includes(kw));
  const matchedDelighted = DELIGHTED_KEYWORDS.filter((kw) => normalized.includes(kw));

  if (matchedQuality.length > 0 || (rating === 1 && matchedFrustrated.length === 0)) {
    return {
      emotionTag: 'Quality Concern',
      isFlaggedAlert: true,
      sentimentScoreDelta: -6,
      matchedKeywords: [...matchedQuality, ...matchedFrustrated],
      alertReason:
        matchedQuality.length > 0
          ? `Quality concern keywords detected: ${matchedQuality.join(', ')}`
          : 'Critical 1-star rating received',
    };
  }

  if (rating <= 2 || matchedFrustrated.length > 0) {
    return {
      emotionTag: 'Frustrated',
      isFlaggedAlert: true,
      sentimentScoreDelta: -4,
      matchedKeywords: matchedFrustrated,
      alertReason:
        matchedFrustrated.length > 0
          ? `Negative sentiment keywords detected: ${matchedFrustrated.join(', ')}`
          : `Low customer rating (${rating}/5)`,
    };
  }

  if (rating === 5 || (rating === 4 && matchedDelighted.length > 0)) {
    return {
      emotionTag: 'Delighted',
      isFlaggedAlert: false,
      sentimentScoreDelta: 1.5,
      matchedKeywords: matchedDelighted,
      alertReason: '',
    };
  }

  if (rating === 4) {
    return {
      emotionTag: 'Satisfied',
      isFlaggedAlert: false,
      sentimentScoreDelta: 0.5,
      matchedKeywords: matchedDelighted,
      alertReason: '',
    };
  }

  return {
    emotionTag: 'Neutral',
    isFlaggedAlert: false,
    sentimentScoreDelta: 0,
    matchedKeywords: [],
    alertReason: '',
  };
};

const generateUniqueTrackingNumber = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `TRK-${code}-PK`;
    const exists = await SubOrder.exists({ trackingNumber: candidate });
    if (!exists) return candidate;
  }
  return `TRK-${Date.now().toString().slice(-6)}-PK`;
};

const generateOrderNumber = () => {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${suffix}`;
};

const buildArrangedCategories = (productsList = []) => {
  const countsMap = new Map();
  for (const item of productsList) {
    const rawCat = String(item?.category || '').trim().replace(/\s+/g, ' ');
    if (!rawCat) continue;
    const key = rawCat.toLowerCase();
    const existing = countsMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      countsMap.set(key, { name: rawCat, count: 1 });
    }
  }
  return Array.from(countsMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  );
};

/**
 * GET /api/customer/categories
 * Dynamically pulls and arranges storefront categories from active Seller products.
 */
const getCategories = async (req, res) => {
  try {
    const activeProducts = await Product.find({
      isActive: { $ne: false },
      sellerId: { $exists: true, $ne: null },
    })
      .populate('sellerId', 'storeStatus')
      .select('category sellerId')
      .lean();

    const visibleProducts = activeProducts.filter(
      (p) => p.sellerId && p.sellerId.storeStatus !== 'Suspended'
    );
    const categoryDetails = buildArrangedCategories(visibleProducts);

    return res.json({
      success: true,
      count: categoryDetails.length,
      categories: categoryDetails.map((c) => c.name),
      categoryDetails,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load storefront categories.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/products
 * Filtered multi-vendor product catalog search.
 */
const getProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      subCategory,
      isFlashSale,
      minPrice,
      maxPrice,
      minRating,
      sellerId,
      sort = 'newest',
    } = req.query;

    const query = {
      isActive: { $ne: false },
      sellerId: { $exists: true, $ne: null },
    };

    if (category && category !== 'All') {
      const escaped = String(category)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.category = new RegExp(`^${escaped}$`, 'i');
    }
    if (subCategory) {
      query.subCategory = subCategory;
    }
    if (isFlashSale === 'true') {
      query.isFlashSale = true;
    }
    if (sellerId) {
      query.sellerId = sellerId;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      query.price = {};
      if (minPrice !== undefined && minPrice !== '') query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') query.price.$lte = Number(maxPrice);
    }
    if (minRating !== undefined && minRating !== '') {
      query.rating = { $gte: Number(minRating) };
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { subCategory: regex },
        { sellerName: regex },
        { sku: regex },
      ];
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { rating: -1, reviewCount: -1 },
      popular: { soldCount: -1 },
      newest: { createdAt: -1 },
    };

    const [products, allActiveForCategories] = await Promise.all([
      Product.find(query)
        .populate('sellerId', 'name storeName storeCode storeStatus sentimentScore aiTrustScore')
        .sort(sortMap[sort] || sortMap.newest)
        .lean(),
      Product.find({
        isActive: { $ne: false },
        sellerId: { $exists: true, $ne: null },
      })
        .populate('sellerId', 'storeStatus')
        .select('category sellerId')
        .lean(),
    ]);

    // Exclude orphaned products or products belonging to suspended sellers
    const visibleProducts = products
      .filter((p) => p.sellerId && p.sellerId.storeStatus !== 'Suspended')
      .map((p) => ({
        ...p,
        longevityPrediction:
          p.longevityPrediction && p.longevityPrediction.longevityScore
            ? p.longevityPrediction
            : computeLongevityPrediction({
                category: p.category,
                price: p.price,
                rating: p.rating,
                isFlashSale: p.isFlashSale,
                soldCount: p.soldCount,
              }),
      }));
    const visibleCategoryPool = allActiveForCategories.filter(
      (p) => p.sellerId && p.sellerId.storeStatus !== 'Suspended'
    );
    const categoryDetails = buildArrangedCategories(visibleCategoryPool);

    return res.json({
      success: true,
      count: visibleProducts.length,
      products: visibleProducts,
      categories: categoryDetails.map((c) => c.name),
      categoryDetails,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch products.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/products/:productId
 * Returns product details and recent verified reviews.
 */
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId)
      .populate('sellerId', 'name storeName storeCode storeStatus sentimentScore aiTrustScore')
      .lean();

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const sellerObjectId = product.sellerId?._id || product.sellerId;

    const [reviews, productAgg, sellerAgg] = await Promise.all([
      Review.find({ productId: product._id })
        .populate('customerId', 'name')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Review.aggregate([
        { $match: { productId: product._id } },
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 },
          },
        },
      ]),
      sellerObjectId
        ? Review.aggregate([
            { $match: { sellerId: sellerObjectId } },
            {
              $group: {
                _id: '$sellerId',
                avgRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 },
                positiveCount: {
                  $sum: { $cond: [{ $gte: ['$rating', 4] }, 1, 0] },
                },
              },
            },
          ])
        : Promise.resolve([]),
    ]);

    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let totalRatingPoints = 0;
    let totalProductReviews = 0;
    for (const row of productAgg) {
      const star = Math.min(5, Math.max(1, Math.round(Number(row._id || 0))));
      const cnt = Number(row.count || 0);
      starCounts[star] = (starCounts[star] || 0) + cnt;
      totalRatingPoints += star * cnt;
      totalProductReviews += cnt;
    }

    const computedRating =
      totalProductReviews > 0
        ? round2(totalRatingPoints / totalProductReviews)
        : Number(product.rating ?? 4.8);

    const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: starCounts[star],
      pct: totalProductReviews > 0 ? Math.round((starCounts[star] / totalProductReviews) * 100) : 0,
    }));

    const sellerRow = sellerAgg[0] || null;
    const sellerReviewCount = Number(sellerRow?.totalReviews || 0);
    const sellerAvgRating =
      sellerReviewCount > 0 ? round2(sellerRow.avgRating) : Number(product.rating ?? 0);
    const sellerPositivePct =
      sellerReviewCount > 0
        ? Math.round((Number(sellerRow.positiveCount || 0) / sellerReviewCount) * 100)
        : Number(product.sellerId?.sentimentScore ?? 95);

    return res.json({
      success: true,
      product: {
        ...product,
        rating: computedRating,
        reviewCount: totalProductReviews,
        longevityPrediction:
          product.longevityPrediction && product.longevityPrediction.longevityScore
            ? product.longevityPrediction
            : computeLongevityPrediction({
                category: product.category,
                price: product.price,
                rating: computedRating,
                isFlashSale: product.isFlashSale,
                soldCount: product.soldCount,
              }),
      },
      reviews,
      ratingBreakdown,
      sellerStats: {
        sellerId: sellerObjectId ? String(sellerObjectId) : '',
        storeName: product.sellerId?.storeName || product.sellerName || 'Verified Store',
        sellerReviewCount,
        sellerAvgRating,
        sellerPositivePct,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch product details.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/checkout
 * Multi-Vendor Cart Order Splitting:
 * Creates 1 MasterOrder and splits cart items by sellerId into separate SubOrder documents
 * with commission deduction (default 10%), seller net earning (90%), TRK-XXXXXX-PK tracking,
 * and increments the customer's estimatedSavings.
 */
const checkout = async (req, res) => {
  try {
    const customerId = req.user?._id || req.body.customerId;
    const { items, shippingAddress, paymentMethod = 'COD' } = req.body;

    if (!customerId) {
      return res.status(400).json({
        success: false,
        message: 'Customer identity is required (authenticate or pass customerId).',
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart items array cannot be empty.',
      });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city
    ) {
      return res.status(400).json({
        success: false,
        message: 'Complete shippingAddress (fullName, phone, street, city) is required.',
      });
    }

    const customer = await User.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const productIds = items.map((i) => i.productId);
    const dbProducts = await Product.find({ _id: { $in: productIds }, isActive: { $ne: false } });
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    const sellerIds = [...new Set(dbProducts.map((p) => p.sellerId.toString()))];
    const sellers = await User.find({ _id: { $in: sellerIds } });
    const sellerMap = new Map(sellers.map((s) => [s._id.toString(), s]));

    // Validate stock and group items by sellerId
    const vendorGroups = new Map();
    let masterSubtotal = 0;
    let totalSavings = 0;

    for (const cartItem of items) {
      const qty = Number(cartItem.quantity || 1);
      if (qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'Item quantity must be at least 1.',
        });
      }

      const product = productMap.get(String(cartItem.productId));
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product ${cartItem.productId} not found or inactive.`,
        });
      }

      if (product.stock < qty) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for '${product.title}'. Available: ${product.stock}.`,
        });
      }

      const seller = sellerMap.get(product.sellerId.toString());
      if (!seller || seller.storeStatus === 'Suspended') {
        return res.status(400).json({
          success: false,
          message: `Seller for '${product.title}' is currently unavailable.`,
        });
      }

      const unitPrice = round2(product.price);
      const originalPrice = round2(
        product.originalPrice && product.originalPrice > unitPrice ? product.originalPrice : unitPrice
      );
      const lineTotal = round2(unitPrice * qty);
      const lineSavings = round2(Math.max(0, (originalPrice - unitPrice) * qty));

      masterSubtotal = round2(masterSubtotal + lineTotal);
      totalSavings = round2(totalSavings + lineSavings);

      const sellerKey = seller._id.toString();
      if (!vendorGroups.has(sellerKey)) {
        vendorGroups.set(sellerKey, {
          seller,
          items: [],
          subtotal: 0,
        });
      }

      const group = vendorGroups.get(sellerKey);
      group.items.push({
        productId: product._id,
        title: product.title,
        sku: product.sku || '',
        quantity: qty,
        unitPrice,
        originalPrice,
        lineTotal,
        imageUrl: product.imageUrl,
      });
      group.subtotal = round2(group.subtotal + lineTotal);
    }

    const shippingFee = masterSubtotal >= 75 ? 0 : 5;
    const totalAmount = round2(masterSubtotal + shippingFee);

    const masterOrder = await MasterOrder.create({
      orderNumber: generateOrderNumber(),
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
      shippingAddress: {
        fullName: shippingAddress.fullName,
        phone: shippingAddress.phone,
        street: shippingAddress.street,
        city: shippingAddress.city,
        postalCode: shippingAddress.postalCode || '',
        country: shippingAddress.country || 'Pakistan',
      },
      paymentMethod: paymentMethod === 'Online Payment' ? 'Online Payment' : 'COD',
      paymentStatus: paymentMethod === 'Online Payment' ? 'Paid' : 'Pending',
      subtotal: masterSubtotal,
      shippingFee,
      totalAmount,
      totalSavings,
      overallStatus: 'Processing',
    });

    const defaultRate = Number(process.env.DEFAULT_COMMISSION_RATE || 0.10);
    const createdSubOrders = [];

    for (const [, group] of vendorGroups.entries()) {
      const rate =
        typeof group.seller.commissionRate === 'number' ? group.seller.commissionRate : defaultRate;
      const commissionDeducted = round2(group.subtotal * rate);
      const sellerNetEarning = round2(group.subtotal - commissionDeducted);
      const trackingNumber = await generateUniqueTrackingNumber();

      const subOrder = await SubOrder.create({
        masterOrderId: masterOrder._id,
        customerId: customer._id,
        sellerId: group.seller._id,
        sellerName: group.seller.storeName || group.seller.name,
        items: group.items,
        subtotal: group.subtotal,
        commissionRate: rate,
        commissionDeducted,
        sellerNetEarning,
        status: 'Pending',
        courierName: 'Pending Assignment',
        trackingNumber,
        timeline: [
          {
            status: 'Pending',
            courierName: 'Trusify Fulfillment',
            location: 'Order Placed',
            note: `Sub-order split to ${group.seller.storeName || group.seller.name} (Tracking: ${trackingNumber})`,
            timestamp: new Date(),
          },
        ],
      });

      createdSubOrders.push(subOrder);
    }

    masterOrder.subOrderIds = createdSubOrders.map((s) => s._id);
    await masterOrder.save();

    const primaryTracking = createdSubOrders[0]?.trackingNumber || masterOrder.orderNumber;
    const totalCommissionEarned = round2(
      createdSubOrders.reduce((sum, s) => sum + Number(s.commissionDeducted || 0), 0)
    );
    notifyTerminals([
      {
        recipientRole: 'customer',
        recipientId: customer._id,
        type: 'order',
        title: 'Order Confirmed!',
        message: `Order Confirmed! Tracking ID: ${createdSubOrders
          .map((s) => s.trackingNumber)
          .join(', ')}`,
        severity: 'success',
        targetRoute: 'tracking',
        referenceId: primaryTracking,
      },
      ...createdSubOrders.map((sub) => ({
        recipientRole: 'seller',
        recipientId: sub.sellerId,
        type: 'order',
        title: 'New Sub-Order Received',
        message: `New Sub-Order Received — Pack & dispatch item(s) (${sub.trackingNumber})`,
        severity: 'info',
        targetRoute: 'orders',
        referenceId: sub.trackingNumber || String(sub._id),
      })),
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'order',
        title: 'New Multi-Vendor Order Placed',
        message: `New Multi-Vendor Order ${masterOrder.orderNumber} placed (Commission earned: PKR ${totalCommissionEarned})`,
        severity: 'info',
        targetRoute: 'overview',
        referenceId: masterOrder.orderNumber,
      },
    ]);

    // Update product inventory & sold counts
    await Promise.all(
      items.map((cartItem) =>
        Product.findByIdAndUpdate(cartItem.productId, {
          $inc: {
            stock: -Number(cartItem.quantity || 1),
            soldCount: Number(cartItem.quantity || 1),
          },
        })
      )
    );

    // Increment customer's cumulative estimatedSavings & mark visitor session converted
    const [updatedCustomer] = await Promise.all([
      User.findByIdAndUpdate(
        customer._id,
        { $inc: { estimatedSavings: totalSavings } },
        { new: true }
      ).select('-password'),
      VisitorSession.updateMany(
        { userId: customer._id },
        { $set: { convertedToOrder: true } }
      ),
    ]);

    return res.status(201).json({
      success: true,
      message: `Checkout complete! Master order split into ${createdSubOrders.length} vendor sub-order(s).`,
      masterOrder,
      subOrders: createdSubOrders,
      customerEstimatedSavings: updatedCustomer.estimatedSavings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Checkout failed.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/orders
 * Lists MasterOrders for the authenticated customer (or ?customerId=...).
 */
const getCustomerOrders = async (req, res) => {
  try {
    const customerId = req.user?._id || req.query.customerId;
    if (!customerId) {
      return res.status(400).json({
        success: false,
        message: 'customerId or authentication token is required.',
      });
    }

    const orders = await MasterOrder.find({ customerId })
      .populate({
        path: 'subOrderIds',
        populate: { path: 'sellerId', select: 'storeName storeCode sentimentScore' },
      })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer orders.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/track/:trackingNumber
 * Live parcel tracking returning updated courier dispatch timeline.
 */
const trackParcel = async (req, res) => {
  try {
    const rawCode = req.params.trackingNumber.trim();
    const trackingNumber = rawCode.toUpperCase();

    const subOrder = await SubOrder.findOne({
      $or: [
        { trackingNumber },
        { tcsConsignmentNumber: rawCode },
        { tcsReverseCn: rawCode },
      ],
    })
      .populate('sellerId', 'name storeName storeCode sentimentScore storeStatus')
      .populate('masterOrderId', 'orderNumber paymentMethod paymentStatus shippingAddress createdAt')
      .lean();

    if (!subOrder) {
      return res.status(404).json({
        success: false,
        message: `No shipment found with tracking number ${trackingNumber}.`,
      });
    }

    return res.json({
      success: true,
      trackingNumber: subOrder.trackingNumber,
      tcsConsignmentNumber: subOrder.tcsConsignmentNumber || '',
      tcsReverseCn: subOrder.tcsReverseCn || '',
      tcsCurrentStatus: subOrder.tcsCurrentStatus || '',
      tcsCheckpoints: Array.isArray(subOrder.tcsCheckpoints) ? subOrder.tcsCheckpoints : [],
      tcsCostCenterCode: subOrder.tcsCostCenterCode || '',
      status: subOrder.status,
      courierName: subOrder.courierName,
      seller: subOrder.sellerId,
      masterOrder: subOrder.masterOrderId,
      items: subOrder.items,
      subtotal: subOrder.subtotal,
      timeline: subOrder.timeline,
      updatedAt: subOrder.updatedAt,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to track parcel.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/orders/:subOrderId/return
 * Submits a return request on a SubOrder so Admin return analytics reflect it.
 */
const requestReturn = async (req, res) => {
  try {
    const {
      reason = 'Quality or sizing issue',
      reasonCategory = 'Product Quality',
    } = req.body;
    const subOrder = await SubOrder.findById(req.params.subOrderId);

    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    if (req.user && req.user.role === 'customer' && subOrder.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only request returns for your own orders.' });
    }

    subOrder.returnRequested = true;
    subOrder.returnReason = reason;
    subOrder.returnCategory = reasonCategory;
    subOrder.returnStatus = 'Requested';
    subOrder.timeline.push({
      status: 'Return Requested',
      courierName: subOrder.courierName,
      location: 'Customer Terminal',
      note: `${reasonCategory}: ${reason}`,
      timestamp: new Date(),
    });

    await subOrder.save();

    await ReturnRequest.create({
      subOrderId: subOrder._id,
      masterOrderId: subOrder.masterOrderId,
      customerId: subOrder.customerId,
      sellerId: subOrder.sellerId,
      sellerName: subOrder.sellerName,
      trackingNumber: subOrder.trackingNumber,
      requestType: 'Return',
      reasonCategory,
      reason,
      amount: subOrder.subtotal,
      status: 'Requested',
      aiRootCauseSummary: `Buyer return request (${reasonCategory})`,
    });

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'order',
        title: 'Return Request Submitted',
        message: `Order ${subOrder.trackingNumber || subOrder._id} (${subOrder.sellerName}) requested a return: ${reason}`,
        severity: 'warning',
        targetRoute: 'returns',
        referenceId: subOrder.trackingNumber || String(subOrder._id),
      },
      {
        recipientRole: 'seller',
        recipientId: subOrder.sellerId,
        type: 'order',
        title: 'Customer Return Requested',
        message: `Return requested for ${subOrder.trackingNumber || subOrder._id}: ${reason}`,
        severity: 'warning',
        targetRoute: 'orders',
        referenceId: subOrder.trackingNumber || String(subOrder._id),
      },
    ]);

    return res.json({
      success: true,
      message: 'Return request submitted for admin review.',
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to submit return request.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/reviews
 * AI Emotion-Driven Feedback & Vendor Flagging:
 * Classifies emotionTag, sets isFlaggedAlert when rating <= 2 or negative keywords appear,
 * decrements seller's sentimentScore, and flags the vendor for Seller & Admin dashboards.
 */
const submitReview = async (req, res) => {
  try {
    const customerId = req.user?._id || req.body.customerId;
    const {
      productId,
      subOrderId,
      rating,
      comment,
      reviewType = 'text',
      audioUrl = '',
      audioDurationSec = 0,
      transcript = '',
    } = req.body;

    const effectiveText = String(comment || transcript || '').trim();
    if (!customerId || !productId || rating === undefined || !effectiveText) {
      return res.status(400).json({
        success: false,
        message: 'customerId (or auth token), productId, rating, and comment or audio transcript are required.',
      });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be a number between 1 and 5.',
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const analysisText = `${effectiveText} ${String(transcript || '').trim()}`.trim();
    const analysis = analyzeReviewEmotion(numericRating, analysisText);

    const review = await Review.create({
      productId: product._id,
      sellerId: product.sellerId,
      customerId,
      subOrderId: subOrderId || undefined,
      rating: numericRating,
      comment: effectiveText,
      reviewType: reviewType === 'audio' ? 'audio' : 'text',
      audioUrl: String(audioUrl || '').trim(),
      audioDurationSec: Math.max(0, Number(audioDurationSec) || 0),
      transcript: String(transcript || (reviewType === 'audio' ? effectiveText : '')).trim(),
      emotionTag: analysis.emotionTag,
      sentimentScoreDelta: analysis.sentimentScoreDelta,
      isFlaggedAlert: analysis.isFlaggedAlert,
      alertReason: analysis.alertReason,
      matchedKeywords: analysis.matchedKeywords,
    });

    // Recompute product rating, reviewCount & longevity prediction
    const ratingStats = await Review.aggregate([
      { $match: { productId: product._id } },
      {
        $group: {
          _id: '$productId',
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    if (ratingStats.length > 0) {
      product.rating = round2(ratingStats[0].avgRating);
      product.reviewCount = ratingStats[0].totalReviews;
      product.longevityPrediction = computeLongevityPrediction({
        category: product.category,
        price: product.price,
        rating: product.rating,
        isFlashSale: product.isFlashSale,
        soldCount: product.soldCount,
      });
      await product.save();
    }

    // Update seller sentimentScore & flag status based on seller's own reviews
    const seller = await User.findById(product.sellerId);
    if (seller) {
      const [settings, sellerReviewAgg] = await Promise.all([
        PlatformSettings.findOne({ singletonKey: 'GLOBAL_SETTINGS' }).lean(),
        Review.aggregate([
          { $match: { sellerId: seller._id } },
          {
            $group: {
              _id: '$sellerId',
              avgRating: { $avg: '$rating' },
              totalReviews: { $sum: 1 },
              positiveCount: {
                $sum: { $cond: [{ $gte: ['$rating', 4] }, 1, 0] },
              },
            },
          },
        ]),
      ]);

      const autoFlagEnabled = settings ? settings.aiAutoFlagEnabled !== false : true;
      const autoFlagThreshold = settings?.aiSentimentThreshold ?? 65;

      const sellerStatsRow = sellerReviewAgg[0];
      const deltaScore = Math.max(
        0,
        Math.min(100, round2(seller.sentimentScore + analysis.sentimentScoreDelta))
      );
      const calculatedSellerScore = sellerStatsRow?.totalReviews
        ? Math.round((Number(sellerStatsRow.avgRating || 0) / 5) * 100)
        : deltaScore;
      const nextScore = Math.max(
        0,
        Math.min(100, round2((deltaScore + calculatedSellerScore) / 2))
      );

      seller.sentimentScore = nextScore;
      seller.aiTrustScore = Math.max(0, Math.min(100, round2((seller.aiTrustScore + nextScore) / 2)));

      const shouldFlag =
        numericRating <= 2 ||
        analysis.isFlaggedAlert ||
        (autoFlagEnabled && nextScore < autoFlagThreshold);

      if (shouldFlag && autoFlagEnabled) {
        seller.isFlagged = true;
        seller.flagReason =
          analysis.alertReason ||
          `AI sentiment score (${nextScore}%) dropped below ${autoFlagThreshold}% threshold`;
        if (seller.storeStatus === 'Active') {
          seller.storeStatus = 'Flagged';
        }
      }

      const sellerNegPref = seller.storeSettings?.alertPrefs?.negativeReviewAlerts !== false;
      const isNegativeAlert = numericRating <= 2 || analysis.isFlaggedAlert;
      const reviewAlerts = [
        {
          recipientRole: 'admin',
          recipientId: null,
          type: 'ai_sentiment',
          title: isNegativeAlert ? 'Vendor Flagged' : 'New Product Review',
          message: isNegativeAlert
            ? `Vendor Flagged: ${seller.storeName || seller.name} — ${analysis.emotionTag} detected (${numericRating}/5) on ${product.title}`
            : `New Review (${numericRating}/5) on ${product.title} by ${seller.storeName || seller.name} — ${analysis.emotionTag}`,
          severity: isNegativeAlert ? 'critical' : 'info',
          targetRoute: isNegativeAlert ? 'vendors' : 'sentiment',
          referenceId: isNegativeAlert ? String(seller._id) : String(review._id),
        },
      ];

      if (!isNegativeAlert || sellerNegPref) {
        reviewAlerts.push({
          recipientRole: 'seller',
          recipientId: seller._id,
          type: 'ai_sentiment',
          title: isNegativeAlert ? 'AI Emotion Alert' : 'New Product Review',
          message: isNegativeAlert
            ? `AI Emotion Alert: ${analysis.emotionTag} buyer feedback (${numericRating}/5) on ${product.title}`
            : `New ${numericRating}/5 review on "${product.title}" — product rating updated to ${product.rating}/5`,
          severity: isNegativeAlert ? 'critical' : 'info',
          targetRoute: isNegativeAlert ? 'overview' : 'payouts',
          referenceId: String(review._id),
        });
      }

      notifyTerminals(reviewAlerts);
      await seller.save();
    }

    const populatedReview = await Review.findById(review._id)
      .populate('customerId', 'name')
      .lean();

    return res.status(201).json({
      success: true,
      message: analysis.isFlaggedAlert
        ? 'Review recorded. AI Sentiment Engine flagged this vendor for quality/frustration review.'
        : 'Review recorded and AI sentiment updated.',
      review: populatedReview || review,
      productStats: {
        productId: String(product._id),
        rating: product.rating,
        reviewCount: product.reviewCount,
      },
      aiAnalysis: analysis,
      sellerSnapshot: seller
        ? {
            _id: seller._id,
            storeName: seller.storeName,
            sentimentScore: seller.sentimentScore,
            aiTrustScore: seller.aiTrustScore,
            storeStatus: seller.storeStatus,
            isFlagged: seller.isFlagged,
            flagReason: seller.flagReason,
          }
        : null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to submit review.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/reviews
 * Public verified customer reviews for storefront social proof.
 */
const getPublicReviews = async (req, res) => {
  try {
    const limit = Math.min(20, Math.max(1, Number(req.query.limit || 6)));
    const reviews = await Review.find({ rating: { $gte: 4 } })
      .populate('customerId', 'name isWhatsAppVerified')
      .populate('productId', 'title category')
      .populate('sellerId', 'storeName name')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load public reviews.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/newsletter
 * Persists a customer newsletter subscription in MongoDB.
 */
const subscribeNewsletter = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, source: 'customer-storefront' } },
      { new: true, upsert: true }
    );

    return res.status(201).json({
      success: true,
      message: 'Subscribed to verified Trusify deal alerts.',
      subscriber,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to subscribe to newsletter.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/account-overview
 * Consolidated buyer account snapshot: profile, orders, returns, reviews, and verified stores.
 */
const getCustomerAccountOverview = async (req, res) => {
  try {
    const customerId = req.user?._id;
    if (!customerId) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const [user, orders, returns, reviews, verifiedStores] = await Promise.all([
      User.findById(customerId)
        .select('-password +issuedPassword')
        .populate('followedStores', 'name storeName storeCode categoryFocus sentimentScore aiTrustScore')
        .lean(),
      MasterOrder.find({ customerId })
        .populate({
          path: 'subOrderIds',
          populate: { path: 'sellerId', select: 'storeName storeCode sentimentScore' },
        })
        .sort({ createdAt: -1 })
        .lean(),
      ReturnRequest.find({ customerId })
        .populate('sellerId', 'storeName name')
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({ customerId })
        .populate('productId', 'title imageUrl price category')
        .populate('sellerId', 'storeName name')
        .sort({ createdAt: -1 })
        .lean(),
      User.find({ role: 'seller', storeStatus: { $in: ['Active', 'Flagged'] } })
        .select('name storeName storeCode categoryFocus sentimentScore aiTrustScore')
        .sort({ aiTrustScore: -1, sentimentScore: -1 })
        .limit(12)
        .lean(),
    ]);

    return res.json({
      success: true,
      user,
      orders,
      returns,
      reviews,
      verifiedStores,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load buyer account overview.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/stores/:sellerId/follow
 * Toggles a verified seller store in the authenticated buyer's followedStores list.
 */
const toggleFollowStore = async (req, res) => {
  try {
    const customerId = req.user?._id;
    const { sellerId } = req.params;
    const user = await User.findById(customerId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Buyer account not found.' });
    }

    const existingList = Array.isArray(user.followedStores) ? user.followedStores : [];
    const exists = existingList.some((id) => String(id) === String(sellerId));
    user.followedStores = exists
      ? existingList.filter((id) => String(id) !== String(sellerId))
      : [...existingList, sellerId];
    await user.save();

    const populated = await User.findById(customerId)
      .select('followedStores')
      .populate('followedStores', 'name storeName storeCode categoryFocus sentimentScore aiTrustScore')
      .lean();

    return res.json({
      success: true,
      following: !exists,
      followedStores: populated?.followedStores || [],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update followed store.',
      error: error.message,
    });
  }
};

module.exports = {
  getProducts,
  getCategories,
  getProductById,
  getPublicReviews,
  subscribeNewsletter,
  checkout,
  getCustomerOrders,
  trackParcel,
  requestReturn,
  submitReview,
  getCustomerAccountOverview,
  toggleFollowStore,
};
