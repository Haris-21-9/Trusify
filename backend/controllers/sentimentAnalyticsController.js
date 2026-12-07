const mongoose = require('mongoose');
const Review = require('../models/Review');

const ASPECT_DEFINITIONS = [
  {
    key: 'Product Quality',
    keywords: [
      'quality',
      'material',
      'leather',
      'stitching',
      'authentic',
      'original',
      'broken',
      'damaged',
      'defective',
      'fake',
      'counterfeit',
      'durable',
      'craftsmanship',
      'faulty',
      'zipper',
      'color',
      'size',
      'fit',
    ],
  },
  {
    key: 'Delivery Speed',
    keywords: [
      'delivery',
      'delivered',
      'dispatch',
      'dispatched',
      'late',
      'delayed',
      'fast',
      'quick',
      'slow',
      'courier',
      'shipping',
      'arrived',
      'tcs',
      'leopards',
      'trax',
      'tracking',
    ],
  },
  {
    key: 'Packaging',
    keywords: [
      'pack',
      'package',
      'packaging',
      'box',
      'sealed',
      'wrapped',
      'bubble',
      'broken',
      'cracked',
      'intact',
      'unsealed',
      'open-box',
    ],
  },
  {
    key: 'Value for Money',
    keywords: [
      'price',
      'value',
      'worth',
      'money',
      'expensive',
      'cheap',
      'affordable',
      'overpriced',
      'deal',
      'discount',
      'budget',
      'pkr',
    ],
  },
];

const round1 = (n) => Math.round((Number(n) + Number.EPSILON) * 10) / 10;

const extractAspects = (reviews) => {
  return ASPECT_DEFINITIONS.map((def) => {
    let mentions = 0;
    let positiveCount = 0;
    let negativeCount = 0;

    reviews.forEach((rev) => {
      const text = `${String(rev.comment || '')} ${String(rev.transcript || '')}`.toLowerCase();
      const matched = def.keywords.some((kw) => text.includes(kw));
      if (!matched) return;

      mentions += 1;
      const isNegative =
        rev.isFlaggedAlert ||
        rev.rating <= 2 ||
        rev.emotionTag === 'Frustrated' ||
        rev.emotionTag === 'Quality Concern';
      if (isNegative) {
        negativeCount += 1;
      } else {
        positiveCount += 1;
      }
    });

    const polarity =
      mentions === 0
        ? 'neutral'
        : negativeCount > positiveCount
        ? 'negative'
        : 'positive';

    return {
      topic: def.key,
      mentions,
      positiveCount,
      negativeCount,
      polarity,
    };
  });
};

const formatReviewDoc = (rev) => {
  const emotion = rev.emotionTag || 'Neutral';
  const severity =
    emotion === 'Delighted' || emotion === 'Satisfied'
      ? 'positive'
      : rev.rating <= 1 || emotion === 'Quality Concern'
      ? 'critical'
      : rev.isFlaggedAlert || rev.rating <= 2
      ? 'warning'
      : 'neutral';

  return {
    _id: rev._id,
    vendorId: rev.sellerId?._id || rev.sellerId || '',
    vendorName: rev.sellerId?.storeName || rev.sellerId?.name || 'Vendor Store',
    vendorStatus: rev.sellerId?.storeStatus || 'Active',
    customerName: rev.customerId?.name || 'Verified Buyer',
    productName: rev.productId?.title || 'Product',
    orderId: rev.productId?.sku || (rev.subOrderId ? String(rev.subOrderId).slice(-6).toUpperCase() : '—'),
    rating: Number(rev.rating || 0),
    emotion,
    severity,
    confidence: rev.isFlaggedAlert ? '94%' : '90%',
    comment: rev.comment || '',
    reviewType: rev.reviewType || 'text',
    audioUrl: rev.audioUrl || '',
    audioDurationSec: Number(rev.audioDurationSec || 0),
    transcript: rev.transcript || '',
    sellerReply: rev.sellerReply || '',
    repliedAt: rev.repliedAt || null,
    resolved: Boolean(rev.adminReviewed),
    isFlaggedAlert: Boolean(rev.isFlaggedAlert),
    createdAt: rev.createdAt,
  };
};

/**
 * GET /api/sentiment/analytics?sellerId=&star=&filter=&topic=
 * Returns Google Maps-style 5-star histogram, average rating, vendor response rate %,
 * AI aspect/topic extraction chips, anomaly spike banner, and filtered review feed.
 */
const getSentimentAnalytics = async (req, res) => {
  try {
    const requestedSellerId = req.query.sellerId;
    const starFilter = req.query.star ? Number(req.query.star) : null;
    const modeFilter = String(req.query.filter || 'all').toLowerCase();
    const topicFilter = String(req.query.topic || '').trim();

    const scopeQuery = {};
    if (req.user.role === 'seller') {
      scopeQuery.sellerId = req.user._id;
    } else if (requestedSellerId && mongoose.Types.ObjectId.isValid(requestedSellerId)) {
      scopeQuery.sellerId = new mongoose.Types.ObjectId(requestedSellerId);
    }

    const allReviews = await Review.find(scopeQuery)
      .populate('productId', 'title sku category')
      .populate('sellerId', 'name storeName storeStatus sentimentScore')
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const totalReviews = allReviews.length;
    const ratingSum = allReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0);
    const averageRating = totalReviews > 0 ? round1(ratingSum / totalReviews) : 0;

    const repliedCount = allReviews.filter((r) => Boolean(r.sellerReply && r.sellerReply.trim())).length;
    const responseRatePct = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

    const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    allReviews.forEach((r) => {
      const s = Math.min(5, Math.max(1, Math.round(Number(r.rating || 0))));
      if (starCounts[s] !== undefined) starCounts[s] += 1;
    });

    const histogram = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: starCounts[star],
      pct: totalReviews > 0 ? Math.round((starCounts[star] / totalReviews) * 100) : 0,
    }));

    const aspects = extractAspects(allReviews);

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const unresolvedFlagged = allReviews.filter((r) => r.isFlaggedAlert && !r.adminReviewed);
    const recentNegative = allReviews.filter(
      (r) =>
        new Date(r.createdAt).getTime() >= sevenDaysAgo &&
        (r.isFlaggedAlert || Number(r.rating) <= 2)
    );
    const spikeDetected = unresolvedFlagged.length > 0 || recentNegative.length >= 2;

    const anomalySpike = {
      detected: spikeDetected,
      flaggedCount: unresolvedFlagged.length,
      recentNegativeCount: recentNegative.length,
      message: spikeDetected
        ? `Negative sentiment spike detected — ${
            unresolvedFlagged.length || recentNegative.length
          } review${
            (unresolvedFlagged.length || recentNegative.length) === 1 ? '' : 's'
          } flagged for review`
        : '',
    };

    const topicDef = topicFilter
      ? ASPECT_DEFINITIONS.find((a) => a.key.toLowerCase() === topicFilter.toLowerCase())
      : null;

    const filteredReviews = allReviews
      .filter((rev) => {
        if (starFilter && Math.round(Number(rev.rating || 0)) !== starFilter) {
          return false;
        }
        if (modeFilter === 'flagged') {
          const isFlagged =
            rev.isFlaggedAlert ||
            Number(rev.rating) <= 2 ||
            rev.emotionTag === 'Frustrated' ||
            rev.emotionTag === 'Quality Concern';
          if (!isFlagged) return false;
        } else if (modeFilter === 'delighted') {
          if (rev.emotionTag !== 'Delighted' && Number(rev.rating) < 5) {
            return false;
          }
        }
        if (topicDef) {
          const txt = String(rev.comment || '').toLowerCase();
          if (!topicDef.keywords.some((kw) => txt.includes(kw))) {
            return false;
          }
        }
        return true;
      })
      .map(formatReviewDoc);

    return res.json({
      success: true,
      summary: {
        averageRating,
        totalReviews,
        repliedCount,
        responseRatePct,
      },
      histogram,
      aspects,
      anomalySpike,
      reviews: filteredReviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load AI sentiment analytics.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/sentiment/reviews/:reviewId/reply
 * Saves seller (or admin) reply to a buyer review in MongoDB.
 */
const replyToReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.reviewId)) {
      return res.status(400).json({ success: false, message: 'Invalid reviewId.' });
    }

    const replyText = String(req.body?.reply || req.body?.sellerReply || '').trim();
    if (!replyText) {
      return res.status(400).json({ success: false, message: 'Reply message is required.' });
    }

    const review = await Review.findById(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (
      req.user.role === 'seller' &&
      review.sellerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only reply to reviews for your own store.',
      });
    }

    review.sellerReply = replyText;
    review.repliedAt = new Date();
    await review.save();

    return res.json({
      success: true,
      message: 'Reply sent to buyer and saved.',
      review,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save review reply.',
      error: error.message,
    });
  }
};

module.exports = {
  getSentimentAnalytics,
  replyToReview,
};
