import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Flag,
  Eye,
  CheckCircle2,
  AlertTriangle,
  SmilePlus,
  Star,
  X,
  Trash2,
  Mic,
} from 'lucide-react';
import {
  fetchSentimentAnalyticsApi,
  getAuthToken,
  updateVendorStatusApi,
  deleteReviewApi,
} from '../../../../api/adminApi';
import ConfirmActionModal from '../../../../components/ConfirmActionModal/ConfirmActionModal';
import './AiSentimentAlerts.css';

const ASPECT_TOPICS = [
  { key: 'Product Quality', keywords: ['quality', 'material', 'leather', 'stitching', 'authentic', 'broken', 'damaged', 'defective', 'fake', 'size', 'fit'] },
  { key: 'Delivery Speed', keywords: ['delivery', 'delivered', 'dispatch', 'late', 'delayed', 'fast', 'quick', 'slow', 'courier', 'shipping', 'tracking'] },
  { key: 'Packaging', keywords: ['pack', 'package', 'packaging', 'box', 'sealed', 'wrapped', 'bubble', 'cracked', 'intact'] },
  { key: 'Value for Money', keywords: ['price', 'value', 'worth', 'money', 'expensive', 'cheap', 'affordable', 'overpriced', 'pkr'] },
];

const buildFallbackAnalytics = (alerts = [], starFilter, filterMode, topicFilter) => {
  const totalReviews = alerts.length;
  const normalized = alerts.map((a) => ({
    _id: a._id,
    vendorId: a.vendorId,
    vendorName: a.vendorName || 'Vendor Store',
    customerName: a.customerName || 'Customer',
    orderId: a.orderId || '—',
    rating: Number(a.rating ?? (a.emotion === 'Delighted' ? 5 : a.severity === 'critical' ? 1 : 2)),
    emotion: a.emotion || 'Quality Concern',
    severity: a.severity || 'warning',
    confidence: a.confidence || '90%',
    comment: a.reviewText || a.comment || '',
    sellerReply: a.sellerReply || '',
    resolved: Boolean(a.resolved),
    timestamp: a.timestamp || '',
  }));

  const ratingSum = normalized.reduce((s, r) => s + r.rating, 0);
  const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0;
  const repliedCount = normalized.filter((r) => Boolean(r.sellerReply)).length;
  const responseRatePct = totalReviews > 0 ? Math.round((repliedCount / totalReviews) * 100) : 0;

  const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  normalized.forEach((r) => {
    const s = Math.min(5, Math.max(1, Math.round(r.rating)));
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
    normalized.forEach((r) => {
      const text = r.comment.toLowerCase();
      if (def.keywords.some((kw) => text.includes(kw))) {
        mentions += 1;
        if (r.rating <= 2 || r.severity !== 'positive') negativeCount += 1;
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

  const unresolvedFlagged = normalized.filter((r) => !r.resolved && r.severity !== 'positive');
  const anomalySpike = {
    detected: unresolvedFlagged.length > 0,
    flaggedCount: unresolvedFlagged.length,
    message:
      unresolvedFlagged.length > 0
        ? `Negative sentiment spike detected — ${unresolvedFlagged.length} review${
            unresolvedFlagged.length === 1 ? '' : 's'
          } flagged for review`
        : '',
  };

  const topicDef = topicFilter ? ASPECT_TOPICS.find((a) => a.key === topicFilter) : null;
  const reviews = normalized.filter((r) => {
    if (starFilter && Math.round(r.rating) !== starFilter) return false;
    if (filterMode === 'attention' || filterMode === 'flagged') {
      if (r.resolved || r.severity === 'positive') return false;
    } else if (filterMode === 'delighted') {
      if (r.emotion !== 'Delighted' && r.rating < 5) return false;
    }
    if (topicDef && !topicDef.keywords.some((kw) => r.comment.toLowerCase().includes(kw))) {
      return false;
    }
    return true;
  });

  return {
    summary: { averageRating, totalReviews, repliedCount, responseRatePct },
    histogram,
    aspects,
    anomalySpike,
    reviews,
  };
};

export default function AiSentimentAlerts({
  alerts,
  vendors,
  onInspectVendor,
  onFlagVendor,
  onResolveAlert,
  onReviewDeleted,
}) {
  const [filter, setFilter] = useState('all');
  const [starFilter, setStarFilter] = useState(null);
  const [topicFilter, setTopicFilter] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [flaggingVendorId, setFlaggingVendorId] = useState(null);
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [deletingReview, setDeletingReview] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!getAuthToken()) {
      setAnalytics(null);
      return;
    }
    try {
      const apiFilter = filter === 'attention' ? 'flagged' : filter;
      const res = await fetchSentimentAnalyticsApi({
        star: starFilter,
        filter: apiFilter,
        topic: topicFilter,
      });
      if (res?.success) {
        setAnalytics(res);
      }
    } catch {
      setAnalytics(null);
    }
  }, [filter, starFilter, topicFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, alerts]);

  const fallback = useMemo(
    () => buildFallbackAnalytics(alerts, starFilter, filter, topicFilter),
    [alerts, starFilter, filter, topicFilter]
  );

  const viewData = analytics || fallback;
  const { summary, histogram, aspects, anomalySpike, reviews } = viewData;
  const hasActiveSubFilters = Boolean(starFilter || topicFilter);

  const getVendorStatus = (vendorId, fallbackStatus) => {
    const found = vendors.find((v) => v._id === vendorId);
    return found ? found.status : fallbackStatus || 'Approved';
  };

  const handleFlagClick = async (vendorId, reviewId) => {
    if (!vendorId) return;
    setFlaggingVendorId(vendorId);
    try {
      if (getAuthToken()) {
        await updateVendorStatusApi(vendorId, { storeStatus: 'flagged' });
      }
      if (onFlagVendor) {
        await onFlagVendor(vendorId, reviewId);
      }
      await loadAnalytics();
    } finally {
      setFlaggingVendorId(null);
    }
  };

  const handleResetSubFilters = () => {
    setStarFilter(null);
    setTopicFilter('');
  };

  const handleConfirmDeleteReview = async () => {
    if (!reviewToDelete?._id || deletingReview) return;
    setDeletingReview(true);
    try {
      await deleteReviewApi(reviewToDelete._id);
      await loadAnalytics();
      if (onReviewDeleted) await onReviewDeleted(reviewToDelete._id);
      setReviewToDelete(null);
    } finally {
      setDeletingReview(false);
    }
  };

  return (
    <section
      className="sentiment-card"
      aria-label="AI Sentiment and Rating Analytics"
    >
      <div className="sentiment-card__header">
        <div>
          <div className="sentiment-card__title-row">
            <Sparkles size={17} className="sentiment-card__icon" />
            <h2 className="sentiment-card__title">AI Sentiment &amp; Rating Analytics</h2>
            <span className="sentiment-card__live-pill">LIVE NLP</span>
          </div>
          <p className="sentiment-card__subtitle">
            Google Maps–style star distribution, NLP topic extraction &amp; automated vendor flagging
          </p>
        </div>

        <div className="sentiment-card__filters">
          <button
            type="button"
            className={`sentiment-card__filter ${filter === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            type="button"
            className={`sentiment-card__filter ${filter === 'attention' ? 'is-active' : ''}`}
            onClick={() => setFilter('attention')}
          >
            Flagged
          </button>
          <button
            type="button"
            className={`sentiment-card__filter ${filter === 'delighted' ? 'is-active' : ''}`}
            onClick={() => setFilter('delighted')}
          >
            Delighted
          </button>
        </div>
      </div>

      {anomalySpike?.detected && (
        <div className="sentiment-spike-banner" role="alert">
          <AlertTriangle size={15} />
          <span>
            <strong>Alert:</strong> {anomalySpike.message}
          </span>
        </div>
      )}

      <div className="sentiment-hero">
        <div className="sentiment-hero__score-col">
          <div className="sentiment-hero__score-value tabular-nums">
            {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : '0.0'}
          </div>
          <div
            className="sentiment-hero__stars"
            aria-label={`Average rating ${summary.averageRating} out of 5`}
          >
            {[1, 2, 3, 4, 5].map((starIdx) => (
              <Star
                key={starIdx}
                size={14}
                className={
                  starIdx <= Math.round(summary.averageRating)
                    ? 'star-icon-filled'
                    : 'star-icon-empty'
                }
              />
            ))}
          </div>
          <span className="sentiment-hero__count tabular-nums">
            {summary.totalReviews} verified review{summary.totalReviews === 1 ? '' : 's'}
          </span>
          <span className="sentiment-hero__response-pill tabular-nums">
            Vendor Response: {summary.responseRatePct}%
          </span>
        </div>

        <div className="sentiment-hero__histogram">
          {histogram.map((row) => {
            const isSelected = starFilter === row.star;
            return (
              <button
                key={row.star}
                type="button"
                className={`histogram-row ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setStarFilter(isSelected ? null : row.star)}
                title={`Filter by ${row.star} star reviews`}
              >
                <span className="histogram-row__label tabular-nums">
                  {row.star} <Star size={11} className="star-icon-filled" />
                </span>
                <svg
                  className="histogram-row__bar-svg"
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
                    className="histogram-bar-track"
                  />
                  <rect
                    x="0"
                    y="0"
                    width={`${row.pct}%`}
                    height="8"
                    rx="4"
                    className="histogram-bar-fill"
                  />
                </svg>
                <span className="histogram-row__count tabular-nums">
                  {row.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="sentiment-aspects-row">
        <div className="sentiment-aspects-list">
          {aspects.map((aspect) => {
            const isActive = topicFilter === aspect.topic;
            return (
              <button
                key={aspect.topic}
                type="button"
                className={`aspect-chip aspect-chip--${aspect.polarity} ${
                  isActive ? 'is-active' : ''
                }`}
                onClick={() =>
                  setTopicFilter(isActive ? '' : aspect.topic)
                }
              >
                <span>{aspect.topic}</span>
                <span className="aspect-chip__count tabular-nums">
                  {aspect.mentions}
                </span>
              </button>
            );
          })}
        </div>

        {hasActiveSubFilters && (
          <button
            type="button"
            className="sentiment-reset-btn"
            onClick={handleResetSubFilters}
          >
            <span>Reset Filters</span>
            <X size={12} />
          </button>
        )}
      </div>

      <div className="sentiment-card__feed">
        {reviews.length === 0 ? (
          <div className="sentiment-card__empty">
            <CheckCircle2 size={20} />
            <div>
              {summary.totalReviews === 0
                ? 'No AI sentiment alerts recorded yet.'
                : 'No reviews match the selected rating, topic, or filter.'}
            </div>
          </div>
        ) : (
          reviews.map((alert, idx) => {
            const vendorStatus = getVendorStatus(alert.vendorId, alert.vendorStatus);
            const isPositive =
              alert.emotion === 'Delighted' || alert.severity === 'positive';
            const toneClass = isPositive
              ? 'positive'
              : alert.severity === 'critical'
              ? 'critical'
              : 'warning';
            const isFlagged = String(vendorStatus).toLowerCase() === 'flagged';

            return (
              <article
                key={alert._id}
                className={`sentiment-alert sentiment-alert--${toneClass} sentiment-alert--delay-${
                  idx % 5
                }`}
              >
                <div className="sentiment-alert__top">
                  <div className="sentiment-alert__badges">
                    <span
                      className={`sentiment-alert__emotion sentiment-alert__emotion--${toneClass}`}
                    >
                      {isPositive ? (
                        <SmilePlus size={12} />
                      ) : (
                        <AlertTriangle size={12} />
                      )}
                      {alert.emotion}
                    </span>
                    <span className="sentiment-alert__stars tabular-nums">
                      {alert.rating} ★
                    </span>
                    <span className="sentiment-alert__confidence tabular-nums">
                      {alert.confidence} AI conf.
                    </span>
                  </div>
                  <span className="sentiment-alert__time">
                    {alert.timestamp ||
                      (alert.createdAt
                        ? new Date(alert.createdAt).toLocaleDateString('en-PK')
                        : '')}
                  </span>
                </div>

                <div className="sentiment-alert__meta">
                  <strong>{alert.vendorName}</strong>
                  <span>•</span>
                  <span className="tabular-nums">{alert.orderId}</span>
                  <span>•</span>
                  <span>{alert.customerName}</span>
                </div>

                <p className="sentiment-alert__copy">
                  “{alert.comment || alert.reviewText}”
                </p>

                {alert.reviewType === 'audio' && (
                  <div className="sentiment-audio-box">
                    <span className="sentiment-audio-badge">
                      <Mic size={12} />
                      <span>Audio Review ({alert.audioDurationSec || 0}s)</span>
                    </span>
                    {alert.audioUrl && (
                      <audio
                        controls
                        preload="none"
                        className="sentiment-audio-player"
                        src={alert.audioUrl}
                      />
                    )}
                  </div>
                )}

                <div className="sentiment-alert__actions">
                  <button
                    type="button"
                    className="sentiment-alert__btn sentiment-alert__btn--inspect"
                    onClick={() => onInspectVendor(alert.vendorId)}
                  >
                    <Eye size={13} />
                    Inspect Store
                  </button>

                  {!isPositive && (
                    <>
                      <button
                        type="button"
                        className="sentiment-alert__btn sentiment-alert__btn--flag"
                        onClick={() => handleFlagClick(alert.vendorId, alert._id)}
                        disabled={isFlagged || flaggingVendorId === alert.vendorId}
                      >
                        <Flag size={13} />
                        {isFlagged
                          ? 'Vendor Flagged'
                          : flaggingVendorId === alert.vendorId
                          ? 'Flagging...'
                          : 'Flag Vendor'}
                      </button>

                      {!alert.resolved && (
                        <button
                          type="button"
                          className="sentiment-alert__btn sentiment-alert__btn--resolve"
                          onClick={() => onResolveAlert(alert._id)}
                          title="Dismiss alert"
                        >
                          <CheckCircle2 size={13} />
                          Acknowledge
                        </button>
                      )}
                    </>
                  )}

                  {getAuthToken() && (
                    <button
                      type="button"
                      className="sentiment-alert__btn sentiment-alert__btn--delete"
                      onClick={() => setReviewToDelete(alert)}
                      title="Delete review and recalculate histogram"
                    >
                      <Trash2 size={13} />
                      Delete Review
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      <ConfirmActionModal
        isOpen={Boolean(reviewToDelete)}
        tone="danger"
        loading={deletingReview}
        title="Delete Customer Review?"
        message="This permanently removes the review from MongoDB and immediately recalculates the 5-star rating histogram, product rating, and seller sentiment score."
        confirmLabel="Delete Review"
        onCancel={() => setReviewToDelete(null)}
        onConfirm={handleConfirmDeleteReview}
      />
    </section>
  );
}
