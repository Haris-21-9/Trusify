import VendorKpis from './sections/VendorKpis/VendorKpis';
import AiDemandForecast from './sections/AiDemandForecast/AiDemandForecast';
import EmotionFeedbackAlerts from './sections/EmotionFeedbackAlerts/EmotionFeedbackAlerts';
import IncomingSubOrders from './sections/IncomingSubOrders/IncomingSubOrders';
import LoyaltyAndReasonsCard from './sections/LoyaltyAndReasonsCard/LoyaltyAndReasonsCard';
import './SellerOverview.css';

export default function SellerOverview({
  kpiSummary,
  storeProfile,
  forecasts,
  products,
  reviews,
  highlightedReviewId,
  subOrders,
  loyaltyMetrics,
  cancellationAndReturnInsights,
  onRestockProduct,
  onSendReply,
  onMarkPacked,
  onOpenDispatch,
  onNavigate,
}) {
  return (
    <div className="seller-overview-page">
      <VendorKpis
        kpiSummary={kpiSummary}
        products={products}
        reviews={reviews}
      />

      <div className="overview-intelligence-grid">
        <AiDemandForecast
          forecasts={forecasts}
          products={products}
          onRestockProduct={onRestockProduct}
        />

        <EmotionFeedbackAlerts
          sellerId={storeProfile?._id}
          reviews={reviews}
          highlightedReviewId={highlightedReviewId}
          onSendReply={onSendReply}
          onViewAllReviews={() => onNavigate('payouts')}
        />
      </div>

      <IncomingSubOrders
        subOrders={subOrders}
        onMarkPacked={onMarkPacked}
        onOpenDispatch={onOpenDispatch}
        onViewAllOrders={() => onNavigate('orders')}
      />

      <LoyaltyAndReasonsCard
        loyaltyMetrics={loyaltyMetrics}
        cancellationAndReturnInsights={cancellationAndReturnInsights}
      />
    </div>
  );
}
