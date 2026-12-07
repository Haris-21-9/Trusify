import {
  Package,
  Truck,
  MessageSquareHeart,
  Wallet,
  Bell,
  Check,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { formatTimestamp } from '../../../../constants/couriers';
import './SellerAlertFeed.css';

const TYPE_META = {
  low_stock: { label: 'Low Stock', icon: Package, tone: 'warning' },
  order: { label: 'Sub-Order', icon: Truck, tone: 'orange' },
  ai_sentiment: { label: 'AI Emotion Alert', icon: MessageSquareHeart, tone: 'danger' },
  review: { label: 'Buyer Review', icon: MessageSquareHeart, tone: 'info' },
  payout: { label: 'Payout Settlement', icon: Wallet, tone: 'success' },
  system: { label: 'Store Notice', icon: Bell, tone: 'info' },
};

export default function SellerAlertFeed({
  notifications,
  onToggleRead,
  onDeleteNotification,
  onNavigateTarget,
}) {
  if (!notifications || notifications.length === 0) {
    return (
      <div className="seller-alerts-empty">
        <div className="seller-alerts-empty__icon">
          <Bell size={26} />
        </div>
        <h3>You&apos;re all caught up</h3>
        <p>
          Seller-only alerts for low-stock SKUs, incoming sub-orders, buyer review sentiment,
          and payout settlements will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="seller-alert-feed">
      {notifications.map((item) => {
        const meta = TYPE_META[item.type] || TYPE_META.system;
        const Icon = meta.icon;
        const targetPage = item.linkTarget?.page;

        return (
          <article
            key={item._id}
            className={`seller-alert-card ${item.isRead ? 'is-read' : 'is-unread'}`}
          >
            <div className={`seller-alert-card__icon tone-${meta.tone}`}>
              <Icon size={18} />
            </div>

            <div className="seller-alert-card__body">
              <div className="seller-alert-card__top">
                <div className="seller-alert-card__badges">
                  <span className={`seller-alert-tag tone-${meta.tone}`}>
                    {meta.label}
                  </span>
                  {!item.isRead && (
                    <span className="seller-alert-unread-dot" title="Unread" />
                  )}
                </div>
                <span className="seller-alert-time tabular-nums">
                  {item.createdAt ? formatTimestamp(item.createdAt) : 'Just now'}
                </span>
              </div>

              <h3 className="seller-alert-title">{item.title}</h3>
              <p className="seller-alert-message">{item.message}</p>

              <div className="seller-alert-actions">
                {targetPage && targetPage !== 'notifications' && (
                  <button
                    type="button"
                    className="seller-alert-link-btn"
                    onClick={() => onNavigateTarget(targetPage)}
                  >
                    <span>Open Section</span>
                    <ArrowRight size={13} />
                  </button>
                )}

                <button
                  type="button"
                  className="seller-alert-action-btn"
                  onClick={() => onToggleRead(item._id, !item.isRead)}
                >
                  <Check size={13} />
                  <span>{item.isRead ? 'Mark Unread' : 'Mark Read'}</span>
                </button>

                <button
                  type="button"
                  className="seller-alert-action-btn is-delete"
                  onClick={() => onDeleteNotification(item._id)}
                  aria-label="Delete notification"
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
