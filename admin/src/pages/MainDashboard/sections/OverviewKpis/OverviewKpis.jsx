import { Wallet, ShoppingBag, Store, Sparkles } from 'lucide-react';
import KpiCard from '../../../../components/KpiCard/KpiCard';
import {
  formatCurrencyPKR,
  formatCompactCurrencyPKR,
} from '../../../../utils/formatters';
import './OverviewKpis.css';

export default function OverviewKpis({
  overviewMetrics,
  vendors,
  orders,
  alerts,
}) {
  const grossRevenue = Number(
    overviewMetrics?.grossPlatformRevenue ??
      orders.reduce((sum, order) => sum + Number(order.amount || 0), 0)
  );
  const totalOrdersCount = Number(
    overviewMetrics?.totalSubOrders ?? orders.length
  );
  const masterOrdersCount = Number(
    overviewMetrics?.totalMasterOrders ?? orders.length
  );
  const deliveredOrdersCount = orders.filter(
    (order) => order.status === 'Delivered'
  ).length;
  const pendingOrdersCount = orders.filter(
    (order) => order.status === 'Pending'
  ).length;

  const approvedVendorsCount = vendors.filter(
    (vendor) => vendor.status === 'Approved'
  ).length;
  const pendingKycCount = vendors.filter(
    (vendor) => vendor.status === 'Pending'
  ).length;
  const pendingPayoutTotal = vendors
    .filter((vendor) => vendor.payoutStatus === 'Pending')
    .reduce((sum, vendor) => sum + Number(vendor.pendingPayout || 0), 0);

  const scoredVendors = vendors.filter(
    (vendor) => typeof vendor.sentimentScore === 'number' && vendor.sentimentScore > 0
  );
  const avgSentiment =
    scoredVendors.length > 0
      ? (
          scoredVendors.reduce((sum, v) => sum + v.sentimentScore, 0) /
          scoredVendors.length
        ).toFixed(1)
      : '0.0';

  const openNegativeAlerts = alerts.filter(
    (alert) => !alert.resolved && alert.severity !== 'positive'
  ).length;

  const revenueSparkline =
    orders.length >= 2
      ? orders.slice(-7).map((o) => Number(o.amount || 0))
      : grossRevenue > 0
      ? [0, Math.round(grossRevenue * 0.45), Math.round(grossRevenue * 0.72), grossRevenue]
      : [];

  const ordersSparkline =
    orders.length >= 2
      ? orders.slice(-7).map((_, idx) => idx + 1)
      : totalOrdersCount > 0
      ? [0, Math.max(1, Math.round(totalOrdersCount * 0.5)), totalOrdersCount]
      : [];

  const vendorsSparkline =
    vendors.length >= 2
      ? vendors
          .slice(-7)
          .map((_, idx) => idx + 1)
      : approvedVendorsCount > 0 || vendors.length > 0
      ? [0, Math.max(1, approvedVendorsCount || vendors.length)]
      : [];

  const sentimentSparkline =
    scoredVendors.length >= 2
      ? scoredVendors.slice(-7).map((v) => v.sentimentScore)
      : scoredVendors.length === 1
      ? [scoredVendors[0].sentimentScore, scoredVendors[0].sentimentScore]
      : [];

  return (
    <section
      className="overview-kpis"
      aria-label="Key Platform Performance Indicators"
    >
      <KpiCard
        title="Gross Platform Revenue"
        value={formatCompactCurrencyPKR(grossRevenue)}
        delta={totalOrdersCount > 0 ? `${totalOrdersCount} orders` : '0 orders'}
        trend="up"
        subtitle={`${totalOrdersCount} total orders received`}
        sparkline={revenueSparkline}
        icon={Wallet}
        tone="accent"
        delayIndex={0}
      />

      <KpiCard
        title="Total Platform Orders"
        value={`${totalOrdersCount.toLocaleString('en-PK')}`}
        delta={`${masterOrdersCount} checkout${masterOrdersCount === 1 ? '' : 's'}`}
        trend="up"
        subtitle={`${pendingOrdersCount} pending • ${deliveredOrdersCount} delivered`}
        sparkline={ordersSparkline}
        icon={ShoppingBag}
        tone="success"
        delayIndex={1}
      />

      <KpiCard
        title="Active Multi-Vendors"
        value={`${approvedVendorsCount}`}
        delta={`${vendors.length} total`}
        trend="up"
        subtitle={`${pendingKycCount} pending KYC • ${formatCurrencyPKR(
          pendingPayoutTotal
        )} due`}
        sparkline={vendorsSparkline}
        icon={Store}
        tone="info"
        delayIndex={2}
      />

      <KpiCard
        title="AI Sentiment Health"
        value={scoredVendors.length > 0 ? `${avgSentiment}%` : '—'}
        delta={`${openNegativeAlerts} active`}
        trend={openNegativeAlerts > 0 ? 'down' : 'up'}
        subtitle={`${openNegativeAlerts} unresolved emotion flags active`}
        sparkline={sentimentSparkline}
        icon={Sparkles}
        tone="warning"
        delayIndex={3}
      />
    </section>
  );
}
