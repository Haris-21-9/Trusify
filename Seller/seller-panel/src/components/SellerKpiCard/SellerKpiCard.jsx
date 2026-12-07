import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import './SellerKpiCard.css';

export default function SellerKpiCard({
  label,
  value,
  subValue,
  trendText,
  trendPositive = true,
  tone = 'orange',
  icon: Icon,
  sparkline = [],
  staggerClass = 'stagger-1',
}) {
  const buildSparklinePoints = (series) => {
    if (!series.length) return '';
    const min = Math.min(...series);
    const max = Math.max(...series);
    const isFlat = max === min;
    const span = max - min || 1;
    const width = 220;
    const height = 32;
    return series
      .map((point, index) => {
        const x = (index / Math.max(series.length - 1, 1)) * width;
        const y = isFlat
          ? height / 2
          : height - ((point - min) / span) * (height - 8) - 4;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const points = buildSparklinePoints(sparkline);

  return (
    <article className={`seller-kpi-card tone-${tone} ${staggerClass}`}>
      <div className="kpi-card-upper">
        <div className="kpi-card-header">
          <span className="kpi-label">{label}</span>
          <div className={`kpi-icon-badge tone-${tone}`}>
            {Icon && <Icon size={18} />}
          </div>
        </div>

        <div className="kpi-value-row">
          <span className="kpi-main-value tabular-nums">{value}</span>
          {trendText && (
            <span className={`kpi-trend-pill tabular-nums ${trendPositive ? 'is-up' : 'is-down'}`}>
              {trendPositive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {trendText}
            </span>
          )}
        </div>
      </div>

      {points && (
        <div className="kpi-sparkline-middle" aria-hidden="true">
          <svg
            className={`kpi-sparkline tone-${tone}`}
            viewBox="0 0 220 32"
            preserveAspectRatio="none"
          >
            <polyline
              fill="none"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              points={points}
            />
          </svg>
        </div>
      )}

      {subValue && (
        <div className="kpi-card-footer">
          <span className="kpi-subvalue tabular-nums">{subValue}</span>
        </div>
      )}
    </article>
  );
}
