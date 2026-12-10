const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const SubOrder = require('../models/SubOrder');
const MasterOrder = require('../models/MasterOrder');
const Review = require('../models/Review');
const VisitorSession = require('../models/VisitorSession');
const { notifyTerminals } = require('../utils/notifyTerminals');
const Notification = require('../models/Notification');
const { normalizeWhatsAppNumber } = require('../utils/sendWhatsAppOtp');
const { computeLongevityPrediction } = require('../utils/aiInsightsHelper');
const { deleteProductCascade } = require('./databaseCleanupController');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const buildSellerLoyaltyAndReasons = (subOrders = [], visitorSessions = []) => {
  const visitsByUser = new Map();
  for (const vs of visitorSessions) {
    if (!vs.userId) continue;
    const key = String(vs.userId);
    visitsByUser.set(key, (visitsByUser.get(key) || 0) + Number(vs.visitCount || 1));
  }

  const buyerMap = new Map();
  const cancellationMap = new Map();
  const returnMap = new Map();

  for (const sub of subOrders) {
    const custId = sub.customerId?._id ? String(sub.customerId._id) : String(sub.customerId || '');
    const custName = sub.customerId?.name || 'Buyer';
    const custEmail = sub.customerId?.email || '';

    if (custId && sub.status !== 'Cancelled') {
      const existing = buyerMap.get(custId) || {
        customerId: custId,
        customerName: custName,
        customerEmail: custEmail,
        orderCount: 0,
        totalSpent: 0,
        visitCount: visitsByUser.get(custId) || 1,
      };
      existing.orderCount += 1;
      existing.totalSpent = round2(existing.totalSpent + Number(sub.subtotal || 0));
      existing.visitCount = Math.max(existing.visitCount, existing.orderCount);
      buyerMap.set(custId, existing);
    }

    if (sub.status === 'Cancelled' || sub.cancellationReason) {
      const reason = sub.cancellationReason || 'Order Cancelled';
      const category = sub.cancellationCategory || 'Cancellation';
      const key = `${category}::${reason}`;
      const entry = cancellationMap.get(key) || { reason, category, count: 0, amount: 0 };
      entry.count += 1;
      entry.amount = round2(entry.amount + Number(sub.subtotal || 0));
      cancellationMap.set(key, entry);
    }

    if (sub.returnRequested || sub.status === 'Returned') {
      const reason = sub.returnReason || 'Return Requested';
      const category = sub.returnCategory || 'Quality / Sizing';
      const key = `${category}::${reason}`;
      const entry = returnMap.get(key) || { reason, category, count: 0, amount: 0 };
      entry.count += 1;
      entry.amount = round2(entry.amount + Number(sub.subtotal || 0));
      returnMap.set(key, entry);
    }
  }

  const buyersList = Array.from(buyerMap.values()).sort(
    (a, b) => b.orderCount - a.orderCount || b.totalSpent - a.totalSpent
  );
  const totalUniqueBuyers = buyersList.length;
  const repeatBuyersCount = buyersList.filter((b) => b.orderCount > 1 || b.visitCount > 1).length;
  const repeatCustomerRatePct =
    totalUniqueBuyers > 0 ? Math.round((repeatBuyersCount / totalUniqueBuyers) * 100) : 0;
  const totalOrdersFromBuyers = buyersList.reduce((s, b) => s + b.orderCount, 0);
  const totalVisitsFromBuyers = buyersList.reduce((s, b) => s + b.visitCount, 0);

  return {
    loyaltyMetrics: {
      totalUniqueBuyers,
      repeatBuyersCount,
      repeatCustomerRatePct,
      averageOrdersPerBuyer:
        totalUniqueBuyers > 0 ? round2(totalOrdersFromBuyers / totalUniqueBuyers) : 0,
      averageVisitsPerBuyer:
        totalUniqueBuyers > 0 ? round2(totalVisitsFromBuyers / totalUniqueBuyers) : 0,
      topLoyalBuyers: buyersList.slice(0, 5).map((b) => ({
        ...b,
        tier: b.orderCount >= 3 || b.visitCount >= 5 ? 'VIP Loyal' : b.orderCount >= 2 ? 'Repeat' : 'First-Time',
      })),
    },
    cancellationAndReturnInsights: {
      cancellationReasons: Array.from(cancellationMap.values()).sort((a, b) => b.count - a.count),
      returnReasons: Array.from(returnMap.values()).sort((a, b) => b.count - a.count),
    },
  };
};

const enrichProductsWithLongevity = (products = []) =>
  products.map((p) => ({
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

const ALLOWED_DISPATCH_STATUSES = ['Packed', 'Shipped', 'Out for Delivery', 'Delivered'];
const ALLOWED_COURIERS = ['TCS', 'Leopards', 'DHL', 'FedEx'];
const ALLOWED_SETTINGS_COURIERS = ['TCS Express', 'Leopards Courier', 'PostEx', 'DHL'];
const ALLOWED_RADIUS = ['4px', '8px', '12px', '16px', '20px'];
const ALLOWED_THEME_MODES = ['light', 'dark', 'system'];

const DEFAULT_SELLER_PAGE_THEME = Object.freeze({
  sidebarStyleMode: 'light',
  sidebarBg: '#FFFFFF',
  sidebarBorder: '#E2E8F0',
  sidebarAccentColor: '#FF5A1F',
  sidebarActiveSoft: '#FFF7ED',
  navbarBg: '#FFFFFF',
  navbarBorder: '#E2E8F0',
  cardSurface: '#FFFFFF',
  cardBorder: '#E2E8F0',
  canvasBg: '#F8FAFC',
  graphPrimary: '#FF5A1F',
  graphSecondary: '#10B981',
  cornerRadius: '12px',
  themeMode: 'light',
  smoothAnimations: true,
  presetId: 'trusify-classic',
});

const sanitizeColor = (val, fallback) => {
  const s = String(val || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(s) || /^rgba?\([^)]+\)$/i.test(s)) return s;
  return fallback;
};

const normalizeSellerPageTheme = (vendor) => {
  const t = vendor?.sellerPageTheme || {};
  const sidebarStyleMode = t.sidebarStyleMode === 'dark' ? 'dark' : 'light';
  return {
    sidebarStyleMode,
    sidebarBg: sanitizeColor(
      t.sidebarBg,
      sidebarStyleMode === 'dark' ? '#0F172A' : DEFAULT_SELLER_PAGE_THEME.sidebarBg
    ),
    sidebarBorder: sanitizeColor(
      t.sidebarBorder,
      sidebarStyleMode === 'dark' ? '#1E293B' : DEFAULT_SELLER_PAGE_THEME.sidebarBorder
    ),
    sidebarAccentColor: sanitizeColor(
      t.sidebarAccentColor,
      DEFAULT_SELLER_PAGE_THEME.sidebarAccentColor
    ),
    sidebarActiveSoft: sanitizeColor(
      t.sidebarActiveSoft,
      DEFAULT_SELLER_PAGE_THEME.sidebarActiveSoft
    ),
    navbarBg: sanitizeColor(t.navbarBg, DEFAULT_SELLER_PAGE_THEME.navbarBg),
    navbarBorder: sanitizeColor(t.navbarBorder, DEFAULT_SELLER_PAGE_THEME.navbarBorder),
    cardSurface: sanitizeColor(t.cardSurface, DEFAULT_SELLER_PAGE_THEME.cardSurface),
    cardBorder: sanitizeColor(t.cardBorder, DEFAULT_SELLER_PAGE_THEME.cardBorder),
    canvasBg: sanitizeColor(t.canvasBg, DEFAULT_SELLER_PAGE_THEME.canvasBg),
    graphPrimary: sanitizeColor(t.graphPrimary, DEFAULT_SELLER_PAGE_THEME.graphPrimary),
    graphSecondary: sanitizeColor(t.graphSecondary, DEFAULT_SELLER_PAGE_THEME.graphSecondary),
    cornerRadius: ALLOWED_RADIUS.includes(t.cornerRadius)
      ? t.cornerRadius
      : DEFAULT_SELLER_PAGE_THEME.cornerRadius,
    themeMode: ALLOWED_THEME_MODES.includes(t.themeMode)
      ? t.themeMode
      : DEFAULT_SELLER_PAGE_THEME.themeMode,
    smoothAnimations:
      typeof t.smoothAnimations === 'boolean'
        ? t.smoothAnimations
        : DEFAULT_SELLER_PAGE_THEME.smoothAnimations,
    presetId: String(t.presetId || DEFAULT_SELLER_PAGE_THEME.presetId).slice(0, 48),
  };
};

const normalizeStoreSettings = (vendor) => {
  const s = vendor?.storeSettings || {};
  const sidebarBrand =
    String(vendor?.sellerSidebarBrandName || s.brandName || '').trim() || 'Trusify';
  const brandLogo = String(vendor?.sellerBrandLogoUrl || s.brandLogo || '').trim();
  const browserTabTitle = String(vendor?.sellerBrowserTabTitle || '').trim();
  return {
    isStoreOpen: typeof s.isStoreOpen === 'boolean' ? s.isStoreOpen : vendor?.storeStatus !== 'Suspended',
    lowStockThreshold: Number(s.lowStockThreshold ?? 5),
    autoReplyEnabled: Boolean(s.autoReplyEnabled),
    returnPolicyDays: s.returnPolicyDays === 7 ? 7 : 14,
    defaultCourier: ALLOWED_SETTINGS_COURIERS.includes(s.defaultCourier)
      ? s.defaultCourier
      : 'TCS Express',
    storeDescription: s.storeDescription || '',
    pickupAddress: s.pickupAddress || '',
    brandName: sidebarBrand,
    brandLogo,
    sellerSidebarBrandName: sidebarBrand,
    sellerBrowserTabTitle: browserTabTitle,
    sellerBrandLogoUrl: brandLogo,
    alertPrefs: {
      newSubOrderAlerts: s.alertPrefs?.newSubOrderAlerts !== false,
      lowStockAlerts: s.alertPrefs?.lowStockAlerts !== false,
      negativeReviewAlerts: s.alertPrefs?.negativeReviewAlerts !== false,
    },
  };
};

const syncSellerLowStockNotifications = async (vendor, products) => {
  if (!vendor?._id || !Array.isArray(products) || products.length === 0) return;
  const settings = normalizeStoreSettings(vendor);
  if (!settings.alertPrefs.lowStockAlerts) return;

  const threshold = settings.lowStockThreshold;
  const lowStockProducts = products.filter(
    (p) => p.isActive !== false && Number(p.stock) <= threshold
  );
  if (lowStockProducts.length === 0) return;

  const existingUnread = await Notification.find({
    recipientRole: 'seller',
    recipientId: vendor._id,
    type: 'low_stock',
    isRead: false,
  })
    .select('metadata.productId')
    .lean();

  const existingProductIds = new Set(
    existingUnread.map((n) => String(n.metadata?.productId || ''))
  );

  const toCreate = lowStockProducts
    .filter((p) => !existingProductIds.has(String(p._id)))
    .map((p) => ({
      recipientRole: 'seller',
      recipientId: vendor._id,
      type: 'low_stock',
      title: `Low Stock: ${p.title}`,
      message: `Low Stock: ${p.title} has only ${p.stock} unit(s) left (threshold ≤ ${threshold}).`,
      severity: Number(p.stock) === 0 ? 'critical' : 'warning',
      linkTarget: {
        page: 'products',
        vendorId: vendor._id,
      },
      metadata: {
        productId: String(p._id),
        sku: p.sku || '',
        stock: Number(p.stock),
      },
    }));

  if (toCreate.length > 0) {
    await Notification.insertMany(toCreate).catch(() => {});
  }
};

/**
 * GET /api/seller/session/bootstrap/:vendorId
 * Bootstraps the Seller Terminal for a specific vendor (direct login or Admin launch).
 */
const bootstrapSellerTerminal = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }

    if (
      req.user.role !== 'admin' &&
      req.user._id.toString() !== vendorId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another vendor terminal.',
      });
    }

    const vendor = await User.findById(vendorId)
      .select('-password +issuedPassword')
      .lean();
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    const sellerObjectId = new mongoose.Types.ObjectId(vendorId);

    const [financialAgg, products, subOrders, reviews] = await Promise.all([
      SubOrder.aggregate([
        {
          $match: {
            sellerId: sellerObjectId,
            status: { $ne: 'Cancelled' },
          },
        },
        {
          $group: {
            _id: null,
            grossSales: { $sum: '$subtotal' },
            commissionDeducted: { $sum: '$commissionDeducted' },
            totalNetEarnings: { $sum: '$sellerNetEarning' },
            netBalanceOwed: {
              $sum: {
                $cond: [{ $eq: ['$payoutStatus', 'Pending'] }, '$sellerNetEarning', 0],
              },
            },
            settledPayouts: {
              $sum: {
                $cond: [{ $eq: ['$payoutStatus', 'Settled'] }, '$sellerNetEarning', 0],
              },
            },
            totalSubOrders: { $sum: 1 },
            pendingOrders: {
              $sum: {
                $cond: [{ $in: ['$status', ['Pending', 'Packed']] }, 1, 0],
              },
            },
          },
        },
      ]),
      Product.find({ sellerId: sellerObjectId }).sort({ createdAt: -1 }).lean(),
      SubOrder.find({ sellerId: sellerObjectId })
        .populate('customerId', 'name email')
        .populate('masterOrderId', 'orderNumber paymentMethod shippingAddress createdAt')
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({ sellerId: sellerObjectId })
        .populate('productId', 'title sku')
        .populate('customerId', 'name')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const summary = financialAgg[0] || {
      grossSales: 0,
      commissionDeducted: 0,
      totalNetEarnings: 0,
      netBalanceOwed: 0,
      settledPayouts: 0,
      totalSubOrders: 0,
      pendingOrders: 0,
    };

    const storeCode =
      vendor.storeCode || `STR-${String(vendor._id).slice(-5).toUpperCase()}`;
    const loginCount = typeof vendor.loginCount === 'number' && vendor.loginCount > 0 ? vendor.loginCount : 1;
    const storeSettings = normalizeStoreSettings(vendor);
    const sellerPageTheme = normalizeSellerPageTheme(vendor);
    const enrichedProducts = enrichProductsWithLongevity(products);
    const customerIds = [
      ...new Set(
        subOrders
          .map((s) => (s.customerId?._id ? s.customerId._id : s.customerId))
          .filter(Boolean)
      ),
    ];
    const visitorSessions = customerIds.length
      ? await VisitorSession.find({ userId: { $in: customerIds } }).lean()
      : [];
    const { loyaltyMetrics, cancellationAndReturnInsights } = buildSellerLoyaltyAndReasons(
      subOrders,
      visitorSessions
    );

    await syncSellerLowStockNotifications(vendor, enrichedProducts).catch(() => {});

    return res.json({
      success: true,
      launchedByAdmin: Boolean(req.launchedByAdmin),
      vendor: {
        _id: vendor._id,
        name: vendor.name,
        email: vendor.email,
        phone: vendor.phone || '',
        whatsappNumber: vendor.whatsappNumber || vendor.phone || '',
        isWhatsAppVerified: Boolean(vendor.isWhatsAppVerified),
        last2FaVerifiedAt: vendor.last2FaVerifiedAt || null,
        address: vendor.address || { street: '', city: 'Lahore', postalCode: '', country: 'Pakistan' },
        storeName: vendor.storeName || vendor.name,
        storeCode,
        vendorUserId:
          vendor.vendorUserId || `VND-${String(vendor._id).slice(-4).toUpperCase()}`,
        issuedPassword: vendor.issuedPassword || '',
        passwordLastResetAt: vendor.passwordLastResetAt || null,
        passwordResetBy: vendor.passwordResetBy || null,
        categoryFocus: vendor.categoryFocus || '',
        storeStatus: vendor.storeStatus || 'Pending',
        isFlagged: Boolean(vendor.isFlagged),
        flagReason: vendor.flagReason || '',
        sentimentScore: reviews.length > 0 ? (vendor.sentimentScore ?? 0) : 0,
        aiTrustScore: reviews.length > 0 ? (vendor.aiTrustScore ?? 0) : 0,
        commissionRate: vendor.commissionRate ?? 0.1,
        payoutMethod: vendor.payoutMethod || 'Not configured',
        loginCount,
        isFirstLogin: loginCount === 1,
        sellerBrowserTabTitle: storeSettings.sellerBrowserTabTitle,
        sellerSidebarBrandName: storeSettings.sellerSidebarBrandName,
        sellerBrandLogoUrl: storeSettings.sellerBrandLogoUrl,
        storeSettings,
        sellerPageTheme,
      },
      kpis: {
        grossSales: round2(summary.grossSales),
        commissionDeducted: round2(summary.commissionDeducted),
        netBalanceOwed: round2(summary.netBalanceOwed),
        totalNetEarnings: round2(summary.totalNetEarnings),
        settledPayouts: round2(summary.settledPayouts),
        totalSubOrders: summary.totalSubOrders,
        pendingOrders: summary.pendingOrders,
        commissionRatePct: round2((vendor.commissionRate ?? 0.1) * 100),
      },
      loyaltyMetrics,
      cancellationAndReturnInsights,
      products: enrichedProducts,
      subOrders,
      reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to bootstrap seller terminal.',
      error: error.message,
    });
  }
};

/**
 * POST /api/seller/return-to-admin
 * Logs a two-way return/sync event and returns the target Admin Console URL.
 */
const returnToAdminConsole = async (req, res) => {
  try {
    const syncedAt = new Date().toISOString();
    console.log(
      `[Seller -> Admin] Synced vendor ${req.user?._id} (launchedByAdmin=${Boolean(
        req.launchedByAdmin
      )}) at ${syncedAt}`
    );

    return res.json({
      success: true,
      message: 'Seller state synced with Admin Console.',
      adminUrl: (
        process.env.ADMIN_TERMINAL_URL ||
        (process.env.VERCEL
          ? 'https://trusify-admin.vercel.app'
          : 'http://localhost:3001')
      ).replace(/\/+$/, ''),
      syncedAt,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to sync return to Admin Console.',
      error: error.message,
    });
  }
};

/**
 * GET /api/seller/:sellerId/dashboard
 * Aggregates SubOrder records for transparent KPIs:
 * grossSales, commissionDeducted, netBalanceOwed, sentiment alerts & products.
 */
const getDashboard = async (req, res) => {
  try {
    const sellerId = req.params.sellerId;
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ success: false, message: 'Invalid sellerId format.' });
    }

    if (req.user.role !== 'admin' && req.user._id.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another vendor dashboard.',
      });
    }

    const seller = await User.findById(sellerId).select('-password').lean();
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller not found.' });
    }

    const sellerObjectId = new mongoose.Types.ObjectId(sellerId);

    const [financialAgg, statusAgg, products, flaggedReviews, totalReviewCount, recentSubOrders] =
      await Promise.all([
        SubOrder.aggregate([
          {
            $match: {
              sellerId: sellerObjectId,
              status: { $ne: 'Cancelled' },
            },
          },
          {
            $group: {
              _id: null,
              grossSales: { $sum: '$subtotal' },
              commissionDeducted: { $sum: '$commissionDeducted' },
              totalNetEarnings: { $sum: '$sellerNetEarning' },
              netBalanceOwed: {
                $sum: {
                  $cond: [{ $eq: ['$payoutStatus', 'Pending'] }, '$sellerNetEarning', 0],
                },
              },
              settledPayouts: {
                $sum: {
                  $cond: [{ $eq: ['$payoutStatus', 'Settled'] }, '$sellerNetEarning', 0],
                },
              },
              totalSubOrders: { $sum: 1 },
            },
          },
        ]),
        SubOrder.aggregate([
          { $match: { sellerId: sellerObjectId } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Product.find({ sellerId: sellerObjectId }).sort({ createdAt: -1 }).lean(),
        Review.find({ sellerId: sellerObjectId, isFlaggedAlert: true })
          .populate('productId', 'title sku')
          .populate('customerId', 'name')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean(),
        Review.countDocuments({ sellerId: sellerObjectId }),
        SubOrder.find({ sellerId: sellerObjectId })
          .populate('customerId', 'name email')
          .sort({ createdAt: -1 })
          .limit(15)
          .lean(),
      ]);

    const summary = financialAgg[0] || {
      grossSales: 0,
      commissionDeducted: 0,
      totalNetEarnings: 0,
      netBalanceOwed: 0,
      settledPayouts: 0,
      totalSubOrders: 0,
    };

    const statusBreakdown = statusAgg.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const allSellerSubs = await SubOrder.find({ sellerId: sellerObjectId })
      .populate('customerId', 'name email')
      .lean();
    const customerIds = [
      ...new Set(
        allSellerSubs
          .map((s) => (s.customerId?._id ? s.customerId._id : s.customerId))
          .filter(Boolean)
      ),
    ];
    const visitorSessions = customerIds.length
      ? await VisitorSession.find({ userId: { $in: customerIds } }).lean()
      : [];
    const { loyaltyMetrics, cancellationAndReturnInsights } = buildSellerLoyaltyAndReasons(
      allSellerSubs,
      visitorSessions
    );

    return res.json({
      success: true,
      seller: {
        _id: seller._id,
        name: seller.name,
        email: seller.email,
        storeName: seller.storeName,
        storeCode: seller.storeCode,
        storeStatus: seller.storeStatus,
        isFlagged: seller.isFlagged,
        flagReason: seller.flagReason,
        sentimentScore: totalReviewCount > 0 ? (seller.sentimentScore ?? 0) : 0,
        aiTrustScore: totalReviewCount > 0 ? (seller.aiTrustScore ?? 0) : 0,
        commissionRate: seller.commissionRate,
        payoutMethod: seller.payoutMethod,
      },
      kpis: {
        grossSales: round2(summary.grossSales),
        commissionDeducted: round2(summary.commissionDeducted),
        netBalanceOwed: round2(summary.netBalanceOwed),
        totalNetEarnings: round2(summary.totalNetEarnings),
        settledPayouts: round2(summary.settledPayouts),
        totalSubOrders: summary.totalSubOrders,
        commissionRatePct: round2((seller.commissionRate || 0.1) * 100),
      },
      loyaltyMetrics,
      cancellationAndReturnInsights,
      statusBreakdown,
      flaggedAlerts: flaggedReviews,
      products: enrichProductsWithLongevity(products),
      recentSubOrders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load seller dashboard.',
      error: error.message,
    });
  }
};

/**
 * GET /api/seller/:sellerId/orders
 * Lists all SubOrders assigned to this vendor.
 */
const getSellerOrders = async (req, res) => {
  try {
    const { sellerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ success: false, message: 'Invalid sellerId format.' });
    }
    if (req.user.role !== 'admin' && req.user._id.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another vendor orders.',
      });
    }

    const orders = await SubOrder.find({ sellerId })
      .populate('customerId', 'name email phone')
      .populate('masterOrderId', 'orderNumber paymentMethod shippingAddress createdAt')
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
      message: 'Failed to retrieve seller orders.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/seller/orders/:subOrderId/dispatch
 * Updates SubOrder status & courierName (TCS, Leopards, DHL, FedEx) and appends timeline entry
 * so the customer's /api/customer/track/:trackingNumber endpoint reflects it immediately.
 */
const dispatchSubOrder = async (req, res) => {
  try {
    const { status, courierName, location, note } = req.body;

    if (!status || !ALLOWED_DISPATCH_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${ALLOWED_DISPATCH_STATUSES.join(', ')}.`,
      });
    }

    const subOrder = mongoose.Types.ObjectId.isValid(req.params.subOrderId)
      ? await SubOrder.findById(req.params.subOrderId)
      : await SubOrder.findOne({ trackingNumber: String(req.params.subOrderId).toUpperCase() });
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    if (
      req.user &&
      req.user.role === 'seller' &&
      subOrder.sellerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only dispatch your own sub-orders.',
      });
    }

    if (courierName) {
      if (!ALLOWED_COURIERS.includes(courierName)) {
        return res.status(400).json({
          success: false,
          message: `Invalid courierName. Allowed values: ${ALLOWED_COURIERS.join(', ')}.`,
        });
      }
      subOrder.courierName = courierName;
    } else if (subOrder.courierName === 'Pending Assignment') {
      subOrder.courierName = 'TCS';
    }

    subOrder.status = status;
    subOrder.timeline.push({
      status,
      courierName: subOrder.courierName,
      location:
        location ||
        (status === 'Packed'
          ? 'Vendor Warehouse'
          : status === 'Shipped'
          ? `${subOrder.courierName} Origin Hub`
          : status === 'Out for Delivery'
          ? 'Destination City Hub'
          : 'Customer Doorstep'),
      note: note || `Package marked as ${status} via ${subOrder.courierName}`,
      timestamp: new Date(),
    });

    await subOrder.save();

    // Sync overallStatus on parent MasterOrder
    const siblingSubOrders = await SubOrder.find({ masterOrderId: subOrder.masterOrderId }).lean();
    const allDelivered = siblingSubOrders.every((s) => s.status === 'Delivered');
    const anyInTransit = siblingSubOrders.some((s) =>
      ['Packed', 'Shipped', 'Out for Delivery', 'Delivered'].includes(s.status)
    );

    await MasterOrder.findByIdAndUpdate(subOrder.masterOrderId, {
      overallStatus: allDelivered ? 'Delivered' : anyInTransit ? 'Partially Shipped' : 'Processing',
      ...(allDelivered ? { paymentStatus: 'Paid' } : {}),
    });

    notifyTerminals([
      {
        recipientRole: 'customer',
        recipientId: subOrder.customerId,
        type: 'dispatch',
        title: `Parcel ${status}`,
        message: `Your parcel (${subOrder.trackingNumber}) is ${status} via ${subOrder.courierName}`,
        severity: status === 'Delivered' ? 'success' : 'info',
        targetRoute: 'tracking',
        referenceId: subOrder.trackingNumber,
      },
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'dispatch',
        title: 'Sub-Order Dispatched by Vendor',
        message: `Sub-Order ${subOrder.trackingNumber} marked as ${status} via ${subOrder.courierName} by ${subOrder.sellerName}`,
        severity: 'info',
        targetRoute: 'overview',
        referenceId: subOrder.trackingNumber,
      },
    ]);

    return res.json({
      success: true,
      message: `Sub-order ${subOrder.trackingNumber} updated to '${status}' (${subOrder.courierName}).`,
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch sub-order.',
      error: error.message,
    });
  }
};

/**
 * GET /api/seller/:sellerId/products
 */
const getSellerProducts = async (req, res) => {
  try {
    const { sellerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ success: false, message: 'Invalid sellerId format.' });
    }
    if (req.user.role !== 'admin' && req.user._id.toString() !== sellerId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another vendor products.',
      });
    }

    const products = await Product.find({ sellerId })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch seller products.',
      error: error.message,
    });
  }
};

/**
 * POST /api/seller/products
 */
const createProduct = async (req, res) => {
  try {
    const sellerId =
      req.params.vendorId ||
      (req.user?.role === 'seller' ? req.user._id : req.body.sellerId);
    if (!sellerId) {
      return res.status(400).json({
        success: false,
        message: 'sellerId is required.',
      });
    }

    if (
      req.user?.role === 'seller' &&
      req.params.vendorId &&
      req.params.vendorId !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only create products for your own store.',
      });
    }

    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller account not found.' });
    }

    const {
      title,
      description,
      category,
      subCategory,
      price,
      originalPrice,
      discountPercent,
      stock,
      sku,
      imageUrl,
      images,
      isFlashSale,
      demandPrediction,
    } = req.body;

    if (!title || !category || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'title, category, and price are required.',
      });
    }

    const cleanCategoryInput = String(category).trim().replace(/\s+/g, ' ');
    const matchedExistingCategory = await Product.findOne({
      category: new RegExp(`^${cleanCategoryInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .select('category')
      .lean();
    const canonicalCategory = matchedExistingCategory?.category || cleanCategoryInput;

    const parsedDiscount =
      discountPercent !== undefined ? Math.min(95, Math.max(0, Number(discountPercent) || 0)) : 0;
    const hasOriginalPrice = originalPrice !== undefined && Number(originalPrice) > 0;
    let computedOriginal;
    let computedPrice;
    let computedDiscount;

    if (hasOriginalPrice) {
      computedOriginal = round2(originalPrice);
      if (discountPercent !== undefined) {
        computedDiscount = parsedDiscount;
        computedPrice =
          parsedDiscount > 0
            ? round2(computedOriginal * (1 - parsedDiscount / 100))
            : round2(price);
      } else {
        computedPrice = round2(price);
        if (computedOriginal < computedPrice) computedOriginal = computedPrice;
        computedDiscount =
          computedOriginal > computedPrice
            ? Math.round(((computedOriginal - computedPrice) / computedOriginal) * 100)
            : 0;
      }
    } else {
      computedOriginal = round2(price);
      computedDiscount = parsedDiscount;
      computedPrice =
        parsedDiscount > 0
          ? round2(computedOriginal * (1 - parsedDiscount / 100))
          : computedOriginal;
    }

    const DEFAULT_PRODUCT_IMAGE =
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80';
    const rawImagesList = Array.isArray(images)
      ? images.map((img) => String(img || '').trim()).filter(Boolean)
      : [];
    const cleanPrimaryInput = String(imageUrl || '').trim();
    const mergedImages = [];
    if (cleanPrimaryInput && !rawImagesList.includes(cleanPrimaryInput)) {
      mergedImages.push(cleanPrimaryInput);
    }
    for (const img of rawImagesList) {
      if (!mergedImages.includes(img)) mergedImages.push(img);
      if (mergedImages.length >= 10) break;
    }
    const finalPrimaryImage = mergedImages[0] || DEFAULT_PRODUCT_IMAGE;
    const finalImages = mergedImages.length > 0 ? mergedImages : [finalPrimaryImage];

    const product = await Product.create({
      sellerId: seller._id,
      sellerName: seller.storeName || seller.name,
      sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
      title: title.trim(),
      description: description || '',
      category: canonicalCategory,
      subCategory: subCategory || '',
      price: computedPrice,
      originalPrice: computedOriginal,
      discountPercent: computedDiscount,
      stock: Number(stock ?? 20),
      isActive: true,
      imageUrl: finalPrimaryImage,
      images: finalImages,
      isFlashSale: Boolean(isFlashSale),
      demandPrediction: demandPrediction || {
        predictedNext30Days: 30,
        confidenceScore: 89,
        trend: isFlashSale ? 'Surging' : 'Steady',
        recommendedRestock: 15,
      },
      longevityPrediction: computeLongevityPrediction({
        category: canonicalCategory,
        price: computedPrice,
        rating: 4.8,
        isFlashSale: Boolean(isFlashSale),
        soldCount: 0,
      }),
    });

    await syncSellerLowStockNotifications(seller, [product]).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A product with this SKU already exists. Please use a unique SKU.',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to create product.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/seller/products/:productId
 */
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (
      req.user &&
      req.user.role === 'seller' &&
      product.sellerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only update your own products.',
      });
    }

    const updatableFields = [
      'title',
      'description',
      'category',
      'subCategory',
      'stock',
      'sku',
      'imageUrl',
      'isFlashSale',
      'isActive',
      'demandPrediction',
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    const hasPriceUpdate = req.body.price !== undefined;
    const hasOriginalUpdate = req.body.originalPrice !== undefined;
    const hasDiscountUpdate = req.body.discountPercent !== undefined;

    if (hasPriceUpdate || hasOriginalUpdate || hasDiscountUpdate) {
      const nextDiscount = hasDiscountUpdate
        ? Math.min(95, Math.max(0, Number(req.body.discountPercent) || 0))
        : Math.min(95, Math.max(0, Number(product.discountPercent) || 0));

      if (hasOriginalUpdate && Number(req.body.originalPrice) > 0) {
        const nextOriginal = round2(req.body.originalPrice);
        if (hasPriceUpdate && !hasDiscountUpdate) {
          const nextPrice = round2(req.body.price);
          product.price = nextPrice;
          product.originalPrice = Math.max(nextPrice, nextOriginal);
          product.discountPercent =
            product.originalPrice > product.price
              ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
              : 0;
        } else {
          product.originalPrice = nextOriginal;
          product.discountPercent = nextDiscount;
          product.price =
            nextDiscount > 0 ? round2(nextOriginal * (1 - nextDiscount / 100)) : nextOriginal;
        }
      } else {
        const baseOriginal = hasPriceUpdate
          ? round2(req.body.price)
          : product.originalPrice > product.price
          ? round2(product.originalPrice)
          : round2(product.price);
        product.originalPrice = baseOriginal;
        product.discountPercent = nextDiscount;
        product.price =
          nextDiscount > 0 ? round2(baseOriginal * (1 - nextDiscount / 100)) : baseOriginal;
      }
    }

    if (Array.isArray(req.body.images)) {
      const cleanedImages = [];
      for (const img of req.body.images) {
        const clean = String(img || '').trim();
        if (clean && !cleanedImages.includes(clean)) cleanedImages.push(clean);
        if (cleanedImages.length >= 10) break;
      }
      if (cleanedImages.length > 0) {
        product.images = cleanedImages;
        product.imageUrl = cleanedImages[0];
      }
    } else if (req.body.imageUrl !== undefined) {
      const cleanUrl = String(req.body.imageUrl || '').trim();
      if (cleanUrl) {
        product.imageUrl = cleanUrl;
        const existing = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
        product.images = [cleanUrl, ...existing.filter((u) => u !== cleanUrl)].slice(0, 10);
      }
    }

    await product.save();

    const sellerDoc = await User.findById(product.sellerId).select('-password').lean();
    if (sellerDoc) {
      await syncSellerLowStockNotifications(sellerDoc, [product]).catch(() => {});
    }

    return res.json({
      success: true,
      message: 'Product updated successfully.',
      product,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update product.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/seller/products/:productId
 */
const deleteProduct = async (req, res) => deleteProductCascade(req, res);

/**
 * GET /api/seller/:vendorId/settings
 * Returns strictly seller-scoped store settings from the vendor's MongoDB User document.
 */
const getSellerSettings = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }
    if (req.user.role !== 'admin' && req.user._id.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only view your own store settings.',
      });
    }

    const vendor = await User.findById(vendorId)
      .select('-password +issuedPassword')
      .lean();
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller not found.' });
    }

    return res.json({
      success: true,
      settings: {
        storeName: vendor.storeName || vendor.name || '',
        ...normalizeStoreSettings(vendor),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load seller settings.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/seller/:vendorId/settings
 * Updates strictly seller-scoped store configuration in MongoDB.
 */
const updateSellerSettings = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }
    if (req.user.role !== 'admin' && req.user._id.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only update your own store settings.',
      });
    }

    const vendor = await User.findById(vendorId).select('-password');
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller not found.' });
    }

    const {
      storeName,
      storeDescription,
      pickupAddress,
      brandName,
      brandLogo,
      sellerSidebarBrandName,
      sellerBrowserTabTitle,
      sellerBrandLogoUrl,
      isStoreOpen,
      lowStockThreshold,
      defaultCourier,
      returnPolicyDays,
      autoReplyEnabled,
      alertPrefs,
    } = req.body || {};

    if (storeName !== undefined && String(storeName).trim()) {
      vendor.storeName = String(storeName).trim();
    }

    const resolvedBrandNameInput =
      sellerSidebarBrandName !== undefined ? sellerSidebarBrandName : brandName;
    const resolvedBrandLogoInput =
      sellerBrandLogoUrl !== undefined ? sellerBrandLogoUrl : brandLogo;

    if (resolvedBrandNameInput !== undefined) {
      vendor.sellerSidebarBrandName = String(resolvedBrandNameInput).trim();
    }
    if (sellerBrowserTabTitle !== undefined) {
      vendor.sellerBrowserTabTitle = String(sellerBrowserTabTitle).trim();
    }
    if (resolvedBrandLogoInput !== undefined) {
      vendor.sellerBrandLogoUrl = String(resolvedBrandLogoInput).trim().slice(0, 350000);
    }

    const currentSettings = normalizeStoreSettings(vendor);
    const nextSettings = {
      ...currentSettings,
      ...(typeof isStoreOpen === 'boolean' ? { isStoreOpen } : {}),
      ...(storeDescription !== undefined ? { storeDescription: String(storeDescription).trim() } : {}),
      ...(pickupAddress !== undefined ? { pickupAddress: String(pickupAddress).trim() } : {}),
      ...(resolvedBrandNameInput !== undefined
        ? {
            brandName: String(resolvedBrandNameInput).trim() || 'Trusify',
            sellerSidebarBrandName: String(resolvedBrandNameInput).trim() || 'Trusify',
          }
        : {}),
      ...(sellerBrowserTabTitle !== undefined
        ? { sellerBrowserTabTitle: String(sellerBrowserTabTitle).trim() }
        : {}),
      ...(resolvedBrandLogoInput !== undefined
        ? {
            brandLogo: String(resolvedBrandLogoInput).trim().slice(0, 350000),
            sellerBrandLogoUrl: String(resolvedBrandLogoInput).trim().slice(0, 350000),
          }
        : {}),
      ...(typeof autoReplyEnabled === 'boolean' ? { autoReplyEnabled } : {}),
      ...(lowStockThreshold !== undefined
        ? { lowStockThreshold: Math.min(100, Math.max(1, Number(lowStockThreshold) || 5)) }
        : {}),
      ...(defaultCourier && ALLOWED_SETTINGS_COURIERS.includes(defaultCourier)
        ? { defaultCourier }
        : {}),
      ...(returnPolicyDays !== undefined
        ? { returnPolicyDays: Number(returnPolicyDays) === 7 ? 7 : 14 }
        : {}),
      alertPrefs: {
        ...currentSettings.alertPrefs,
        ...(alertPrefs && typeof alertPrefs === 'object'
          ? {
              ...(typeof alertPrefs.newSubOrderAlerts === 'boolean'
                ? { newSubOrderAlerts: alertPrefs.newSubOrderAlerts }
                : {}),
              ...(typeof alertPrefs.lowStockAlerts === 'boolean'
                ? { lowStockAlerts: alertPrefs.lowStockAlerts }
                : {}),
              ...(typeof alertPrefs.negativeReviewAlerts === 'boolean'
                ? { negativeReviewAlerts: alertPrefs.negativeReviewAlerts }
                : {}),
            }
          : {}),
      },
    };

    vendor.storeSettings = nextSettings;
    await vendor.save();

    const products = await Product.find({ sellerId: vendor._id }).lean();
    await syncSellerLowStockNotifications(vendor, products).catch(() => {});

    return res.json({
      success: true,
      message: 'Store settings saved successfully.',
      settings: {
        storeName: vendor.storeName || vendor.name || '',
        ...normalizeStoreSettings(vendor),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update seller settings.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/seller/:vendorId/profile
 * Updates seller personal/owner & store identity fields in MongoDB.
 */
const updateSellerProfile = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }
    if (req.user.role !== 'admin' && req.user._id.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only update your own profile.',
      });
    }

    const vendor = await User.findById(vendorId).select('-password');
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller not found.' });
    }

    const { name, phone, whatsappNumber, storeName, categoryFocus, payoutMethod, address } = req.body || {};

    if (name !== undefined && String(name).trim()) {
      vendor.name = String(name).trim();
    }
    if (phone !== undefined) {
      vendor.phone = String(phone).trim();
    }
    if (whatsappNumber !== undefined) {
      const cleanedWa = String(whatsappNumber).trim();
      if (!cleanedWa) {
        vendor.whatsappNumber = '';
      } else {
        const normalizedWa = normalizeWhatsAppNumber(cleanedWa);
        const digitsOnly = normalizedWa.replace(/\D/g, '');
        if (digitsOnly.length < 9 || digitsOnly.length > 15) {
          return res.status(400).json({
            success: false,
            message: 'Please enter a valid WhatsApp 2FA number (e.g. +92 300 1234567).',
          });
        }
        if (normalizedWa !== vendor.whatsappNumber) {
          vendor.whatsappNumber = normalizedWa;
          if (!vendor.phone) {
            vendor.phone = normalizedWa;
          }
        }
      }
    }
    if (storeName !== undefined && String(storeName).trim()) {
      vendor.storeName = String(storeName).trim();
    }
    if (categoryFocus !== undefined) {
      vendor.categoryFocus = String(categoryFocus).trim();
    }
    if (payoutMethod !== undefined && String(payoutMethod).trim()) {
      vendor.payoutMethod = String(payoutMethod).trim();
    }
    if (address && typeof address === 'object') {
      vendor.address = {
        street: address.street !== undefined ? String(address.street).trim() : vendor.address?.street || '',
        city: address.city !== undefined ? String(address.city).trim() : vendor.address?.city || '',
        postalCode:
          address.postalCode !== undefined
            ? String(address.postalCode).trim()
            : vendor.address?.postalCode || '',
        country:
          address.country !== undefined
            ? String(address.country).trim()
            : vendor.address?.country || 'Pakistan',
      };
    }

    await vendor.save();

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'vendor_kyc',
        title: 'Vendor Profile Updated',
        message: `${vendor.storeName || vendor.name} (${vendor.email}) updated their Seller Profile details.`,
        severity: 'info',
        targetRoute: 'vendors',
        referenceId: String(vendor._id),
      },
    ]);

    return res.json({
      success: true,
      message: 'Seller profile updated successfully.',
      vendor: {
        _id: vendor._id,
        name: vendor.name,
        email: vendor.email,
        phone: vendor.phone || '',
        whatsappNumber: vendor.whatsappNumber || vendor.phone || '',
        isWhatsAppVerified: Boolean(vendor.isWhatsAppVerified),
        last2FaVerifiedAt: vendor.last2FaVerifiedAt || null,
        address: vendor.address,
        storeName: vendor.storeName || vendor.name,
        storeCode: vendor.storeCode || `STR-${String(vendor._id).slice(-5).toUpperCase()}`,
        categoryFocus: vendor.categoryFocus || '',
        payoutMethod: vendor.payoutMethod || 'Not configured',
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update seller profile.',
      error: error.message,
    });
  }
};

/**
 * Shared vendor lookup & isolation guard for per-seller Page & Theme routes.
 */
const loadAuthorizedVendorForTheme = async (req, res) => {
  const { vendorId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(vendorId)) {
    res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    return null;
  }
  if (req.user.role !== 'admin' && req.user._id.toString() !== vendorId) {
    res.status(403).json({
      success: false,
      message: 'Forbidden: You can only manage your own Seller Page & Theme settings.',
    });
    return null;
  }
  const vendor = await User.findById(vendorId).select('-password');
  if (!vendor || vendor.role !== 'seller') {
    res.status(404).json({ success: false, message: 'Seller not found.' });
    return null;
  }
  return vendor;
};

/**
 * GET /api/seller/:vendorId/theme
 * Returns per-vendor isolated Seller Page & Theme configuration.
 */
const getSellerPageTheme = async (req, res) => {
  try {
    const vendor = await loadAuthorizedVendorForTheme(req, res);
    if (!vendor) return;
    return res.json({
      success: true,
      vendorId: vendor._id,
      theme: normalizeSellerPageTheme(vendor),
      defaults: DEFAULT_SELLER_PAGE_THEME,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load seller page theme.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/seller/:vendorId/theme
 * Persists custom page & theme configuration onto that seller's User document only.
 */
const updateSellerPageTheme = async (req, res) => {
  try {
    const vendor = await loadAuthorizedVendorForTheme(req, res);
    if (!vendor) return;

    const current = normalizeSellerPageTheme(vendor);
    const body = req.body || {};
    const merged = normalizeSellerPageTheme({
      sellerPageTheme: {
        ...current,
        ...(body.sidebarStyleMode !== undefined ? { sidebarStyleMode: body.sidebarStyleMode } : {}),
        ...(body.sidebarBg !== undefined ? { sidebarBg: body.sidebarBg } : {}),
        ...(body.sidebarBorder !== undefined ? { sidebarBorder: body.sidebarBorder } : {}),
        ...(body.sidebarAccentColor !== undefined ? { sidebarAccentColor: body.sidebarAccentColor } : {}),
        ...(body.sidebarActiveSoft !== undefined ? { sidebarActiveSoft: body.sidebarActiveSoft } : {}),
        ...(body.navbarBg !== undefined ? { navbarBg: body.navbarBg } : {}),
        ...(body.navbarBorder !== undefined ? { navbarBorder: body.navbarBorder } : {}),
        ...(body.cardSurface !== undefined ? { cardSurface: body.cardSurface } : {}),
        ...(body.cardBorder !== undefined ? { cardBorder: body.cardBorder } : {}),
        ...(body.canvasBg !== undefined ? { canvasBg: body.canvasBg } : {}),
        ...(body.graphPrimary !== undefined ? { graphPrimary: body.graphPrimary } : {}),
        ...(body.graphSecondary !== undefined ? { graphSecondary: body.graphSecondary } : {}),
        ...(body.cornerRadius !== undefined ? { cornerRadius: body.cornerRadius } : {}),
        ...(body.themeMode !== undefined ? { themeMode: body.themeMode } : {}),
        ...(body.smoothAnimations !== undefined ? { smoothAnimations: body.smoothAnimations } : {}),
        ...(body.presetId !== undefined ? { presetId: body.presetId } : {}),
      },
    });

    vendor.sellerPageTheme = merged;
    await vendor.save();

    return res.json({
      success: true,
      message: 'Seller workspace theme saved.',
      vendorId: vendor._id,
      theme: normalizeSellerPageTheme(vendor),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save seller page theme.',
      error: error.message,
    });
  }
};

/**
 * POST /api/seller/:vendorId/theme/reset
 * Resets only this seller's theme cleanly back to original Trusify Light Orange defaults.
 */
const resetSellerPageTheme = async (req, res) => {
  try {
    const vendor = await loadAuthorizedVendorForTheme(req, res);
    if (!vendor) return;

    vendor.sellerPageTheme = { ...DEFAULT_SELLER_PAGE_THEME };
    await vendor.save();

    return res.json({
      success: true,
      message: 'Workspace theme reset to Trusify Classic Light Orange defaults.',
      vendorId: vendor._id,
      theme: { ...DEFAULT_SELLER_PAGE_THEME },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reset seller page theme.',
      error: error.message,
    });
  }
};

module.exports = {
  bootstrapSellerTerminal,
  returnToAdminConsole,
  getDashboard,
  getSellerOrders,
  dispatchSubOrder,
  dispatchVendorSubOrder: dispatchSubOrder,
  getSellerProducts,
  createProduct,
  createVendorProduct: createProduct,
  updateProduct,
  deleteProduct,
  getSellerSettings,
  updateSellerSettings,
  updateSellerProfile,
  getSellerPageTheme,
  updateSellerPageTheme,
  resetSellerPageTheme,
};
