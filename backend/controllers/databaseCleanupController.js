const mongoose = require('mongoose');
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

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const recomputeProductMetrics = async (productId) => {
  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) return;
  const prodObjId = new mongoose.Types.ObjectId(productId);
  const stats = await Review.aggregate([
    { $match: { productId: prodObjId } },
    {
      $group: {
        _id: '$productId',
        avgRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(prodObjId, {
      rating: round2(stats[0].avgRating),
      reviewCount: stats[0].totalReviews,
    });
  } else {
    await Product.findByIdAndUpdate(prodObjId, {
      rating: 0,
      reviewCount: 0,
    });
  }
};

const recomputeSellerSentiment = async (sellerId) => {
  if (!sellerId || !mongoose.Types.ObjectId.isValid(sellerId)) return;
  const sellerObjId = new mongoose.Types.ObjectId(sellerId);
  const reviews = await Review.find({ sellerId: sellerObjId }).select('rating isFlaggedAlert').lean();
  if (reviews.length === 0) {
    await User.findByIdAndUpdate(sellerObjId, {
      sentimentScore: 0,
      aiTrustScore: 0,
      isFlagged: false,
      flagReason: '',
    });
    return;
  }
  const avgRating = reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length;
  const score = Math.max(0, Math.min(100, Math.round((avgRating / 5) * 100)));
  const hasUnresolvedFlag = reviews.some((r) => r.isFlaggedAlert);
  await User.findByIdAndUpdate(sellerObjId, {
    sentimentScore: score,
    aiTrustScore: score,
    ...(hasUnresolvedFlag ? {} : { isFlagged: false, flagReason: '' }),
  });
};

const cleanupOrphanedMasterOrders = async (masterOrderIds = [], deletedSubOrderIds = []) => {
  if (!Array.isArray(masterOrderIds) || masterOrderIds.length === 0) return;
  const uniqueMasterIds = [...new Set(masterOrderIds.map((id) => String(id)).filter(Boolean))];
  const deletedSet = new Set(deletedSubOrderIds.map((id) => String(id)));

  for (const mId of uniqueMasterIds) {
    if (!mongoose.Types.ObjectId.isValid(mId)) continue;
    const remainingSubs = await SubOrder.find({ masterOrderId: mId }).lean();
    if (remainingSubs.length === 0) {
      await MasterOrder.findByIdAndDelete(mId);
    } else {
      const remainingIds = remainingSubs.map((s) => s._id).filter((id) => !deletedSet.has(String(id)));
      const nextSubtotal = round2(remainingSubs.reduce((sum, s) => sum + Number(s.subtotal || 0), 0));
      await MasterOrder.findByIdAndUpdate(mId, {
        $set: {
          subOrderIds: remainingIds,
          subtotal: nextSubtotal,
          totalAmount: nextSubtotal,
        },
      });
    }
  }
};

/**
 * DELETE /api/admin/vendors/:vendorId
 * Permanently deletes a seller and cascades to Products, SubOrders, ReturnRequests, Reviews, TradeIns, and Notifications.
 */
const deleteVendor = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }

    const vendor = await User.findById(vendorId).lean();
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    const sellerObjId = new mongoose.Types.ObjectId(vendorId);
    const [sellerProducts, sellerSubOrders] = await Promise.all([
      Product.find({ sellerId: sellerObjId }).select('_id').lean(),
      SubOrder.find({ sellerId: sellerObjId }).select('_id masterOrderId').lean(),
    ]);

    const productIds = sellerProducts.map((p) => p._id);
    const subOrderIds = sellerSubOrders.map((s) => s._id);
    const masterOrderIds = sellerSubOrders.map((s) => s.masterOrderId).filter(Boolean);

    const [
      deletedProducts,
      deletedSubOrders,
      deletedReturns,
      deletedReviews,
      deletedNotifications,
      deletedCloset,
      deletedTradeIns,
    ] = await Promise.all([
      Product.deleteMany({ sellerId: sellerObjId }),
      SubOrder.deleteMany({ sellerId: sellerObjId }),
      ReturnRequest.deleteMany({
        $or: [{ sellerId: sellerObjId }, ...(subOrderIds.length ? [{ subOrderId: { $in: subOrderIds } }] : [])],
      }),
      Review.deleteMany({
        $or: [{ sellerId: sellerObjId }, ...(productIds.length ? [{ productId: { $in: productIds } }] : [])],
      }),
      Notification.deleteMany({
        $or: [
          { recipientId: sellerObjId },
          { referenceId: String(vendorId) },
        ],
      }),
      productIds.length ? ClosetItem.deleteMany({ productId: { $in: productIds } }) : Promise.resolve({ deletedCount: 0 }),
      TradeIn.deleteMany({
        $or: [
          { sellerId: sellerObjId },
          ...(productIds.length ? [{ upgradeTargetProductId: { $in: productIds } }] : []),
        ],
      }),
    ]);

    await cleanupOrphanedMasterOrders(masterOrderIds, subOrderIds);
    await User.findByIdAndDelete(sellerObjId);

    return res.json({
      success: true,
      message: `Vendor '${vendor.storeName || vendor.name}' and all cascading records permanently deleted.`,
      deletedVendorId: vendorId,
      cascaded: {
        products: deletedProducts.deletedCount || 0,
        subOrders: deletedSubOrders.deletedCount || 0,
        returns: deletedReturns.deletedCount || 0,
        reviews: deletedReviews.deletedCount || 0,
        notifications: deletedNotifications.deletedCount || 0,
        closetItems: deletedCloset.deletedCount || 0,
        tradeIns: deletedTradeIns.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete vendor and cascading records.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/admin/buyers/:buyerId
 * Permanently deletes a buyer and cascades to MasterOrders, SubOrders, ReturnRequests, Reviews, ClosetItems, TradeIns, VisitorSessions, and Notifications.
 */
const deleteBuyer = async (req, res) => {
  try {
    const { buyerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(buyerId)) {
      return res.status(400).json({ success: false, message: 'Invalid buyerId format.' });
    }

    const buyer = await User.findById(buyerId).lean();
    if (!buyer || buyer.role !== 'customer') {
      return res.status(404).json({ success: false, message: 'Buyer not found.' });
    }

    const buyerObjId = new mongoose.Types.ObjectId(buyerId);
    const affectedReviews = await Review.find({ customerId: buyerObjId })
      .select('productId sellerId')
      .lean();
    const affectedProductIds = [...new Set(affectedReviews.map((r) => String(r.productId)).filter(Boolean))];
    const affectedSellerIds = [...new Set(affectedReviews.map((r) => String(r.sellerId)).filter(Boolean))];

    const [
      deletedMasterOrders,
      deletedSubOrders,
      deletedReturns,
      deletedReviews,
      deletedNotifications,
      deletedVisitors,
      deletedCloset,
      deletedTradeIns,
    ] = await Promise.all([
      MasterOrder.deleteMany({ customerId: buyerObjId }),
      SubOrder.deleteMany({ customerId: buyerObjId }),
      ReturnRequest.deleteMany({ customerId: buyerObjId }),
      Review.deleteMany({ customerId: buyerObjId }),
      Notification.deleteMany({
        $or: [{ recipientId: buyerObjId }, { referenceId: String(buyerId) }],
      }),
      VisitorSession.deleteMany({ userId: buyerObjId }),
      ClosetItem.deleteMany({ customerId: buyerObjId }),
      TradeIn.deleteMany({ customerId: buyerObjId }),
    ]);

    await User.findByIdAndDelete(buyerObjId);

    await Promise.all([
      ...affectedProductIds.map((pid) => recomputeProductMetrics(pid)),
      ...affectedSellerIds.map((sid) => recomputeSellerSentiment(sid)),
    ]);

    return res.json({
      success: true,
      message: `Buyer '${buyer.name}' and all cascading records permanently deleted.`,
      deletedBuyerId: buyerId,
      cascaded: {
        masterOrders: deletedMasterOrders.deletedCount || 0,
        subOrders: deletedSubOrders.deletedCount || 0,
        returns: deletedReturns.deletedCount || 0,
        reviews: deletedReviews.deletedCount || 0,
        notifications: deletedNotifications.deletedCount || 0,
        visitorSessions: deletedVisitors.deletedCount || 0,
        closetItems: deletedCloset.deletedCount || 0,
        tradeIns: deletedTradeIns.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete buyer and cascading records.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/admin/products/:productId
 * DELETE /api/seller/products/:productId
 * DELETE /api/seller/:vendorId/products/:productId
 */
const deleteProductCascade = async (req, res) => {
  try {
    const { productId, vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid productId format.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (req.user?.role === 'seller') {
      if (
        product.sellerId.toString() !== req.user._id.toString() ||
        (vendorId && vendorId !== req.user._id.toString())
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You can only delete your own products.',
        });
      }
    }

    const prodObjId = product._id;
    const sellerId = product.sellerId;

    const [deletedReviews, deletedCloset, deletedTradeIns] = await Promise.all([
      Review.deleteMany({ productId: prodObjId }),
      ClosetItem.deleteMany({ productId: prodObjId }),
      TradeIn.deleteMany({ upgradeTargetProductId: prodObjId }),
    ]);

    await product.deleteOne();
    await recomputeSellerSentiment(sellerId);

    return res.json({
      success: true,
      message: `Product '${product.title}' and associated reviews permanently deleted.`,
      deletedProductId: String(prodObjId),
      cascaded: {
        reviews: deletedReviews.deletedCount || 0,
        closetItems: deletedCloset.deletedCount || 0,
        tradeIns: deletedTradeIns.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete product.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/sentiment/reviews/:reviewId
 * Permanently deletes a review and recalculates Product rating + Seller sentiment score.
 */
const deleteReviewCascade = async (req, res) => {
  try {
    const { reviewId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({ success: false, message: 'Invalid reviewId format.' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (
      req.user?.role === 'seller' &&
      review.sellerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only delete reviews belonging to your own store.',
      });
    }

    const { productId, sellerId } = review;
    await review.deleteOne();
    await Promise.all([
      recomputeProductMetrics(productId),
      recomputeSellerSentiment(sellerId),
    ]);

    return res.json({
      success: true,
      message: 'Review permanently deleted and sentiment histogram recalculated.',
      deletedReviewId: reviewId,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete review.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/admin/orders/:orderId
 * Permanently deletes a SubOrder or MasterOrder and cascades ReturnRequest/Review links.
 */
const deleteOrderCascade = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid orderId format.' });
    }

    const objId = new mongoose.Types.ObjectId(orderId);
    const subOrder = await SubOrder.findById(objId).lean();

    if (subOrder) {
      const [deletedReturns, deletedReviews] = await Promise.all([
        ReturnRequest.deleteMany({ subOrderId: objId }),
        Review.deleteMany({ subOrderId: objId }),
      ]);
      await SubOrder.findByIdAndDelete(objId);
      await cleanupOrphanedMasterOrders([subOrder.masterOrderId], [objId]);

      return res.json({
        success: true,
        message: `Order ${subOrder.trackingNumber || orderId} permanently deleted.`,
        deletedOrderId: orderId,
        cascaded: {
          returns: deletedReturns.deletedCount || 0,
          reviews: deletedReviews.deletedCount || 0,
        },
      });
    }

    const masterOrder = await MasterOrder.findById(objId).lean();
    if (!masterOrder) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const childSubs = await SubOrder.find({ masterOrderId: objId }).select('_id').lean();
    const childSubIds = childSubs.map((s) => s._id);

    const [deletedSubs, deletedReturns, deletedReviews] = await Promise.all([
      SubOrder.deleteMany({ masterOrderId: objId }),
      ReturnRequest.deleteMany({
        $or: [{ masterOrderId: objId }, ...(childSubIds.length ? [{ subOrderId: { $in: childSubIds } }] : [])],
      }),
      childSubIds.length ? Review.deleteMany({ subOrderId: { $in: childSubIds } }) : Promise.resolve({ deletedCount: 0 }),
    ]);

    await MasterOrder.findByIdAndDelete(objId);

    return res.json({
      success: true,
      message: `Master order ${masterOrder.orderNumber} and ${deletedSubs.deletedCount || 0} sub-order(s) permanently deleted.`,
      deletedOrderId: orderId,
      cascaded: {
        subOrders: deletedSubs.deletedCount || 0,
        returns: deletedReturns.deletedCount || 0,
        reviews: deletedReviews.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete order.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/notifications/clear-all
 * Permanently deletes all notifications for the requesting terminal.
 */
const clearAllNotifications = async (req, res) => {
  try {
    const requestedRole = String(req.query.role || req.body?.role || req.user.role || '').toLowerCase();
    const effectiveRole =
      req.user.role === 'admin' && ['admin', 'seller', 'customer'].includes(requestedRole)
        ? requestedRole
        : req.user.role;

    const filter =
      effectiveRole === 'admin'
        ? { recipientRole: 'admin' }
        : {
            recipientRole: effectiveRole,
            recipientId:
              req.user.role === 'admin' && req.query.userId && mongoose.Types.ObjectId.isValid(req.query.userId)
                ? req.query.userId
                : req.user._id,
          };

    const result = await Notification.deleteMany(filter);

    return res.json({
      success: true,
      deletedCount: result.deletedCount || 0,
      unreadCount: 0,
      message: `Cleared ${result.deletedCount || 0} notification(s) from MongoDB.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to clear notifications.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/admin/database/wipe-seeded
 * Deletes ONLY records tagged isSeeded: true (preserving real manually created accounts & products).
 */
const wipeSeededData = async (_req, res) => {
  try {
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

    return res.json({
      success: true,
      message: 'All seeded test records (isSeeded: true) permanently wiped. Real accounts and custom records preserved.',
      deleted: {
        users: users.deletedCount || 0,
        products: products.deletedCount || 0,
        masterOrders: masterOrders.deletedCount || 0,
        subOrders: subOrders.deletedCount || 0,
        returns: returns.deletedCount || 0,
        reviews: reviews.deletedCount || 0,
        notifications: notifications.deletedCount || 0,
        visitorSessions: visitors.deletedCount || 0,
        closetItems: closet.deletedCount || 0,
        tradeIns: tradeIns.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to wipe seeded test data.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/admin/database/wipe-all
 * Permanently wipes ALL non-admin Users and ALL marketplace collections, returning all terminals to a clean 0-record production state.
 */
const wipeAllMarketplaceData = async (_req, res) => {
  try {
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
      User.deleteMany({ role: { $ne: 'admin' } }),
      Product.deleteMany({}),
      MasterOrder.deleteMany({}),
      SubOrder.deleteMany({}),
      ReturnRequest.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
      VisitorSession.deleteMany({}),
      ClosetItem.deleteMany({}),
      TradeIn.deleteMany({}),
    ]);

    return res.json({
      success: true,
      message: 'All marketplace data wiped. Admin, Seller, and Customer terminals reset to a clean 0-record state.',
      deleted: {
        users: users.deletedCount || 0,
        products: products.deletedCount || 0,
        masterOrders: masterOrders.deletedCount || 0,
        subOrders: subOrders.deletedCount || 0,
        returns: returns.deletedCount || 0,
        reviews: reviews.deletedCount || 0,
        notifications: notifications.deletedCount || 0,
        visitorSessions: visitors.deletedCount || 0,
        closetItems: closet.deletedCount || 0,
        tradeIns: tradeIns.deletedCount || 0,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to wipe marketplace data.',
      error: error.message,
    });
  }
};

module.exports = {
  deleteVendor,
  deleteBuyer,
  deleteProductCascade,
  deleteReviewCascade,
  deleteOrderCascade,
  clearAllNotifications,
  wipeSeededData,
  wipeAllMarketplaceData,
};
