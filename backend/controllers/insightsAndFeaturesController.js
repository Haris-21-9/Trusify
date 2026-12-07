const mongoose = require('mongoose');
const VisitorSession = require('../models/VisitorSession');
const ClosetItem = require('../models/ClosetItem');
const TradeIn = require('../models/TradeIn');
const Product = require('../models/Product');
const SubOrder = require('../models/SubOrder');
const MasterOrder = require('../models/MasterOrder');
const ReturnRequest = require('../models/ReturnRequest');
const { notifyTerminals } = require('../utils/notifyTerminals');
const {
  computeLongevityPrediction,
  computeTradeInValuation,
} = require('../utils/aiInsightsHelper');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * POST /api/customer/visitors/track
 * Tracks first-time vs returning site visitors in MongoDB VisitorSession.
 */
const trackVisitorSession = async (req, res) => {
  try {
    const {
      visitorKey,
      userId = null,
      landingPage = '/',
      deviceType = 'Desktop',
      city = 'Lahore',
    } = req.body || {};

    const cleanKey = String(visitorKey || '').trim();
    if (!cleanKey) {
      return res.status(400).json({
        success: false,
        message: 'visitorKey is required to track site visit.',
      });
    }

    const validUserId =
      userId && mongoose.Types.ObjectId.isValid(userId)
        ? new mongoose.Types.ObjectId(userId)
        : null;

    const cleanLandingPage = String(landingPage || '/').slice(0, 120);
    const cleanDeviceType = ['Desktop', 'Mobile', 'Tablet'].includes(deviceType)
      ? deviceType
      : 'Desktop';
    const cleanCity = String(city || 'Lahore').trim();

    const updateDoc = {
      $inc: { visitCount: 1 },
      $set: { lastVisitedAt: new Date() },
      $setOnInsert: {
        visitorKey: cleanKey,
        firstVisitedAt: new Date(),
        landingPage: cleanLandingPage,
        deviceType: cleanDeviceType,
        city: cleanCity,
      },
    };
    if (validUserId) {
      updateDoc.$set.userId = validUserId;
    }

    let session;
    try {
      session = await VisitorSession.findOneAndUpdate(
        { visitorKey: cleanKey },
        updateDoc,
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } catch (upsertError) {
      if (upsertError?.code === 11000) {
        session = await VisitorSession.findOneAndUpdate(
          { visitorKey: cleanKey },
          {
            $inc: { visitCount: 1 },
            $set: {
              lastVisitedAt: new Date(),
              ...(validUserId ? { userId: validUserId } : {}),
            },
          },
          { new: true }
        );
      } else {
        throw upsertError;
      }
    }

    if (session) {
      const expectedFirstTime = session.visitCount <= 1;
      if (session.isFirstTimeVisitor !== expectedFirstTime) {
        session.isFirstTimeVisitor = expectedFirstTime;
        await session.save();
      }
    }

    return res.json({
      success: true,
      session: {
        visitorKey: session.visitorKey,
        visitCount: session.visitCount,
        isFirstTimeVisitor: session.isFirstTimeVisitor,
        lastVisitedAt: session.lastVisitedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to track visitor session.',
      error: error.message,
    });
  }
};

/**
 * GET /api/admin/visitors/insights
 * Returns first-time vs returning visitor analytics for Admin dashboard.
 */
const getVisitorInsights = async (_req, res) => {
  try {
    const sessions = await VisitorSession.find({})
      .populate('userId', 'name email isWhatsAppVerified')
      .sort({ lastVisitedAt: -1 })
      .limit(100)
      .lean();

    const totalVisitors = sessions.length;
    const firstTimeVisitors = sessions.filter((s) => s.isFirstTimeVisitor || s.visitCount === 1).length;
    const returningVisitors = sessions.filter((s) => !s.isFirstTimeVisitor && s.visitCount > 1).length;
    const convertedVisitors = sessions.filter((s) => s.convertedToOrder).length;
    const conversionRatePct =
      totalVisitors > 0 ? round2((convertedVisitors / totalVisitors) * 100) : 0;

    return res.json({
      success: true,
      summary: {
        totalVisitors,
        firstTimeVisitors,
        returningVisitors,
        convertedVisitors,
        conversionRatePct,
      },
      sessions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load visitor insights.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/orders/:subOrderId/cancel
 * Cancels a Pending/Packed sub-order with a required reason & logs a ReturnRequest (Cancellation) for analytics.
 */
const cancelCustomerSubOrder = async (req, res) => {
  try {
    const { subOrderId } = req.params;
    const {
      reason = 'Changed mind before dispatch',
      reasonCategory = 'Customer Changed Mind',
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(subOrderId)) {
      return res.status(400).json({ success: false, message: 'Invalid subOrderId.' });
    }

    const subOrder = await SubOrder.findById(subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    if (
      req.user?.role === 'customer' &&
      subOrder.customerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own orders.',
      });
    }

    if (!['Pending', 'Packed'].includes(subOrder.status)) {
      return res.status(400).json({
        success: false,
        message: `Order in status '${subOrder.status}' cannot be cancelled; submit a return request instead.`,
      });
    }

    subOrder.status = 'Cancelled';
    subOrder.cancellationReason = String(reason).trim();
    subOrder.cancellationCategory = String(reasonCategory).trim();
    subOrder.cancelledAt = new Date();
    subOrder.timeline.push({
      status: 'Cancelled',
      courierName: subOrder.courierName,
      location: 'Customer Terminal',
      note: `${reasonCategory}: ${reason}`,
      timestamp: new Date(),
    });
    await subOrder.save();

    // Restore product inventory
    await Promise.all(
      (subOrder.items || []).map((item) =>
        Product.findByIdAndUpdate(item.productId, {
          $inc: {
            stock: Number(item.quantity || 1),
            soldCount: -Math.min(Number(item.quantity || 1), 1),
          },
        })
      )
    );

    await ReturnRequest.create({
      subOrderId: subOrder._id,
      masterOrderId: subOrder.masterOrderId,
      customerId: subOrder.customerId,
      sellerId: subOrder.sellerId,
      sellerName: subOrder.sellerName,
      trackingNumber: subOrder.trackingNumber,
      requestType: 'Cancellation',
      reasonCategory: subOrder.cancellationCategory,
      reason: subOrder.cancellationReason,
      amount: subOrder.subtotal,
      status: 'Completed',
      aiRootCauseSummary: `Pre-dispatch cancellation (${subOrder.cancellationCategory})`,
    });

    const siblings = await SubOrder.find({ masterOrderId: subOrder.masterOrderId }).lean();
    const allCancelled = siblings.every((s) => s.status === 'Cancelled');
    if (allCancelled) {
      await MasterOrder.findByIdAndUpdate(subOrder.masterOrderId, {
        overallStatus: 'Cancelled',
      });
    }

    notifyTerminals([
      {
        recipientRole: 'seller',
        recipientId: subOrder.sellerId,
        type: 'order',
        title: 'Sub-Order Cancelled by Buyer',
        message: `${subOrder.trackingNumber} cancelled: ${subOrder.cancellationReason}`,
        severity: 'warning',
        targetRoute: 'orders',
        referenceId: subOrder.trackingNumber,
      },
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'order',
        title: 'Order Cancellation Logged',
        message: `${subOrder.trackingNumber} (${subOrder.sellerName}) cancelled — ${subOrder.cancellationCategory}`,
        severity: 'warning',
        targetRoute: 'returns',
        referenceId: subOrder.trackingNumber,
      },
    ]);

    return res.json({
      success: true,
      message: `Order ${subOrder.trackingNumber} cancelled and logged for analytics.`,
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel sub-order.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/closet
 * Returns customer's Smart Closet items (syncing delivered SubOrders) + live AI complementary & upgrade suggestions.
 */
const getSmartCloset = async (req, res) => {
  try {
    const customerId = req.user?._id;
    if (!customerId) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    // Auto-sync delivered purchases into Closet if not already present
    const deliveredSubs = await SubOrder.find({
      customerId,
      status: 'Delivered',
    })
      .populate('items.productId', 'title category sellerName imageUrl price')
      .lean();

    const existingCloset = await ClosetItem.find({ customerId }).lean();
    const existingKeys = new Set(
      existingCloset.map((c) => `${String(c.subOrderId || '')}::${String(c.productId || c.title)}`)
    );

    const newClosetDocs = [];
    for (const sub of deliveredSubs) {
      for (const item of sub.items || []) {
        const prod = item.productId && typeof item.productId === 'object' ? item.productId : null;
        const prodId = prod?._id || item.productId;
        const key = `${String(sub._id)}::${String(prodId || item.title)}`;
        if (existingKeys.has(key)) continue;

        const category = prod?.category || 'General';
        const longevity = computeLongevityPrediction({
          category,
          price: item.unitPrice,
        });

        newClosetDocs.push({
          customerId,
          productId: prodId || null,
          subOrderId: sub._id,
          title: item.title || prod?.title || 'Purchased Item',
          category,
          brand: sub.sellerName || prod?.sellerName || 'Trusify Verified',
          imageUrl: item.imageUrl || prod?.imageUrl || '',
          purchasePrice: Number(item.unitPrice || prod?.price || 0),
          purchasedAt: sub.createdAt || new Date(),
          condition: 'Good',
          usageFrequency: 'Weekly',
          aiCareTip: longevity.careAndUpgradeTip,
        });
      }
    }

    if (newClosetDocs.length > 0) {
      await ClosetItem.insertMany(newClosetDocs);
    }

    const closetItems = await ClosetItem.find({ customerId })
      .populate('productId', 'title price category imageUrl sellerName longevityPrediction')
      .sort({ createdAt: -1 })
      .lean();

    const ownedCategories = [...new Set(closetItems.map((i) => i.category).filter(Boolean))];
    const ownedProductIds = closetItems
      .map((i) => i.productId?._id || i.productId)
      .filter(Boolean);

    const suggestedProducts = await Product.find({
      isActive: { $ne: false },
      ...(ownedProductIds.length ? { _id: { $nin: ownedProductIds } } : {}),
    })
      .populate('sellerId', 'storeName sentimentScore storeStatus')
      .sort({ rating: -1, soldCount: -1 })
      .limit(6)
      .lean();

    const visibleSuggestions = suggestedProducts
      .filter((p) => !p.sellerId || p.sellerId.storeStatus !== 'Suspended')
      .map((p) => {
        const matchesOwnedCat = ownedCategories.some(
          (cat) => cat.toLowerCase() === String(p.category || '').toLowerCase()
        );
        return {
          ...p,
          suggestionReason: matchesOwnedCat
            ? `Upgrade / matches your ${p.category} collection`
            : 'Complements your Smart Closet profile',
        };
      });

    return res.json({
      success: true,
      count: closetItems.length,
      closetItems,
      suggestions: visibleSuggestions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load Smart Closet.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/closet
 */
const addClosetItem = async (req, res) => {
  try {
    const customerId = req.user?._id;
    const {
      title,
      category = 'General',
      brand = 'Personal Item',
      purchasePrice = 0,
      condition = 'Good',
      usageFrequency = 'Weekly',
      imageUrl = '',
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: 'Item title is required.' });
    }

    const longevity = computeLongevityPrediction({ category, price: purchasePrice });
    const item = await ClosetItem.create({
      customerId,
      title: String(title).trim(),
      category: String(category).trim(),
      brand: String(brand).trim(),
      purchasePrice: Number(purchasePrice) || 0,
      condition,
      usageFrequency,
      imageUrl,
      aiCareTip: longevity.careAndUpgradeTip,
    });

    return res.status(201).json({
      success: true,
      message: 'Added item to your Smart Closet.',
      item,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to add closet item.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/customer/closet/:itemId
 */
const deleteClosetItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid closet item ID.' });
    }
    const deleted = await ClosetItem.findOneAndDelete({
      _id: itemId,
      customerId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Closet item not found.' });
    }
    return res.json({ success: true, message: 'Removed from Smart Closet.', deletedId: itemId });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to remove closet item.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/trade-in/quote
 * Instant AI Trade-In & Upgrade valuation quote.
 */
const getTradeInQuote = async (req, res) => {
  try {
    const {
      itemTitle,
      category = 'Electronic Devices',
      originalPrice,
      condition = 'Good',
      monthsUsed = 6,
      defectsNote = '',
      upgradeTargetProductId = null,
    } = req.body || {};

    if (!itemTitle || !originalPrice || Number(originalPrice) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'itemTitle and a positive originalPrice are required for AI valuation.',
      });
    }

    let targetProduct = null;
    if (upgradeTargetProductId && mongoose.Types.ObjectId.isValid(upgradeTargetProductId)) {
      targetProduct = await Product.findById(upgradeTargetProductId)
        .select('title price sellerId sellerName imageUrl')
        .lean();
    }

    const valuation = computeTradeInValuation({
      itemTitle: String(itemTitle).trim(),
      category,
      originalPrice: Number(originalPrice),
      condition,
      monthsUsed: Number(monthsUsed || 0),
      defectsNote,
      upgradeTargetPrice: targetProduct?.price || 0,
    });

    return res.json({
      success: true,
      quote: {
        ...valuation,
        upgradeTargetProduct: targetProduct,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate AI trade-in valuation.',
      error: error.message,
    });
  }
};

/**
 * POST /api/customer/trade-in
 * Submits a real-time Trade & Upgrade request with AI valuation to MongoDB.
 */
const submitTradeIn = async (req, res) => {
  try {
    const customerId = req.user._id;
    const {
      closetItemId = null,
      itemTitle,
      category = 'Electronic Devices',
      originalPrice,
      condition = 'Good',
      monthsUsed = 6,
      defectsNote = '',
      upgradeTargetProductId = null,
    } = req.body || {};

    if (!itemTitle || !originalPrice || Number(originalPrice) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'itemTitle and originalPrice are required.',
      });
    }

    let targetProduct = null;
    if (upgradeTargetProductId && mongoose.Types.ObjectId.isValid(upgradeTargetProductId)) {
      targetProduct = await Product.findById(upgradeTargetProductId).lean();
    }

    const valuation = computeTradeInValuation({
      itemTitle: String(itemTitle).trim(),
      category,
      originalPrice: Number(originalPrice),
      condition,
      monthsUsed: Number(monthsUsed || 0),
      defectsNote,
      upgradeTargetPrice: targetProduct?.price || 0,
    });

    const tradeIn = await TradeIn.create({
      customerId,
      sellerId: targetProduct?.sellerId || null,
      closetItemId:
        closetItemId && mongoose.Types.ObjectId.isValid(closetItemId) ? closetItemId : null,
      itemTitle: String(itemTitle).trim(),
      category,
      originalPrice: Number(originalPrice),
      condition,
      monthsUsed: Number(monthsUsed || 0),
      defectsNote: String(defectsNote || '').trim(),
      aiEstimatedValue: valuation.aiEstimatedValue,
      valuationConfidence: valuation.valuationConfidence,
      valuationBreakdown: valuation.valuationBreakdown,
      upgradeTargetProductId: targetProduct?._id || null,
      upgradeTargetTitle: targetProduct?.title || '',
      upgradeTargetPrice: targetProduct?.price || 0,
      netPayableAfterTrade: valuation.netPayableAfterTrade,
      status: 'Submitted',
    });

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'trade_in',
        title: 'New AI Trade-In & Upgrade Request',
        message: `${req.user.name || 'Buyer'} submitted ${tradeIn.itemTitle} (AI Quote: PKR ${tradeIn.aiEstimatedValue})`,
        severity: 'info',
        targetRoute: 'returns',
        referenceId: String(tradeIn._id),
      },
      ...(targetProduct?.sellerId
        ? [
            {
              recipientRole: 'seller',
              recipientId: targetProduct.sellerId,
              type: 'trade_in',
              title: 'Trade-In Upgrade Inquiry',
              message: `Buyer wants to trade in ${tradeIn.itemTitle} toward ${targetProduct.title}`,
              severity: 'info',
              targetRoute: 'orders',
              referenceId: String(tradeIn._id),
            },
          ]
        : []),
    ]);

    return res.status(201).json({
      success: true,
      message: 'Trade-in & upgrade request submitted with AI valuation.',
      tradeIn,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to submit trade-in request.',
      error: error.message,
    });
  }
};

/**
 * GET /api/customer/trade-in
 */
const getMyTradeIns = async (req, res) => {
  try {
    const tradeIns = await TradeIn.find({ customerId: req.user._id })
      .populate('upgradeTargetProductId', 'title price imageUrl sellerName')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ success: true, count: tradeIns.length, tradeIns });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load trade-in requests.',
      error: error.message,
    });
  }
};

/**
 * GET /api/admin/trade-ins
 */
const getAdminTradeIns = async (_req, res) => {
  try {
    const tradeIns = await TradeIn.find({})
      .populate('customerId', 'name email')
      .populate('upgradeTargetProductId', 'title price sellerName')
      .sort({ createdAt: -1 })
      .lean();
    return res.json({ success: true, count: tradeIns.length, tradeIns });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load trade-ins.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/admin/trade-ins/:tradeInId
 */
const updateTradeInStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const allowed = ['Inspecting', 'Approved', 'Completed', 'Rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${allowed.join(', ')}`,
      });
    }
    const tradeIn = await TradeIn.findByIdAndUpdate(
      req.params.tradeInId,
      { status },
      { new: true }
    );
    if (!tradeIn) {
      return res.status(404).json({ success: false, message: 'Trade-in request not found.' });
    }
    return res.json({ success: true, message: `Trade-in marked as ${status}.`, tradeIn });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update trade-in status.',
      error: error.message,
    });
  }
};

module.exports = {
  trackVisitorSession,
  getVisitorInsights,
  cancelCustomerSubOrder,
  getSmartCloset,
  addClosetItem,
  deleteClosetItem,
  getTradeInQuote,
  submitTradeIn,
  getMyTradeIns,
  getAdminTradeIns,
  updateTradeInStatus,
};
