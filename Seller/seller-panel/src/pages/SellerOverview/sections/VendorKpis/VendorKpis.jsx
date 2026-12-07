import { Banknote, Package, Wallet, HeartHandshake } from 'lucide-react';
import SellerKpiCard from '../../../../components/SellerKpiCard/SellerKpiCard';
import { formatPKR } from '../../../../constants/couriers';
import './VendorKpis.css';

export default function VendorKpis({
  kpiSummary,
  products = [],
  reviews = [],
}) {
  const positiveCount = reviews.filter((r) => r.emotionTone === 'positive').length;
  const totalReviewCount = reviews.length;
  const computedSentimentPct =
    totalReviewCount > 0
      ? ((positiveCount / totalReviewCount) * 100).toFixed(1)
      : '0.0';

  const activeProductsCount = products.filter(
    (item) => item.isActive !== false && item.active !== false
  ).length;
  const totalStockUnits = products.reduce(
    (sum, item) => sum + Number(item.stock || 0),
    0
  );

  return (
    <section className="vendor-kpis-section" aria-label="Vendor performance KPIs">
      <div className="vendor-kpis-grid">
        <SellerKpiCard
          label="Gross Store Sales"
          value={formatPKR(kpiSummary.grossSales)}
          subValue={`${kpiSummary.totalSubOrders || 0} vendor sub-orders`}
          tone="orange"
          icon={Banknote}
          sparkline={[0, 0, 0, 0, 0, 0, 0]}
          staggerClass="stagger-1"
        />

        <SellerKpiCard
          label="Net Balance Owed"
          value={formatPKR(kpiSummary.netBalanceOwed)}
          subValue={`${formatPKR(kpiSummary.pendingRelease)} pending release`}
          tone="emerald"
          icon={Wallet}
          sparkline={[0, 0, 0, 0, 0, 0, 0]}
          staggerClass="stagger-2"
        />

        <SellerKpiCard
          label="Active Products"
          value={String(activeProductsCount)}
          subValue={`${totalStockUnits} units in inventory`}
          tone="amber"
          icon={Package}
          sparkline={[0, 0, 0, 0, 0, 0, 0]}
          staggerClass="stagger-3"
        />

        <SellerKpiCard
          label="Store Sentiment Score"
          value={`${computedSentimentPct}%`}
          subValue={`${totalReviewCount} AI-analyzed reviews`}
          tone="slate"
          icon={HeartHandshake}
          sparkline={[0, 0, 0, 0, 0, 0, 0]}
          staggerClass="stagger-4"
        />
      </div>
    </section>
  );
}
