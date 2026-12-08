const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const MasterOrder = require('../models/MasterOrder');
const SubOrder = require('../models/SubOrder');
const ReturnRequest = require('../models/ReturnRequest');
const VisitorSession = require('../models/VisitorSession');
const Review = require('../models/Review');
const { notifyTerminals } = require('../utils/notifyTerminals');
const { computeLongevityPrediction } = require('../utils/aiInsightsHelper');
const { fetchPerVendorStats, round2 } = require('../utils/vendorStatsHelper');

/**
 * GET /api/admin/overview
 * Returns platform-wide gross revenue, total commissions, vendor list with financials,
 * and flagged AI sentiment alerts.
 */
const getOverview = async (req, res) => {
  try {
    const [
      platformAgg,
      vendorStats,
      sellers,
      allProducts,
      flaggedReviews,
      masterOrderCount,
      recentSubOrders,
      visitorSessions,
    ] = await Promise.all([
      SubOrder.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        {
          $group: {
            _id: null,
            grossPlatformRevenue: { $sum: '$subtotal' },
            totalCommissions: { $sum: '$commissionDeducted' },
            totalSellerNetEarnings: { $sum: '$sellerNetEarning' },
            totalSubOrders: { $sum: 1 },
          },
        },
      ]),
      fetchPerVendorStats(),
      User.find({ role: 'seller' }).select('-password').sort({ createdAt: -1 }).lean(),
      Product.find({})
        .populate('sellerId', 'name storeName storeCode storeStatus sentimentScore')
        .sort({ soldCount: -1, createdAt: -1 })
        .lean(),
      Review.find({ isFlaggedAlert: true })
        .populate('productId', 'title sku category')
        .populate('sellerId', 'name storeName storeCode storeStatus sentimentScore')
        .populate('customerId', 'name email')
        .sort({ createdAt: -1 })
        .lean(),
      MasterOrder.countDocuments(),
      SubOrder.find({})
        .populate('sellerId', 'storeName categoryFocus commissionRate')
        .populate('customerId', 'name address')
        .populate('masterOrderId', 'orderNumber paymentMethod shippingAddress createdAt')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      VisitorSession.find({}).select('isFirstTimeVisitor visitCount convertedToOrder').lean(),
    ]);

    const vendors = sellers.map((seller) => {
      const metrics = vendorStats.getVendorMetrics(seller);
      return {
        ...seller,
        ...metrics,
      };
    });

    const platform = platformAgg[0] || {
      grossPlatformRevenue: 0,
      totalCommissions: 0,
      totalSellerNetEarnings: 0,
      totalSubOrders: 0,
    };

    const flaggedVendors = vendors.filter((v) => v.isFlagged || v.storeStatus === 'Flagged');

    const recentOrders = recentSubOrders.map((sub) => {
      const rate = Number(sub.commissionRate ?? sub.sellerId?.commissionRate ?? 0.1);
      return {
        _id: String(sub._id),
        orderCode: sub.masterOrderId?.orderNumber || String(sub._id).slice(-6).toUpperCase(),
        vendorId: sub.sellerId?._id ? String(sub.sellerId._id) : String(sub.sellerId || ''),
        vendorName: sub.sellerId?.storeName || sub.sellerName || 'Verified Store',
        category: sub.sellerId?.categoryFocus || 'General',
        customerName: sub.customerId?.name || sub.masterOrderId?.shippingAddress?.fullName || 'Buyer',
        customerCity: sub.masterOrderId?.shippingAddress?.city || sub.customerId?.address?.city || 'Pakistan',
        paymentMethod: sub.masterOrderId?.paymentMethod || 'COD',
        amount: round2(sub.subtotal || 0),
        commissionAmount: round2(sub.commissionDeducted || 0),
        commissionRate: Math.round(rate * 100),
        courier: sub.courierName || 'Pending Assignment',
        trackingId: sub.trackingNumber || '—',
        tcsConsignmentNumber: sub.tcsConsignmentNumber || '',
        tcsCostCenterCode: sub.tcsCostCenterCode || '',
        tcsCurrentStatus: sub.tcsCurrentStatus || '',
        tcsReverseCn: sub.tcsReverseCn || '',
        tcsCheckpoints: Array.isArray(sub.tcsCheckpoints) ? sub.tcsCheckpoints : [],
        tcsMode: sub.tcsMode || '',
        status: sub.status || 'Pending',
        cancellationReason: sub.cancellationReason || '',
        returnReason: sub.returnReason || '',
        createdAt: sub.createdAt ? new Date(sub.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }) : '',
      };
    });

    const totalVisitors = visitorSessions.length;
    const firstTimeVisitors = visitorSessions.filter((v) => v.isFirstTimeVisitor || v.visitCount === 1).length;
    const returningVisitors = visitorSessions.filter((v) => !v.isFirstTimeVisitor && v.visitCount > 1).length;

    const products = allProducts.map((p) => ({
      ...p,
      sellerName: p.sellerId?.storeName || p.sellerName || 'Verified Store',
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

    const totalUnitsSold = products.reduce((sum, p) => sum + Number(p.soldCount || 0), 0);

    return res.json({
      success: true,
      overview: {
        grossPlatformRevenue: round2(platform.grossPlatformRevenue),
        totalCommissions: round2(platform.totalCommissions),
        totalSellerNetEarnings: round2(platform.totalSellerNetEarnings),
        totalMasterOrders: masterOrderCount,
        totalSubOrders: platform.totalSubOrders,
        totalProductsCount: products.length,
        totalUnitsSold,
        activeVendorsCount: vendors.filter((v) => v.storeStatus === 'Active').length,
        pendingVendorsCount: vendors.filter((v) => v.storeStatus === 'Pending').length,
        flaggedVendorsCount: flaggedVendors.length,
        flaggedReviewAlertsCount: flaggedReviews.filter((r) => !r.adminReviewed).length,
        totalVisitors,
        firstTimeVisitors,
        returningVisitors,
      },
      vendors,
      products,
      flaggedVendors,
      flaggedAlerts: flaggedReviews,
      recentOrders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load admin overview.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/admin/vendors/:vendorId/status
 * Approve ('Active'), Suspend ('Suspended'), or Flag ('Flagged') a vendor,
 * and optionally adjust their commissionRate.
 */
const updateVendorStatus = async (req, res) => {
  try {
    const { storeStatus: rawStoreStatus, flagReason, commissionRate } = req.body;
    const statusMap = {
      pending: 'Pending',
      active: 'Active',
      approved: 'Active',
      suspended: 'Suspended',
      flagged: 'Flagged',
    };
    const storeStatus = rawStoreStatus
      ? statusMap[String(rawStoreStatus).trim().toLowerCase()]
      : undefined;
    const allowedStatuses = ['Pending', 'Active', 'Suspended', 'Flagged'];

    if (rawStoreStatus && !storeStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid storeStatus. Allowed: ${allowedStatuses.join(', ')}.`,
      });
    }

    const vendor = await User.findById(req.params.vendorId).select('-password');
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    if (storeStatus) {
      vendor.storeStatus = storeStatus;
      if (storeStatus === 'Flagged') {
        vendor.isFlagged = true;
        vendor.flagReason = flagReason || vendor.flagReason || 'Flagged by Admin';
      } else if (storeStatus === 'Active') {
        vendor.isFlagged = false;
        vendor.flagReason = '';
      } else if (storeStatus === 'Suspended') {
        vendor.flagReason = flagReason || vendor.flagReason || 'Suspended by Admin';
      }
    }

    if (commissionRate !== undefined) {
      const rate = Number(commissionRate);
      if (Number.isNaN(rate) || rate < 0 || rate > 0.5) {
        return res.status(400).json({
          success: false,
          message: 'commissionRate must be between 0 and 0.5 (e.g., 0.10 for 10%).',
        });
      }
      vendor.commissionRate = rate;
    }

    await vendor.save();

    if (storeStatus) {
      const displayStatus = vendor.storeStatus === 'Active' ? 'Approved' : vendor.storeStatus;
      notifyTerminals([
        {
          recipientRole: 'seller',
          recipientId: vendor._id,
          type: 'vendor_kyc',
          title: 'Store KYC Status Updated',
          message: `Your store KYC status is now ${displayStatus}${
            vendor.flagReason ? ` (${vendor.flagReason})` : ''
          }`,
          severity:
            displayStatus === 'Approved'
              ? 'success'
              : displayStatus === 'Pending'
              ? 'warning'
              : 'critical',
          targetRoute: 'overview',
          referenceId: String(vendor._id),
        },
      ]);
    }

    return res.json({
      success: true,
      message: `Vendor '${vendor.storeName || vendor.name}' updated to status '${vendor.storeStatus}'.`,
      vendor,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update vendor status.',
      error: error.message,
    });
  }
};

/**
 * GET /api/admin/returns
 * Return & cancellation analytics across couriers and vendors.
 */
const getReturnAnalytics = async (req, res) => {
  try {
    const [totalSubOrders, returnOrders, cancelledOrders, returnByVendor] = await Promise.all([
      SubOrder.countDocuments(),
      SubOrder.find({
        $or: [{ returnRequested: true }, { status: 'Returned' }],
      })
        .populate('sellerId', 'storeName storeCode email')
        .populate('customerId', 'name email')
        .sort({ updatedAt: -1 })
        .lean(),
      SubOrder.find({ status: 'Cancelled' })
        .populate('sellerId', 'storeName storeCode email')
        .populate('customerId', 'name email')
        .sort({ updatedAt: -1 })
        .lean(),
      SubOrder.aggregate([
        {
          $match: {
            $or: [{ returnRequested: true }, { status: 'Returned' }, { status: 'Cancelled' }],
          },
        },
        {
          $group: {
            _id: '$sellerId',
            sellerName: { $first: '$sellerName' },
            returnCount: { $sum: 1 },
            returnedValue: { $sum: '$subtotal' },
          },
        },
        { $sort: { returnCount: -1 } },
      ]),
    ]);

    const returnRatePct =
      totalSubOrders > 0 ? round2((returnOrders.length / totalSubOrders) * 100) : 0;

    return res.json({
      success: true,
      analytics: {
        totalSubOrders,
        totalReturnCases: returnOrders.length,
        totalCancelledCases: cancelledOrders.length,
        returnRatePct,
        totalReturnedGrossValue: round2(
          returnOrders.reduce((s, o) => s + o.subtotal, 0) +
            cancelledOrders.reduce((s, o) => s + o.subtotal, 0)
        ),
      },
      returnByVendor,
      returnOrders,
      cancelledOrders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch return analytics.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/admin/returns/:subOrderId
 * Approves, rejects, or completes a customer return request.
 */
const updateReturnStatus = async (req, res) => {
  try {
    const { returnStatus } = req.body;
    const allowed = ['Approved', 'Rejected', 'Completed'];
    if (!allowed.includes(returnStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid returnStatus. Allowed: ${allowed.join(', ')}.`,
      });
    }

    const subOrder = await SubOrder.findById(req.params.subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    subOrder.returnStatus = returnStatus;
    if (returnStatus === 'Completed') {
      subOrder.status = 'Returned';
    }
    subOrder.timeline.push({
      status: `Return ${returnStatus}`,
      courierName: subOrder.courierName,
      location: 'Admin Resolution Center',
      note: `Admin marked return request as ${returnStatus}`,
      timestamp: new Date(),
    });

    await subOrder.save();
    await ReturnRequest.updateMany(
      { subOrderId: subOrder._id, requestType: 'Return' },
      { $set: { status: returnStatus } }
    );

    return res.json({
      success: true,
      message: `Return status updated to '${returnStatus}'.`,
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update return status.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/admin/alerts/:reviewId/resolve
 * Marks a flagged AI sentiment review alert as reviewed.
 */
const resolveAlert = async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      { adminReviewed: true },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review alert not found.' });
    }

    return res.json({
      success: true,
      message: 'Flagged alert marked as reviewed.',
      review,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to resolve alert.',
      error: error.message,
    });
  }
};

/**
 * GET /api/admin/vendors/terminals
 * Lists all registered seller accounts for the Admin Sidebar Vendor Terminals dropdown.
 */
const getVendorTerminals = async (req, res) => {
  try {
    const vendors = await User.find({ role: 'seller' })
      .select('_id name storeName storeStatus sentimentScore')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: vendors.length,
      vendors,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load vendor terminals.',
      error: error.message,
    });
  }
};

/**
 * POST /api/admin/vendors/:vendorId/launch-terminal
 * Signs a short-lived 2-hour JWT so Super Admin can open a vendor's live terminal in a new tab.
 */
const launchVendorTerminal = async (req, res) => {
  try {
    const vendor = await User.findById(req.params.vendorId).select('-password').lean();
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    const secret = process.env.JWT_SECRET || 'a-string-secret-at-least-256-bits-long';
    const token = jwt.sign(
      {
        id: vendor._id,
        role: 'seller',
        launchedByAdmin: true,
      },
      secret,
      { expiresIn: '2h' }
    );

    const sellerBaseUrl = (
      process.env.SELLER_TERMINAL_URL ||
      req.body?.sellerOrigin ||
      (process.env.VERCEL
        ? 'https://trusify-seller.vercel.app'
        : 'http://localhost:3002')
    ).replace(/\/$/, '');
    const launchUrl = `${sellerBaseUrl}/?vendorId=${vendor._id}&token=${encodeURIComponent(token)}`;

    return res.json({
      success: true,
      token,
      launchUrl,
      vendor: {
        _id: vendor._id,
        name: vendor.name,
        storeName: vendor.storeName,
        storeCode: vendor.storeCode || `STR-${String(vendor._id).slice(-5).toUpperCase()}`,
        storeStatus: vendor.storeStatus,
        sentimentScore: vendor.sentimentScore,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to launch vendor terminal.',
      error: error.message,
    });
  }
};

module.exports = {
  getOverview,
  updateVendorStatus,
  getReturnAnalytics,
  updateReturnStatus,
  resolveAlert,
  getVendorTerminals,
  launchVendorTerminal,
};
