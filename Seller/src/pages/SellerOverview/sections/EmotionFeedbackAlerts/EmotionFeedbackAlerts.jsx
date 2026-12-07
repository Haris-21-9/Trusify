import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Star,
  Send,
  AlertTriangle,
  Smile,
  Meh,
  CheckCircle2,
  Reply,
  X,
  Mic,
  Trash2,
} from 'lucide-react';
import {
  getStoredSellerSession,
  fetchSellerSentimentAnalytics,
  replyToSellerReview,
  deleteSellerReview,
} from '../../../../api/sellerApi';
import './EmotionFeedbackAlerts.css';

const QUICK_TEMPLATES = {
  negative:
    'We sincerely apologize for the inconvenience! Please accept a 15% courtesy voucher and priority free exchange via our concierge.',
  positive:
    'Thank you so much for your kind words! We are thrilled you love the craftsmanship—enjoy your order!',
  neutral:
    'Thanks for your honest feedback! Reach out anytime if you would like styling or accessory tips.',
};

const ASPECT_TOPICS = [
  { key: 'Product Quality', keywords: ['quality', 'material', 'leather', 'stitching', 'authentic', 'broken', 'damaged', 'defective', 'fake', 'size', 'fit'] },
  { key: 'Delivery Speed', keywords: ['delivery', 'delivered', 'dispatch', 'late', 'delayed', 'fast', 'quick', 'slow', 'courier', 'shipping', 'tracking'] },
  { key: 'Packaging', keywords: ['pack', 'package', 'packaging', 'box', 'sealed', 'wrapped', 'bubble', 'cracked', 'intact'] },
  { key: 'Value for Money', keywords: ['price', 'value', 'worth', 'money', 'expensive', 'cheap', 'affordable', 'overpriced', 'pkr'] },
];

const buildLocalAnalytics = (reviews = [], starFilter, filterMode, topicFilter) => {
  const totalReviews = reviews.length;
  const ratingSum = reviews.reduce((s, r) => s + Number(r.rating || 0), 0);
  const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0;
  const repliedCount = reviews.filter((r) => Boolean(r.sellerReply && r.sellerReply.trim())).length;
  const responseRatePct = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

  const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const s = Math.min(5, Math.max(1, Math.round(Number(r.rating || 0))));
    starCounts[s] += 1;
  });

  const histogram = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: starCounts[star],
    pct: totalReviews > 0 ? Math.round((starCounts[star] / totalReviews) * 100) : 0,
  }));

  const aspects = ASPECT_TOPICS.map((def) => {
    let mentions = 0;
    let positiveCount = 0;
    let negativeCount = 0;
    reviews.forEach((r) => {
      const text = String(r.comment || '').toLowerCase();
      if (def.keywords.some((kw) => text.includes(kw))) {
        mentions += 1;
        if (r.emotionTone === 'negative' || Number(r.rating) <= 2) negativeCount += 1;
        else positiveCount += 1;
      }
    });
    return {
      topic: def.key,
      mentions,
      positiveCount,
      negativeCount,
      polarity: mentions === 0 ? 'neutral' : negativeCount > positiveCount ? 'negative' : 'positive',
    };
  });

  const flaggedList = reviews.filter((r) => r.emotionTone === 'negative' || Number(r.rating) <= 2);
  const anomalySpike = {
    detected: flaggedList.length > 0,
    flaggedCount: flaggedList.length,
    message:
      flaggedList.length > 0
        ? `Negative sentiment spike detected — ${flaggedList.length} review${
            flaggedList.length === 1 ? '' : 's'
          } need follow-up`
        : '',
  };

  const topicDef = topicFilter ? ASPECT_TOPICS.find((a) => a.key === topicFilter) : null;
  const filtered = reviews.filter((r) => {
    if (starFilter && Math.round(Number(r.rating || 0)) !== starFilter) return false;
    if (filterMode === 'flagged' && r.emotionTone !== 'negative' && Number(r.rating) > 2) return false;
    if (filterMode === 'delighted' && r.emotionLabel !== 'Delighted' && Number(r.rating) < 5) return false;
    if (topicDef && !topicDef.keywords.some((kw) => String(r.comment || '').toLowerCase().includes(kw))) {
      return false;
    }
    return true;
  });

  return {
    summary: { averageRating, totalReviews, repliedCount, responseRatePct },
    histogram,
    aspects,
    anomalySpike,
    reviews: filtered.map((r) => ({
      _id: r.id || r._id,
      customerName: r.customerName,
      orderId: r.orderRef || '—',
      productName: r.productName,
      rating: Number(r.rating || 0),
      emotion: r.emotionLabel || 'Neutral',
      emotionTone: r.emotionTone || 'neutral',
      comment: r.comment,
      sellerReply: r.sellerReply || '',
      timestamp: r.timestamp || '',
    })),
  };
};

export default function EmotionFeedbackAlerts({
  sellerId,
  reviews,
  highlightedReviewId,
  onSendReply,
  onViewAllReviews,
}) {
  const [filterMode, setFilterMode] = useState('all');
  const [starFilter, setStarFilter] = useState(null);
  const [topicFilter, setTopicFilter] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [draftText, setDraftText] = useState('');
  const [submittingId, setSubmittingId] = useState(null);

  const resolvedSellerId =
    sellerId || getStoredSellerSession()?.user?._id || '';

  const loadAnalytics = useCallback(async () => {
    const { token } = getStoredSellerSession();
    if (!token || !resolvedSellerId) {
      setAnalytics(null);
      return;
    }
    try {
      const res = await fetchSellerSentimentAnalytics({
        sellerId: resolvedSellerId,
        star: starFilter,
        filter: filterMode,
        topic: topicFilter,
      });
      if (res?.success) {
        setAnalytics(res);
      }
    } catch {
      setAnalytics(null);
    }
  }, [resolvedSellerId, starFilter, filterMode, topicFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, reviews]);

  const fallback = useMemo(
    () => buildLocalAnalytics(reviews, starFilter, filterMode, topicFilter),
    [reviews, starFilter, filterMode, topicFilter]
  );

  const viewData = analytics || fallback;
  const { summary, histogram, aspects, anomalySpike } = viewData;
  const feedReviews = (viewData.reviews || []).map((r) => ({
    ...r,
    id: r._id || r.id,
    emotionTone:
      r.emotionTone ||
      (r.emotion === 'Delighted' || r.emotion === 'Satisfied'
        ? 'positive'
        : r.emotion === 'Frustrated' || r.emotion === 'Quality Concern' || Number(r.rating) <= 2
        ? 'negative'
        : 'neutral'),
  }));

  const hasActiveSubFilters = Boolean(starFilter || topicFilter);

  const openReplyBox = (review) => {
    setActiveReplyId(review.id);
    setDraftText(review.sellerReply || QUICK_TEMPLATES[review.emotionTone] || '');
  };

  const handleSubmit = async (event, reviewId) => {
    event.preventDefault();
    const text = draftText.trim();
    if (!text) return;
    setSubmittingId(reviewId);
    try {
      const { token } = getStoredSellerSession();
      if (token) {
        await replyToSellerReview(reviewId, text).catch(() => {});
      }
      if (onSendReply) {
        onSendReply(reviewId, text);
      }
      setActiveReplyId(null);
      setDraftText('');
      await loadAnalytics();
    } finally {
      setSubmittingId(null);
    }
  };

  const renderEmotionIcon = (tone) => {
    if (tone === 'positive') return <Smile size={13} />;
    if (tone === 'negative') return <AlertTriangle size={13} />;
    return <Meh size={13} />;
  };

  return (
    <section
      className="emotion-alerts-panel stagger-4"
      aria-label="AI Sentiment and Rating Analytics"
    >
      <div className="section-card-header emotion-header-wrap">
        <div>
          <div className="emotion-title-row">
            <Sparkles size={17} className="emotion-title-icon" />
            <h2 className="section-heading">AI Sentiment &amp; Rating Analytics</h2>
            <span className="emotion-live-pill">LIVE NLP</span>
          </div>
          <p className="section-subheading">
            Google Maps–style store rating breakdown, aspect chips &amp; instant buyer reply
          </p>
        </div>

        <div className="emotion-header-controls">
          <div className="emotion-segmented-filters">
            <button
              type="button"
              className={`emotion-segmented-btn ${filterMode === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilterMode('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`emotion-segmented-btn ${filterMode === 'flagged' ? 'is-active' : ''}`}
              onClick={() => setFilterMode('flagged')}
            >
              Flagged
            </button>
            <button
              type="button"
              className={`emotion-segmented-btn ${filterMode === 'delighted' ? 'is-active' : ''}`}
              onClick={() => setFilterMode('delighted')}
            >
              Delighted
            </button>
          </div>
          <button type="button" className="text-link-btn" onClick={onViewAllReviews}>
            View All Reviews
          </button>
        </div>
      </div>

      {anomalySpike?.detected && (
        <div className="emotion-spike-banner" role="alert">
          <AlertTriangle size={15} />
          <span>
            <strong>Alert:</strong> {anomalySpike.message}
          </span>
        </div>
      )}

      <div className="emotion-rating-hero">
        <div className="emotion-rating-hero__summary">
          <div className="emotion-rating-hero__score tabular-nums">
            {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : '0.0'}
          </div>
          <div className="rating-stars" aria-label={`${summary.averageRating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map((starIdx) => (
              <Star
                key={starIdx}
                size={14}
                className={
                  starIdx <= Math.round(summary.averageRating)
                    ? 'star-filled'
                    : 'star-empty'
                }
              />
            ))}
          </div>
          <span className="emotion-rating-hero__count tabular-nums">
            {summary.totalReviews} verified review{summary.totalReviews === 1 ? '' : 's'}
          </span>
          <span className="emotion-response-pill tabular-nums">
            Response Rate: {summary.responseRatePct}%
          </span>
        </div>

        <div className="emotion-histogram">
          {histogram.map((row) => {
            const isSelected = starFilter === row.star;
            return (
              <button
                key={row.star}
                type="button"
                className={`emotion-histogram-row ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setStarFilter(isSelected ? null : row.star)}
                title={`Filter ${row.star} star reviews`}
              >
                <span className="emotion-histogram-row__label tabular-nums">
                  {row.star} <Star size={11} className="star-filled" />
                </span>
                <svg
                  className="emotion-histogram-row__svg"
                  viewBox="0 0 100 8"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect
                    x="0"
                    y="0"
                    width="100"
                    height="8"
                    rx="4"
                    className="emotion-histogram-track"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={`${row.pct}%`}
                    height="8"
                    rx="4"
                    className="emotion-histogram-fill"
                  />
                </svg>
                <span className="emotion-histogram-row__count tabular-nums">
                  {row.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="emotion-aspects-bar">
        <div className="emotion-aspects-list">
          {aspects.map((aspect) => {
            const isActive = topicFilter === aspect.topic;
            return (
              <button
                key={aspect.topic}
                type="button"
                className={`emotion-aspect-chip is-${aspect.polarity} ${
                  isActive ? 'is-active' : ''
                }`}
                onClick={() => setTopicFilter(isActive ? '' : aspect.topic)}
              >
                <span>{aspect.topic}</span>
                <span className="emotion-aspect-chip__count tabular-nums">
                  {aspect.mentions}
                </span>
              </button>
            );
          })}
        </div>

        {hasActiveSubFilters && (
          <button
            type="button"
            className="emotion-reset-pill"
            onClick={() => {
              setStarFilter(null);
              setTopicFilter('');
            }}
          >
            <span>Reset Filters</span>
            <X size={12} />
          </button>
        )}
      </div>

      <div className="emotion-feed-list">
        {feedReviews.length === 0 ? (
          <div className="empty-panel-box">
            <Sparkles size={22} />
            <span>
              {summary.totalReviews === 0
                ? 'No customer feedback alerts yet. Verified buyer reviews will appear here.'
                : 'No reviews match your selected star rating or topic filter.'}
            </span>
          </div>
        ) : (
          feedReviews.slice(0, 6).map((review) => {
            const isReplying = activeReplyId === review.id;
            const isHighlighted = highlightedReviewId === review.id;

            return (
              <article
                key={review.id}
                className={`emotion-alert-card tone-${review.emotionTone} ${
                  isHighlighted ? 'is-highlighted' : ''
                }`}
              >
                <div className="emotion-card-top">
                  <div className="reviewer-identity">
                    <span className="reviewer-name">{review.customerName}</span>
                    <span className="reviewer-order tabular-nums">{review.orderId}</span>
                    <span className="reviewer-time">
                      ·{' '}
                      {review.timestamp ||
                        (review.createdAt
                          ? new Date(review.createdAt).toLocaleDateString('en-PK')
                          : '')}
                    </span>
                  </div>

                  <div className={`emotion-pill tone-${review.emotionTone}`}>
                    {renderEmotionIcon(review.emotionTone)}
                    <span>{review.emotion}</span>
                  </div>
                </div>

                <div className="emotion-product-row">
                  <span className="emotion-product-name">{review.productName}</span>
                  <div className="rating-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((starIdx) => (
                      <Star
                        key={starIdx}
                        size={12}
                        className={starIdx <= review.rating ? 'star-filled' : 'star-empty'}
                      />
                    ))}
                  </div>
                </div>

                <p className="emotion-comment-body">&ldquo;{review.comment}&rdquo;</p>

                {review.reviewType === 'audio' && (
                  <div style={{ margin: '6px 0 10px', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-canvas, #f8fafc)', border: '1px solid var(--border-subtle, #e2e8f0)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#ff5a1f', marginBottom: 4 }}>
                      <Mic size={12} />
                      <span>Audio Review ({review.audioDurationSec || 0}s)</span>
                    </div>
                    {review.audioUrl && (
                      <audio controls preload="none" src={review.audioUrl} style={{ width: '100%', height: 32 }} />
                    )}
                  </div>
                )}

                <div className="emotion-meta-footer" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {!review.sellerReply && !isReplying && (
                    <button
                      type="button"
                      className={`reply-trigger-btn tone-${review.emotionTone}`}
                      onClick={() => openReplyBox(review)}
                    >
                      <Reply size={12} />
                      <span>Reply to Buyer</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="reply-trigger-btn"
                    style={{ color: '#dc2626', borderColor: 'rgba(239,68,68,0.3)', background: '#fef2f2' }}
                    onClick={async () => {
                      await deleteSellerReview(review._id || review.id);
                      await loadAnalytics();
                    }}
                    title="Delete review and recalculate histogram"
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                </div>

                {review.sellerReply && !isReplying && (
                  <div className="sent-reply-box">
                    <div className="sent-reply-header">
                      <CheckCircle2 size={13} />
                      <span>Seller Follow-Up Sent</span>
                      <button
                        type="button"
                        className="edit-reply-link"
                        onClick={() => openReplyBox(review)}
                      >
                        Edit
                      </button>
                    </div>
                    <p className="sent-reply-text">{review.sellerReply}</p>
                  </div>
                )}

                {isReplying && (
                  <form
                    className="inline-reply-form"
                    onSubmit={(e) => handleSubmit(e, review.id)}
                  >
                    <textarea
                      rows={2}
                      className="inline-reply-textarea"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      placeholder="Write a personalized follow-up message..."
                    />
                    <div className="inline-reply-actions">
                      <button
                        type="button"
                        className="reply-cancel-btn"
                        onClick={() => setActiveReplyId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="reply-send-btn"
                        disabled={submittingId === review.id}
                      >
                        <Send size={13} />
                        <span>
                          {submittingId === review.id ? 'Sending...' : 'Send Response'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
