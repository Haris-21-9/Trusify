import { TrendingUp, TrendingDown } from 'lucide-react';
import './KpiCard.css';

export default function KpiCard({
  title,
  value,
  delta,
  trend = 'up',
  subtitle,
  sparkline = [],
  icon: Icon,
  tone = 'accent',
  delayIndex = 0,
}) {
  const numericPoints = Array.isArray(sparkline)
    ? sparkline.map((pt) => Number(pt)).filter((pt) => Number.isFinite(pt))
    : [];
  const hasData = numericPoints.length >= 2 && numericPoints.some((pt) => pt > 0);

  const svgWidth = 104;
  const svgHeight = 32;
  const padX = 4;
  const padY = 5;

  let linePath = '';
  let areaPath = '';
  let lastPoint = null;

  if (hasData) {
    const minVal = Math.min(...numericPoints);
    const maxVal = Math.max(...numericPoints);
    const range = maxVal - minVal;
    const usableW = svgWidth - padX * 2;
    const usableH = svgHeight - padY * 2;

    const coords = numericPoints.map((pt, index) => {
      const x =
        padX + (index / Math.max(1, numericPoints.length - 1)) * usableW;
      const ratio = range === 0 ? 0.5 : (pt - minVal) / range;
      const y = padY + (1 - ratio) * usableH;
      return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
    });

    linePath = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ');
    const first = coords[0];
    const last = coords[coords.length - 1];
    areaPath = `${linePath} L ${last.x} ${svgHeight - 2} L ${first.x} ${svgHeight - 2} Z`;
    lastPoint = last;
  }

  return (
    <article
      className={`kpi-card kpi-card--delay-${delayIndex} kpi-card--tone-${tone}`}
    >
      <div className="kpi-card__top">
        <div className={`kpi-card__icon-box kpi-card__icon-box--${tone}`}>
          {Icon && <Icon size={20} />}
        </div>

        <span
          className={`kpi-card__trend-pill kpi-card__trend-pill--${trend} tabular-nums`}
        >
          {trend === 'up' ? (
            <TrendingUp size={13} />
          ) : (
            <TrendingDown size={13} />
          )}
          {delta}
        </span>
      </div>

      <div className="kpi-card__body">
        <span className="kpi-card__label">{title}</span>
        <div className="kpi-card__value tabular-nums">{value}</div>
      </div>

      <div className="kpi-card__footer">
        <span className="kpi-card__subtitle">{subtitle}</span>

        {hasData && (
          <svg
            className="kpi-card__sparkline"
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            aria-hidden="true"
          >
            <path
              d={areaPath}
              className={`kpi-card__spark-area kpi-card__spark-area--${tone}`}
            />
            <path
              d={linePath}
              className={`kpi-card__spark-line kpi-card__spark-line--${tone}`}
            />
            {lastPoint && (
              <circle
                cx={lastPoint.x}
                cy={lastPoint.y}
                r="2.8"
                className={`kpi-card__spark-dot kpi-card__spark-dot--${tone}`}
              />
            )}
          </svg>
        )}
      </div>
    </article>
  );
}
