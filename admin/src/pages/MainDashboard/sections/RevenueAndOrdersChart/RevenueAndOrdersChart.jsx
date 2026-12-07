import { useState, useEffect, useMemo } from 'react';
import { BarChart3, ArrowUpRight } from 'lucide-react';
import { formatCurrencyPKR } from '../../../../utils/formatters';
import './RevenueAndOrdersChart.css';

export default function RevenueAndOrdersChart({
  dateRange,
  overviewMetrics,
  vendors,
  orders,
}) {
  const series = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    const grouped = new Map();
    orders.forEach((order) => {
      const label = order.createdAt || 'Order';
      const current = grouped.get(label) || {
        label,
        grossSales: 0,
        commission: 0,
        orders: 0,
      };
      current.grossSales += Number(order.amount || 0);
      current.commission += Number(order.commissionAmount || 0);
      current.orders += 1;
      grouped.set(label, current);
    });
    return Array.from(grouped.values());
  }, [orders]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [showOrdersLine, setShowOrdersLine] = useState(true);

  useEffect(() => {
    setActiveIndex(Math.max(0, series.length - 1));
  }, [dateRange, series.length]);

  const totalGross = Number(
    overviewMetrics?.grossPlatformRevenue ??
      series.reduce((sum, item) => sum + item.grossSales, 0)
  );
  const totalCommission = Number(
    overviewMetrics?.totalCommissions ??
      series.reduce((sum, item) => sum + item.commission, 0)
  );
  const totalOrders = Number(
    overviewMetrics?.totalSubOrders ??
      series.reduce((sum, item) => sum + item.orders, 0)
  );
  const pendingPayouts = vendors
    .filter((vendor) => vendor.payoutStatus === 'Pending')
    .reduce((sum, vendor) => sum + Number(vendor.pendingPayout || 0), 0);

  const maxGross = Math.max(...series.map((item) => item.grossSales), 1);
  const maxOrders = Math.max(...series.map((item) => item.orders), 1);

  const chartWidth = 620;
  const chartHeight = 230;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 34;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = series.length > 0 ? plotWidth / series.length : plotWidth;
  const barWidth = Math.min(28, Math.max(18, slotWidth * 0.24));

  const trendPoints = series.map((item, idx) => {
    const cx = padLeft + slotWidth * idx + slotWidth / 2;
    const cy = padTop + plotHeight - (item.orders / maxOrders) * (plotHeight * 0.85);
    return { cx, cy, orders: item.orders };
  });

  const trendPath = trendPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.cx} ${pt.cy}`)
    .join(' ');

  const activePoint = series[activeIndex] || series[series.length - 1] || null;

  return (
    <section
      className="revenue-chart-card"
      aria-label="Gross Sales versus Platform Commission"
    >
      <div className="revenue-chart-card__header">
        <div>
          <div className="revenue-chart-card__title-row">
            <BarChart3 size={18} className="revenue-chart-card__icon" />
            <h2 className="revenue-chart-card__title">
              Revenue & Commission Ledger
            </h2>
          </div>
          <p className="revenue-chart-card__subtitle">
            Gross platform sales vs. net commission deducted & order velocity
          </p>
        </div>

        <button
          type="button"
          className={`revenue-chart-card__toggle ${
            showOrdersLine ? 'is-active' : ''
          }`}
          onClick={() => setShowOrdersLine((prev) => !prev)}
        >
          <ArrowUpRight size={14} />
          {showOrdersLine ? 'Orders Trend: ON' : 'Orders Trend: OFF'}
        </button>
      </div>

      <div className="revenue-chart-card__summary-strip">
        <div className="revenue-chart-card__stat">
          <span>Gross Revenue</span>
          <strong className="tabular-nums">{formatCurrencyPKR(totalGross)}</strong>
        </div>
        <div className="revenue-chart-card__stat">
          <span>Net Commission</span>
          <strong className="tabular-nums revenue-chart-card__stat--accent">
            {formatCurrencyPKR(totalCommission)}
          </strong>
        </div>
        <div className="revenue-chart-card__stat">
          <span>Orders Received</span>
          <strong className="tabular-nums">
            {totalOrders.toLocaleString('en-PK')}
          </strong>
        </div>
        <div className="revenue-chart-card__stat">
          <span>Pending Payouts</span>
          <strong className="tabular-nums">
            {formatCurrencyPKR(pendingPayouts)}
          </strong>
        </div>
      </div>

      {series.length === 0 ? (
        <div
          style={{
            padding: '44px 16px',
            textAlign: 'center',
            color: 'var(--text-tertiary)',
            fontSize: '0.84rem',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          No revenue or order history recorded yet. Live chart data will appear here once orders are placed.
        </div>
      ) : (
        <>
          <div className="revenue-chart-card__legend-row">
            <div className="revenue-chart-card__legend">
              <span className="revenue-chart-card__legend-item">
                <i className="legend-dot legend-dot--gross" />
                Gross Sales
              </span>
              <span className="revenue-chart-card__legend-item">
                <i className="legend-dot legend-dot--commission" />
                Commission Earned (8x scale)
              </span>
              {showOrdersLine && (
                <span className="revenue-chart-card__legend-item">
                  <i className="legend-dot legend-dot--orders" />
                  Order Volume Trend
                </span>
              )}
            </div>

            {activePoint && (
              <div className="revenue-chart-card__inspector tabular-nums">
                <strong>{activePoint.label}:</strong>{' '}
                {formatCurrencyPKR(activePoint.grossSales)} gross •{' '}
                <span>{formatCurrencyPKR(activePoint.commission)} fee</span> •{' '}
                {activePoint.orders} orders
              </div>
            )}
          </div>

          <div className="revenue-chart-card__svg-wrap">
            <svg
              className="revenue-chart-card__svg"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label="Interactive dual bar and order trend chart"
            >
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const y = padTop + plotHeight * (1 - step);
                const gridValue = Math.round((maxGross * step) / 1000);
                return (
                  <g key={step}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      className="chart-grid-line"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="chart-axis-text tabular-nums"
                    >
                      {gridValue >= 1000
                        ? `${(gridValue / 1000).toFixed(1)}M`
                        : `${gridValue}K`}
                    </text>
                  </g>
                );
              })}

              <line
                x1={padLeft}
                y1={padTop + plotHeight}
                x2={chartWidth - padRight}
                y2={padTop + plotHeight}
                className="chart-baseline"
              />

              {series.map((item, idx) => {
                const slotStart = padLeft + idx * slotWidth;
                const center = slotStart + slotWidth / 2;
                const grossHeight = Math.max(
                  8,
                  (item.grossSales / maxGross) * plotHeight
                );
                const commHeight = Math.max(
                  8,
                  Math.min(
                    plotHeight,
                    ((item.commission * 8) / maxGross) * plotHeight
                  )
                );
                const isSelected = idx === activeIndex;

                return (
                  <g
                    key={item.label}
                    className={`chart-bar-group ${isSelected ? 'is-selected' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                  >
                    <rect
                      x={slotStart + 4}
                      y={padTop}
                      width={slotWidth - 8}
                      height={plotHeight}
                      rx="8"
                      className="chart-hover-band"
                    />

                    <rect
                      x={center - barWidth - 3}
                      y={padTop + plotHeight - grossHeight}
                      width={barWidth}
                      height={grossHeight}
                      rx="6"
                      className="chart-bar-gross"
                    />

                    <rect
                      x={center + 3}
                      y={padTop + plotHeight - commHeight}
                      width={barWidth}
                      height={commHeight}
                      rx="6"
                      className="chart-bar-commission"
                    />

                    <text
                      x={center}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      className="chart-label-text"
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}

              {showOrdersLine && trendPoints.length > 1 && (
                <g className="chart-trend-layer">
                  <path d={trendPath} className="chart-trend-path" />
                  {trendPoints.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={pt.cx}
                      cy={pt.cy}
                      r={idx === activeIndex ? 5.5 : 4}
                      className={`chart-trend-dot ${
                        idx === activeIndex ? 'is-selected' : ''
                      }`}
                    />
                  ))}
                </g>
              )}
            </svg>
          </div>
        </>
      )}
    </section>
  );
}
