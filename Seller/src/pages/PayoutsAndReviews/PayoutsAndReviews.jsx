import { useState } from 'react';
import {
  Download,
  Landmark,
  CheckCircle2,
  Clock,
  Star,
  Send,
  Sparkles,
  Smile,
  Meh,
  AlertTriangle,
} from 'lucide-react';
import './PayoutsAndReviews.css';
import { formatPKR } from '../../constants/couriers';

const SENTIMENT_FILTERS = [
  { id: 'all', label: 'All Reviews' },
  { id: 'positive', label: 'Delighted' },
  { id: 'neutral', label: 'Satisfied' },
  { id: 'negative', label: 'Frustrated' },
];

export default function PayoutsAndReviews({
  kpiSummary,
  storeProfile,
  reviews,
  searchQuery = '',
  weeklySeries = [],
  payoutCycles = [],
  onSendReply,
  onExportLedger,
}) {
  const [toneFilter, setToneFilter] = useState('all');
  const [replyTargetId, setReplyTargetId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const q = searchQuery.trim().toLowerCase();
  const filteredReviews = reviews.filter((rev) => {
    const matchesTone = toneFilter === 'all' || rev.emotionTone === toneFilter;
    const matchesSearch =
      !q ||
      (rev.customerName || '').toLowerCase().includes(q) ||
      (rev.productName || '').toLowerCase().includes(q) ||
      (rev.comment || '').toLowerCase().includes(q);
    return matchesTone && matchesSearch;
  });

  const positiveCount = reviews.filter((r) => r.emotionTone === 'positive').length;
  const neutralCount = reviews.filter((r) => r.emotionTone === 'neutral').length;
  const negativeCount = reviews.filter((r) => r.emotionTone === 'negative').length;
  const totalReviews = reviews.length;

  const maxWeeklyGross = Math.max(...weeklySeries.map((w) => w.gross), 1);

  const handleCsvDownload = () => {
    const header = [
      'Cycle ID',
      'Period',
      'Sub-Orders',
      'Gross Sales (PKR)',
      'Trusify Commission (PKR)',
      'Refunds Adjusted (PKR)',
      'Net Balance Owed (PKR)',
      'Status',
      'Reference',
    ].join(',');
    const rows = payoutCycles.map((row) =>
      [
        row.cycleId,
        `"${row.period}"`,
        row.ordersCount,
        row.grossSales.toFixed(2),
        row.commissionDeducted.toFixed(2),
        row.refundsAdjusted.toFixed(2),
        row.netBalanceOwed.toFixed(2),
        `"${row.status}"`,
        row.reference,
      ].join(',')
    );
    const csvBlob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(csvBlob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `trusify-vendor-ledger-${storeProfile.storeCode}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onExportLedger();
  };

  const handleReplySubmit = (event, reviewId) => {
    event.preventDefault();
    if (!replyText.trim()) return;
    onSendReply(reviewId, replyText.trim());
    setReplyTargetId(null);
    setReplyText('');
  };

  const renderToneIcon = (tone) => {
    if (tone === 'positive') return <Smile size={13} />;
    if (tone === 'negative') return <AlertTriangle size={13} />;
    return <Meh size={13} />;
  };

  return (
    <div className="payouts-reviews-page">
      {/* Top Payout Summary + Native SVG Weekly Breakdown */}
      <div className="payout-hero-grid">
        <section className="ledger-summary-card stagger-1">
          <div className="ledger-card-top">
            <div>
              <span className="ledger-eyebrow">Monthly Payout Cycle · {storeProfile.payoutCycleLabel}</span>
              <h2 className="ledger-title">Transparent Vendor Reporting Ledger</h2>
            </div>
            <button type="button" className="export-csv-btn" onClick={handleCsvDownload}>
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="ledger-equation-grid">
            <div className="equation-box">
              <span className="eq-label">Total Gross Sales</span>
              <span className="eq-value tabular-nums">
                {formatPKR(kpiSummary.grossSales)}
              </span>
              <span className="eq-sub">{kpiSummary.totalSubOrders || 0} fulfilled sub-orders</span>
            </div>

            <div className="equation-box is-deduction">
              <span className="eq-label">Commission Deducted ({kpiSummary.commissionRatePct}%)</span>
              <span className="eq-value tabular-nums">
                -{formatPKR(kpiSummary.commissionDeducted)}
              </span>
              <span className="eq-sub">Trusify platform &amp; AI CRM fee</span>
            </div>

            <div className="equation-box is-net">
              <span className="eq-label">Net Balance Owed</span>
              <span className="eq-value tabular-nums">
                {formatPKR(kpiSummary.netBalanceOwed)}
              </span>
              <span className="eq-sub">Scheduled {storeProfile.nextPayoutDate}</span>
            </div>
          </div>

          <div className="payout-bank-strip">
            <div className="bank-strip-left">
              <Landmark size={16} />
              <span>Settlement Account: <strong>{storeProfile.payoutMethod}</strong></span>
            </div>
            <span className="settlement-status-pill">
              <Clock size={13} />
              Auto-payout enabled
            </span>
          </div>
        </section>

        {/* Native SVG Grouped Bar Chart */}
        <section className="revenue-chart-card stagger-2" aria-label="Weekly Sales vs Commission Chart">
          <div className="chart-header-row">
            <div>
              <h3 className="chart-heading">Weekly Revenue &amp; Net Earnings</h3>
              <p className="chart-subheading">
                Gross sales vs. net payout after {kpiSummary.commissionRatePct}% fee
              </p>
            </div>
            <div className="chart-legend">
              <span className="legend-item">
                <i className="legend-dot is-slate" />
                Gross
              </span>
              <span className="legend-item">
                <i className="legend-dot is-orange" />
                Net Payout
              </span>
            </div>
          </div>

          {weeklySeries.length === 0 ? (
            <div className="empty-panel-box">
              <span>No weekly revenue data yet. Sales will chart here once orders arrive.</span>
            </div>
          ) : (
            <svg
              className="weekly-svg-chart"
              viewBox="0 0 420 175"
              role="img"
              aria-label="Grouped weekly gross sales and net vendor payout bar chart"
            >
              {[0, 1, 2, 3].map((lineIdx) => {
                const y = 20 + lineIdx * 36;
                return (
                  <line
                    key={lineIdx}
                    x1="36"
                    y1={y}
                    x2="404"
                    y2={y}
                    className="svg-grid-line"
                  />
                );
              })}

              {weeklySeries.map((week, idx) => {
                const groupX = 56 + idx * 88;
                const grossH = Math.round((week.gross / maxWeeklyGross) * 108);
                const netH = Math.round((week.net / maxWeeklyGross) * 108);
                const baseLineY = 138;

                return (
                  <g key={week.label}>
                    <rect
                      x={groupX}
                      y={baseLineY - grossH}
                      width="22"
                      height={grossH}
                      rx="5"
                      className="svg-bar-gross"
                    />
                    <rect
                      x={groupX + 26}
                      y={baseLineY - netH}
                      width="22"
                      height={netH}
                      rx="5"
                      className="svg-bar-net"
                    />
                    <text
                      x={groupX + 24}
                      y="158"
                      textAnchor="middle"
                      className="svg-axis-label"
                    >
                      {week.label}
                    </text>
                    <text
                      x={groupX + 24}
                      y={baseLineY - grossH - 6}
                      textAnchor="middle"
                      className="svg-value-label"
                    >
                      PKR {(week.net / 1000).toFixed(1)}k
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </section>
      </div>

      {/* Payout Cycles Table */}
      <section className="ledger-history-card stagger-3">
        <div className="ledger-history-header">
          <h3 className="chart-heading">Monthly Payout Settlement Cycles</h3>
          <span className="ledger-note">All figures verified against vendor sub-order splits</span>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Cycle ID</th>
                <th>Billing Period</th>
                <th>Sub-Orders</th>
                <th>Gross Sales</th>
                <th>Trusify Commission</th>
                <th>Refund Adjustments</th>
                <th>Net Balance Owed</th>
                <th>Payout Status</th>
              </tr>
            </thead>
            <tbody>
              {payoutCycles.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-muted">
                    No payout settlement cycles yet.
                  </td>
                </tr>
              ) : (
                payoutCycles.map((cycle) => {
                  const isPaid = cycle.status === 'Paid Out';
                  return (
                    <tr key={cycle.cycleId}>
                      <td className="tabular-nums font-bold">{cycle.cycleId}</td>
                      <td>{cycle.period}</td>
                      <td className="tabular-nums">{cycle.ordersCount}</td>
                      <td className="tabular-nums">{formatPKR(cycle.grossSales)}</td>
                      <td className="tabular-nums text-amber">-{formatPKR(cycle.commissionDeducted)}</td>
                      <td className="tabular-nums text-muted">-{formatPKR(cycle.refundsAdjusted)}</td>
                      <td className="tabular-nums text-emerald font-bold">
                        {formatPKR(cycle.netBalanceOwed)}
                      </td>
                      <td>
                        <span className={`cycle-status-pill ${isPaid ? 'is-paid' : 'is-scheduled'}`}>
                          {isPaid ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {cycle.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Customer Reviews Summary + Emotion Stream */}
      <section className="reviews-ledger-card stagger-4">
        <div className="reviews-header-bar">
          <div>
            <h3 className="chart-heading">Customer Reviews &amp; AI Emotion Summary</h3>
            <p className="chart-subheading">
              Real-time sentiment distribution across your verified sub-orders
            </p>
          </div>

          <div className="sentiment-filter-pills">
            {SENTIMENT_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`sentiment-filter-btn ${toneFilter === filter.id ? 'is-active' : ''}`}
                onClick={() => setToneFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Native SVG Horizontal Sentiment Distribution Bar */}
        <div className="sentiment-distribution-box">
          <svg
            className="sentiment-stacked-svg"
            viewBox="0 0 600 14"
            preserveAspectRatio="none"
            aria-label="Sentiment ratio bar"
          >
            {totalReviews > 0 && (
              <>
                <rect
                  x="0"
                  y="0"
                  width={(positiveCount / totalReviews) * 600}
                  height="14"
                  rx="4"
                  className="seg-positive"
                />
                <rect
                  x={(positiveCount / totalReviews) * 600}
                  y="0"
                  width={(neutralCount / totalReviews) * 600}
                  height="14"
                  className="seg-neutral"
                />
                <rect
                  x={((positiveCount + neutralCount) / totalReviews) * 600}
                  y="0"
                  width={(negativeCount / totalReviews) * 600}
                  height="14"
                  rx="4"
                  className="seg-negative"
                />
              </>
            )}
          </svg>

          <div className="sentiment-counts-row">
            <span className="count-chip is-emerald tabular-nums">
              Delighted: {positiveCount}
            </span>
            <span className="count-chip is-amber tabular-nums">
              Satisfied: {neutralCount}
            </span>
            <span className="count-chip is-rose tabular-nums">
              Frustrated: {negativeCount}
            </span>
          </div>
        </div>

        <div className="full-reviews-grid">
          {filteredReviews.length === 0 ? (
            <div className="empty-panel-box">
              <span>No customer reviews yet.</span>
            </div>
          ) : (
            filteredReviews.map((review) => {
            const isEditingReply = replyTargetId === review.id;
            return (
              <article
                key={review.id}
                className={`review-ledger-item tone-${review.emotionTone}`}
              >
                <div className="review-item-top">
                  <div>
                    <span className="review-author-name">{review.customerName}</span>
                    <span className="review-order-ref tabular-nums"> · {review.orderRef}</span>
                  </div>
                  <span className={`review-emotion-badge tone-${review.emotionTone}`}>
                    {renderToneIcon(review.emotionTone)}
                    {review.emotionLabel}
                  </span>
                </div>

                <div className="review-product-line">
                  <span>{review.productName}</span>
                  <div className="review-stars-inline">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={12}
                        className={n <= review.rating ? 'star-on' : 'star-off'}
                      />
                    ))}
                  </div>
                </div>

                <p className="review-quote">&ldquo;{review.comment}&rdquo;</p>

                <div className="review-bottom-bar">
                  <span className="review-ai-meta">
                    <Sparkles size={11} />
                    {review.aspectTag} · {review.timestamp}
                  </span>
                  {!review.sellerReply && !isEditingReply && (
                    <button
                      type="button"
                      className="review-reply-cta"
                      onClick={() => {
                        setReplyTargetId(review.id);
                        setReplyText('');
                      }}
                    >
                      <Send size={12} />
                      <span>Reply</span>
                    </button>
                  )}
                </div>

                {review.sellerReply && !isEditingReply && (
                  <div className="review-reply-saved">
                    <strong>Your Response:</strong> {review.sellerReply}
                  </div>
                )}

                  {isEditingReply && (
                    <form
                      className="review-reply-form"
                      onSubmit={(e) => handleReplySubmit(e, review.id)}
                    >
                      <input
                        type="text"
                        placeholder="Type your response to this buyer..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <button type="submit">Send</button>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
