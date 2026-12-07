const Product = require('../models/Product');
const SubOrder = require('../models/SubOrder');
const Review = require('../models/Review');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Computes consistent per-vendor sales, commission, pending payout, product count,
 * review rating, return rate, and recent sentiment log maps shared across Admin
 * Overview, Vendor Directory, and Seller Terminal views.
 */
const fetchPerVendorStats = async () => {
  const [perVendorAgg, returnAgg, productCountAgg, reviewAgg, recentReviews] = await Promise.all([
    SubOrder.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$sellerId',
          grossSales: { $sum: '$subtotal' },
          commissionDeducted: { $sum: '$commissionDeducted' },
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
          orderCount: { $sum: 1 },
        },
      },
    ]),
    SubOrder.aggregate([
      {
        $group: {
          _id: '$sellerId',
          totalOrdersInclCancelled: { $sum: 1 },
          returnedOrCancelled: {
            $sum: {
              $cond: [
                { $or: [{ $eq: ['$status', 'Returned'] }, { $eq: ['$returnRequested', true] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Product.aggregate([{ $group: { _id: '$sellerId', productCount: { $sum: 1 } } }]),
    Review.aggregate([
      {
        $group: {
          _id: '$sellerId',
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
    Review.find({})
      .sort({ createdAt: -1 })
      .select('sellerId emotionTag sentimentScoreDelta comment createdAt')
      .lean(),
  ]);

  const financialMap = new Map(perVendorAgg.map((v) => [String(v._id), v]));
  const returnMap = new Map(returnAgg.map((r) => [String(r._id), r]));
  const productCountMap = new Map(productCountAgg.map((p) => [String(p._id), p.productCount]));
  const reviewMap = new Map(reviewAgg.map((r) => [String(r._id), r]));

  const logsBySeller = new Map();
  for (const rev of recentReviews) {
    const sid = String(rev.sellerId || '');
    if (!sid) continue;
    const list = logsBySeller.get(sid) || [];
    if (list.length < 5) {
      list.push({
        id: String(rev._id),
        emotion: rev.emotionTag || 'Satisfied',
        score: Number(rev.sentimentScoreDelta || 0),
        date: rev.createdAt
          ? new Date(rev.createdAt).toLocaleDateString('en-PK', {
              month: 'short',
              day: 'numeric',
            })
          : '',
        excerpt: rev.comment || '',
      });
      logsBySeller.set(sid, list);
    }
  }

  const getVendorMetrics = (seller) => {
    const id = String(seller._id);
    const fin = financialMap.get(id) || {
      grossSales: 0,
      commissionDeducted: 0,
      netBalanceOwed: 0,
      settledPayouts: 0,
      orderCount: 0,
    };
    const ret = returnMap.get(id) || { totalOrdersInclCancelled: 0, returnedOrCancelled: 0 };
    const rev = reviewMap.get(id) || null;
    const returnRatePct =
      ret.totalOrdersInclCancelled > 0
        ? Math.round((ret.returnedOrCancelled / ret.totalOrdersInclCancelled) * 100)
        : 0;
    const hasReviews = Boolean(rev && rev.reviewCount > 0);
    const rating = hasReviews ? Number(rev.avgRating.toFixed(1)) : 0;
    const sentimentScore = hasReviews
      ? Number(seller.sentimentScore || Math.round((rev.avgRating / 5) * 100))
      : 0;

    return {
      grossSales: round2(fin.grossSales),
      commissionDeducted: round2(fin.commissionDeducted),
      netBalanceOwed: round2(fin.netBalanceOwed),
      settledPayouts: round2(fin.settledPayouts),
      orderCount: Number(fin.orderCount || 0),
      productCount: Number(productCountMap.get(id) || 0),
      reviewCount: Number(rev?.reviewCount || 0),
      rating,
      sentimentScore,
      returnRate: `${returnRatePct}%`,
      recentLogs: logsBySeller.get(id) || [],
    };
  };

  return { getVendorMetrics };
};

module.exports = {
  fetchPerVendorStats,
  round2,
};
