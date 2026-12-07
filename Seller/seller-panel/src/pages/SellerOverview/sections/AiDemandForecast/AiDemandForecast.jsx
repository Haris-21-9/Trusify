import { Sparkles, TrendingUp, PackagePlus, AlertCircle, Check } from 'lucide-react';
import './AiDemandForecast.css';

export default function AiDemandForecast({
  forecasts,
  products,
  onRestockProduct,
}) {
  const getProductStock = (productId) => {
    const match = products.find((p) => p._id === productId);
    return match ? { stock: match.stock, maxStock: match.maxStock } : { stock: 0, maxStock: 50 };
  };

  const renderMiniTrendBars = (series, urgency) => {
    const maxVal = Math.max(...series, 1);
    return (
      <svg
        className={`forecast-svg-bars tone-${urgency}`}
        viewBox="0 0 112 36"
        width="112"
        height="36"
        aria-hidden="true"
      >
        {series.map((val, idx) => {
          const barHeight = Math.max(5, Math.round((val / maxVal) * 30));
          const x = idx * 16 + 2;
          const y = 34 - barHeight;
          const isLast = idx === series.length - 1;
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width="11"
              height={barHeight}
              rx="3"
              className={isLast ? 'bar-peak' : 'bar-base'}
            />
          );
        })}
      </svg>
    );
  };

  return (
    <section className="ai-forecast-panel stagger-3" aria-label="AI Product Demand Predictions">
      <div className="section-card-header">
        <div className="section-title-group">
          <div className="section-icon-pill is-orange">
            <Sparkles size={17} />
          </div>
          <div>
            <h2 className="section-heading">AI Product Demand Predictions</h2>
            <p className="section-subheading">
              7-day purchase velocity &amp; stockout runway per SKU
            </p>
          </div>
        </div>
        <span className="ai-model-tag">Trusify Demand Engine v2.4</span>
      </div>

      <div className="forecast-cards-list">
        {forecasts.length === 0 ? (
          <div className="empty-panel-box">
            <Sparkles size={22} />
            <span>
              No AI demand forecasts yet. Add products and start selling to generate velocity insights.
            </span>
          </div>
        ) : (
          forecasts.map((item) => {
            const { stock, maxStock } = getProductStock(item.productId);
            const isRestocked = stock >= 25 && item.urgency !== 'healthy';
            const effectiveUrgency = isRestocked ? 'healthy' : item.urgency;
            const daysLeft = isRestocked
              ? (stock / item.dailyRunRate).toFixed(1)
              : item.daysToStockout;

            return (
              <article
                key={item.id}
                className={`forecast-item-card tone-${effectiveUrgency}`}
              >
                <div className="forecast-top-row">
                  <div className="forecast-product-meta">
                    <div className="forecast-badges-row">
                      <span className="forecast-sku tabular-nums">{item.sku}</span>
                      <span className={`forecast-demand-badge tabular-nums tone-${effectiveUrgency}`}>
                        <TrendingUp size={12} />
                        +{item.predictedSurgePct}% demand predicted
                      </span>
                    </div>
                    <h3 className="forecast-product-title">{item.productName}</h3>
                    <p className="forecast-headline">
                      {item.headline}
                      {item.longevityScore
                        ? ` · AI Longevity: ${item.longevityScore}% (${item.expectedLifespanMonths} mo · ${item.marketRelevanceTrend})`
                        : ''}
                    </p>
                  </div>

                  {renderMiniTrendBars(item.trendSeries, effectiveUrgency)}
                </div>

                <div className="forecast-metrics-strip">
                  <div className="forecast-stat">
                    <span className="stat-label">Stock Remaining</span>
                    <span
                      className={`stat-value tabular-nums ${
                        stock <= 10 ? 'is-urgent' : 'is-safe'
                      }`}
                    >
                      {stock} units left
                    </span>
                  </div>
                  <div className="forecast-stat">
                    <span className="stat-label">AI Run-Rate</span>
                    <span className="stat-value tabular-nums">{item.dailyRunRate}/day</span>
                  </div>
                  <div className="forecast-stat">
                    <span className="stat-label">Runway</span>
                    <span className="stat-value tabular-nums">
                      {stock <= 10 && <AlertCircle size={12} />}
                      {daysLeft} days
                    </span>
                  </div>

                  <div className="forecast-cta-wrap">
                    <progress
                      className={`runway-progress tone-${effectiveUrgency}`}
                      value={Math.min(stock, maxStock)}
                      max={maxStock}
                      aria-label={`${item.productName} stock level`}
                    />
                    <button
                      type="button"
                      className={`restock-action-btn ${isRestocked ? 'is-done' : ''}`}
                      onClick={() => onRestockProduct(item.productId, item.recommendedRestock)}
                    >
                      {isRestocked ? <Check size={14} /> : <PackagePlus size={14} />}
                      <span>
                        {isRestocked
                          ? 'Stock Replenished'
                          : `Restock +${item.recommendedRestock}`}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
