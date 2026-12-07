import OverviewKpis from './sections/OverviewKpis/OverviewKpis';
import RevenueAndOrdersChart from './sections/RevenueAndOrdersChart/RevenueAndOrdersChart';
import AiSentimentAlerts from './sections/AiSentimentAlerts/AiSentimentAlerts';
import RecentOrdersTable from './sections/RecentOrdersTable/RecentOrdersTable';
import ProductsCatalogTable from './sections/ProductsCatalogTable/ProductsCatalogTable';
import './MainDashboard.css';

export default function MainDashboard({
  dateRange,
  overviewMetrics,
  vendors,
  products,
  alerts,
  orders,
  searchQuery,
  onInspectVendor,
  onFlagVendor,
  onResolveAlert,
  onReviewDeleted,
  onDeleteOrder,
  onDeleteProduct,
  onTrackTcsCn,
}) {
  return (
    <div className="main-dashboard">
      <OverviewKpis
        dateRange={dateRange}
        overviewMetrics={overviewMetrics}
        vendors={vendors}
        orders={orders}
        alerts={alerts}
      />

      <div className="main-dashboard__analytics-grid">
        <RevenueAndOrdersChart
          dateRange={dateRange}
          overviewMetrics={overviewMetrics}
          vendors={vendors}
          orders={orders}
        />
        <AiSentimentAlerts
          alerts={alerts}
          vendors={vendors}
          onInspectVendor={onInspectVendor}
          onFlagVendor={onFlagVendor}
          onResolveAlert={onResolveAlert}
          onReviewDeleted={onReviewDeleted}
        />
      </div>

      <RecentOrdersTable
        orders={orders}
        searchQuery={searchQuery}
        onInspectVendor={onInspectVendor}
        onDeleteOrder={onDeleteOrder}
        onTrackTcsCn={onTrackTcsCn}
      />

      <ProductsCatalogTable
        products={products}
        searchQuery={searchQuery}
        onInspectVendor={onInspectVendor}
        onDeleteProduct={onDeleteProduct}
      />
    </div>
  );
}
