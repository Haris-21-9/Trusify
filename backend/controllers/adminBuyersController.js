const User = require('../models/User');
const MasterOrder = require('../models/MasterOrder');
const SubOrder = require('../models/SubOrder');
const Review = require('../models/Review');
const VisitorSession = require('../models/VisitorSession');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const mapPurchaseStatus = (subOrder) => {
  if (!subOrder) return 'Pending';
  if (subOrder.status === 'Returned' || subOrder.returnRequested) {
    return 'Returned';
  }
  return subOrder.status || 'Pending';
};

/**
 * GET /api/admin/buyers
 * Aggregates every customer profile along with KPIs and a product-by-product ledger
 * spanning MasterOrder, SubOrder (including return reasons), and Review (ratings & comments).
 */
const getAdminBuyers = async (_req, res) => {
  try {
    const buyers = await User.find({ role: 'customer' })
      .select('-password -issuedPassword -whatsappOtpCode -signupOtpCode -login2FaOtpCode')
      .sort({ createdAt: -1 })
      .lean();

    if (buyers.length === 0) {
      return res.json({
        success: true,
        summary: {
          totalBuyers: 0,
          whatsAppVerifiedBuyers: 0,
          totalItemsPurchased: 0,
          totalReturnedItems: 0,
          totalRatedItems: 0,
          totalRevenuePKR: 0,
        },
        buyers: [],
      });
    }

    const buyerIds = buyers.map((b) => b._id);

    const [masterOrders, subOrders, reviews, visitorSessions] = await Promise.all([
      MasterOrder.find({ customerId: { $in: buyerIds } }).lean(),
      SubOrder.find({ customerId: { $in: buyerIds } })
        .populate('sellerId', 'storeName name')
        .populate('items.productId', 'title imageUrl price sellerName category')
        .sort({ createdAt: -1 })
        .lean(),
      Review.find({ customerId: { $in: buyerIds } })
        .populate('productId', 'title imageUrl price sellerName category')
        .populate('sellerId', 'storeName name')
        .sort({ createdAt: -1 })
        .lean(),
      VisitorSession.find({ userId: { $in: buyerIds } }).lean(),
    ]);

    const visitorsByBuyer = new Map();
    for (const vs of visitorSessions) {
      const key = String(vs.userId);
      const prev = visitorsByBuyer.get(key) || { visitCount: 0, isFirstTimeVisitor: true, lastVisitedAt: null };
      prev.visitCount += Number(vs.visitCount || 1);
      prev.isFirstTimeVisitor = prev.visitCount <= 1;
      if (!prev.lastVisitedAt || new Date(vs.lastVisitedAt) > new Date(prev.lastVisitedAt)) {
        prev.lastVisitedAt = vs.lastVisitedAt;
      }
      visitorsByBuyer.set(key, prev);
    }

    const masterOrdersByBuyer = new Map();
    for (const order of masterOrders) {
      const key = String(order.customerId);
      if (!masterOrdersByBuyer.has(key)) masterOrdersByBuyer.set(key, []);
      masterOrdersByBuyer.get(key).push(order);
    }

    const subOrdersByBuyer = new Map();
    for (const sub of subOrders) {
      const key = String(sub.customerId);
      if (!subOrdersByBuyer.has(key)) subOrdersByBuyer.set(key, []);
      subOrdersByBuyer.get(key).push(sub);
    }

    const reviewsByBuyer = new Map();
    for (const rev of reviews) {
      const key = String(rev.customerId);
      if (!reviewsByBuyer.has(key)) reviewsByBuyer.set(key, []);
      reviewsByBuyer.get(key).push(rev);
    }

    let globalItemsPurchased = 0;
    let globalReturnedItems = 0;
    let globalRatedItems = 0;
    let globalRevenuePKR = 0;

    const enrichedBuyers = buyers.map((buyer) => {
      const buyerKey = String(buyer._id);
      const buyerMasterOrders = masterOrdersByBuyer.get(buyerKey) || [];
      const buyerSubOrders = subOrdersByBuyer.get(buyerKey) || [];
      const buyerReviews = reviewsByBuyer.get(buyerKey) || [];

      // Index reviews by subOrder+product and by productId so each purchased item links its review
      const reviewBySubOrderProduct = new Map();
      const reviewByProduct = new Map();
      const matchedReviewIds = new Set();

      for (const rev of buyerReviews) {
        const prodId = rev.productId?._id
          ? String(rev.productId._id)
          : rev.productId
          ? String(rev.productId)
          : '';
        if (!prodId) continue;

        if (rev.subOrderId) {
          const composite = `${String(rev.subOrderId)}::${prodId}`;
          if (!reviewBySubOrderProduct.has(composite)) {
            reviewBySubOrderProduct.set(composite, rev);
          }
        }
        if (!reviewByProduct.has(prodId)) {
          reviewByProduct.set(prodId, rev);
        }
      }

      const productHistory = [];
      let totalItemsPurchased = 0;
      let totalReturnedItems = 0;
      let subOrderSpendFallback = 0;

      for (const sub of buyerSubOrders) {
        const purchaseStatus = mapPurchaseStatus(sub);
        const isReturned = purchaseStatus === 'Returned';
        const isCancelled = purchaseStatus === 'Cancelled';
        const vendorStoreName =
          sub.sellerId?.storeName || sub.sellerName || sub.sellerId?.name || 'Verified Store';

        if (!isCancelled) {
          subOrderSpendFallback += Number(sub.subtotal || 0);
        }

        const items = Array.isArray(sub.items) ? sub.items : [];
        for (const item of items) {
          const populatedProd =
            item.productId && typeof item.productId === 'object' ? item.productId : null;
          const productId = populatedProd?._id
            ? String(populatedProd._id)
            : item.productId
            ? String(item.productId)
            : '';

          const quantity = Number(item.quantity || 1);
          const pricePaid = round2(
            item.lineTotal !== undefined
              ? item.lineTotal
              : Number(item.unitPrice || populatedProd?.price || 0) * quantity
          );

          if (!isCancelled) {
            totalItemsPurchased += quantity;
          }
          if (isReturned) {
            totalReturnedItems += quantity;
          }

          let linkedReview = null;
          if (productId) {
            const subKey = `${String(sub._id)}::${productId}`;
            linkedReview =
              reviewBySubOrderProduct.get(subKey) || reviewByProduct.get(productId) || null;
            if (linkedReview) {
              matchedReviewIds.add(String(linkedReview._id));
            }
          }

          productHistory.push({
            entryId: `${String(sub._id)}-${productId || item.title}`,
            productId: productId || null,
            productTitle: item.title || populatedProd?.title || 'Product',
            productImage: item.imageUrl || populatedProd?.imageUrl || '',
            category: populatedProd?.category || 'General',
            vendorStoreName,
            quantityPurchased: quantity,
            unitPrice: round2(item.unitPrice || populatedProd?.price || 0),
            pricePaid,
            purchaseStatus,
            returnRequested: Boolean(sub.returnRequested),
            returnStatus: sub.returnStatus || 'None',
            returnReason: isReturned ? sub.returnReason || 'Return requested by buyer' : '',
            ratingGiven: linkedReview ? Number(linkedReview.rating) : null,
            reviewComment: linkedReview ? linkedReview.comment || '' : '',
            emotionTag: linkedReview ? linkedReview.emotionTag || '' : '',
            trackingNumber: sub.trackingNumber || '',
            subOrderId: String(sub._id),
            purchasedAt: sub.createdAt || buyer.createdAt,
          });
        }
      }

      // Include any standalone product reviews not tied to an item in SubOrders
      for (const rev of buyerReviews) {
        if (matchedReviewIds.has(String(rev._id))) continue;
        const populatedProd =
          rev.productId && typeof rev.productId === 'object' ? rev.productId : null;
        const productId = populatedProd?._id
          ? String(populatedProd._id)
          : rev.productId
          ? String(rev.productId)
          : null;

        productHistory.push({
          entryId: `rev-${String(rev._id)}`,
          productId,
          productTitle: populatedProd?.title || 'Reviewed Product',
          productImage: populatedProd?.imageUrl || '',
          category: populatedProd?.category || 'General',
          vendorStoreName:
            rev.sellerId?.storeName ||
            populatedProd?.sellerName ||
            rev.sellerId?.name ||
            'Verified Store',
          quantityPurchased: 0,
          unitPrice: round2(populatedProd?.price || 0),
          pricePaid: 0,
          purchaseStatus: 'Reviewed',
          returnRequested: false,
          returnStatus: 'None',
          returnReason: '',
          ratingGiven: Number(rev.rating),
          reviewComment: rev.comment || '',
          emotionTag: rev.emotionTag || '',
          trackingNumber: '',
          subOrderId: rev.subOrderId ? String(rev.subOrderId) : '',
          purchasedAt: rev.createdAt || buyer.createdAt,
        });
      }

      const validMasterOrders = buyerMasterOrders.filter(
        (o) => o.overallStatus !== 'Cancelled'
      );
      const totalOrders =
        buyerMasterOrders.length > 0
          ? buyerMasterOrders.length
          : new Set(buyerSubOrders.map((s) => String(s.masterOrderId))).size;

      const totalSpentPKR = round2(
        validMasterOrders.length > 0
          ? validMasterOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0)
          : subOrderSpendFallback
      );

      const ratedCount = buyerReviews.length;
      const averageRatingGiven =
        ratedCount > 0
          ? round2(
              buyerReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / ratedCount
            )
          : null;

      globalItemsPurchased += totalItemsPurchased;
      globalReturnedItems += totalReturnedItems;
      globalRatedItems += ratedCount;
      globalRevenuePKR = round2(globalRevenuePKR + totalSpentPKR);

      const visitMeta = visitorsByBuyer.get(buyerKey) || {
        visitCount: totalOrders > 0 ? totalOrders : 1,
        isFirstTimeVisitor: totalOrders <= 1,
        lastVisitedAt: buyer.createdAt,
      };

      return {
        _id: buyer._id,
        name: buyer.name || 'Buyer',
        email: buyer.email || '',
        phone: buyer.phone || '',
        whatsappNumber: buyer.whatsappNumber || buyer.phone || '',
        isWhatsAppVerified: Boolean(buyer.isWhatsAppVerified),
        isEmailVerified: Boolean(buyer.isEmailVerified),
        registeredAt: buyer.registeredAt || buyer.createdAt,
        createdAt: buyer.createdAt,
        visitCount: visitMeta.visitCount,
        isFirstTimeVisitor: visitMeta.isFirstTimeVisitor,
        lastVisitedAt: visitMeta.lastVisitedAt,
        totalOrders,
        totalItemsPurchased,
        totalSpentPKR,
        totalReturnedItems,
        totalRatedItems: ratedCount,
        averageRatingGiven,
        productHistory,
      };
    });

    return res.json({
      success: true,
      summary: {
        totalBuyers: enrichedBuyers.length,
        whatsAppVerifiedBuyers: enrichedBuyers.filter((b) => b.isWhatsAppVerified).length,
        totalItemsPurchased: globalItemsPurchased,
        totalReturnedItems: globalReturnedItems,
        totalRatedItems: globalRatedItems,
        totalRevenuePKR: globalRevenuePKR,
      },
      buyers: enrichedBuyers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load buyers directory and product history.',
      error: error.message,
    });
  }
};

module.exports = {
  getAdminBuyers,
};
