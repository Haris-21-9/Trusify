import { Users, Repeat, RotateCcw, Award } from 'lucide-react';
import { formatPKR } from '../../../../constants/couriers';
import './LoyaltyAndReasonsCard.css';

export default function LoyaltyAndReasonsCard({
  loyaltyMetrics,
  cancellationAndReturnInsights,
}) {
  const loyalty = loyaltyMetrics || {
    totalUniqueBuyers: 0,
    repeatBuyersCount: 0,
    repeatCustomerRatePct: 0,
    averageOrdersPerBuyer: 0,
    averageVisitsPerBuyer: 0,
    topLoyalBuyers: [],
  };

  const cancellations = cancellationAndReturnInsights?.cancellationReasons || [];
  const returns = cancellationAndReturnInsights?.returnReasons || [];

  return (
    <div className="loyalty-reasons-grid">
      <section className="loyalty-card" aria-label="Client Loyalty and Repeat Visit Metrics">
        <div className="loyalty-card__head">
          <div className="loyalty-card__title-wrap">
            <div className="loyalty-card__icon">
              <Repeat size={17} />
            </div>
            <div>
              <h3>Client Loyalty &amp; Repeat Visit Frequency</h3>
              <p>Live repeat-buyer rate, visit frequency &amp; VIP retention</p>
            </div>
          </div>
          <span className="loyalty-rate-pill tabular-nums">
            {loyalty.repeatCustomerRatePct}% Repeat Rate
          </span>
        </div>

        <div className="loyalty-kpis-strip">
          <div className="loyalty-stat">
            <span>Unique Buyers</span>
            <strong className="tabular-nums">{loyalty.totalUniqueBuyers}</strong>
          </div>
          <div className="loyalty-stat">
            <span>Repeat Buyers</span>
            <strong className="tabular-nums">{loyalty.repeatBuyersCount}</strong>
          </div>
          <div className="loyalty-stat">
            <span>Avg Orders / Buyer</span>
            <strong className="tabular-nums">{loyalty.averageOrdersPerBuyer}</strong>
          </div>
          <div className="loyalty-stat">
            <span>Avg Visits / Buyer</span>
            <strong className="tabular-nums">{loyalty.averageVisitsPerBuyer}</strong>
          </div>
        </div>

        {loyalty.topLoyalBuyers.length === 0 ? (
          <div className="loyalty-empty">
            <Users size={18} />
            <span>No buyer loyalty history recorded yet.</span>
          </div>
        ) : (
          <div className="loyalty-buyers-list">
            {loyalty.topLoyalBuyers.map((buyer) => (
              <div key={buyer.customerId} className="loyalty-buyer-row">
                <div>
                  <strong>{buyer.customerName}</strong>
                  <span>
                    {buyer.orderCount} orders · {buyer.visitCount} visits
                  </span>
                </div>
                <div className="loyalty-buyer-right">
                  <span className="loyalty-tier-badge">
                    <Award size={12} />
                    <span>{buyer.tier}</span>
                  </span>
                  <strong className="tabular-nums">{formatPKR(buyer.totalSpent)}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="loyalty-card" aria-label="Cancellation and Return Reason Insights">
        <div className="loyalty-card__head">
          <div className="loyalty-card__title-wrap">
            <div className="loyalty-card__icon is-amber">
              <RotateCcw size={17} />
            </div>
            <div>
              <h3>Cancellation &amp; Return Reason Insights</h3>
              <p>Root-cause visibility into why buyers cancelled or returned orders</p>
            </div>
          </div>
        </div>

        {cancellations.length === 0 && returns.length === 0 ? (
          <div className="loyalty-empty">
            <RotateCcw size={18} />
            <span>No cancellations or return reasons recorded for your store yet.</span>
          </div>
        ) : (
          <div className="reasons-insights-list">
            {cancellations.map((item, idx) => (
              <div key={`c-${idx}`} className="reason-insight-row is-cancel">
                <div className="reason-insight-top">
                  <span className="reason-kind-pill is-cancel">Cancelled · {item.category}</span>
                  <span className="tabular-nums">{item.count}× ({formatPKR(item.amount)})</span>
                </div>
                <p>{item.reason}</p>
              </div>
            ))}
            {returns.map((item, idx) => (
              <div key={`r-${idx}`} className="reason-insight-row is-return">
                <div className="reason-insight-top">
                  <span className="reason-kind-pill is-return">Returned · {item.category}</span>
                  <span className="tabular-nums">{item.count}× ({formatPKR(item.amount)})</span>
                </div>
                <p>{item.reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
