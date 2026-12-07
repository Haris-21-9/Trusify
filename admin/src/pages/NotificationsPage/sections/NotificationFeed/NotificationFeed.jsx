import {
  Bell,
  Sparkles,
  Store,
  Package,
  CheckCircle2,
  Eye,
  Trash2,
  Check,
  RotateCcw,
} from 'lucide-react';
import './NotificationFeed.css';

const TYPE_META = {
  ai_sentiment: { label: 'AI Sentiment', icon: Sparkles, tone: 'accent' },
  vendor_kyc: { label: 'Vendor KYC', icon: Store, tone: 'warning' },
  order: { label: 'Order Event', icon: Package, tone: 'info' },
  system: { label: 'System', icon: Bell, tone: 'neutral' },
};

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return String(isoDate);
  const diffMins = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return dt.toLocaleDateString('en-PK', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function NotificationFeed({
  notifications,
  totalCount,
  loading,
  onMarkRead,
  onDeleteNotification,
  onInspectNotification,
  onInspectVendor,
  onNavigate,
}) {
  if (loading && notifications.length === 0) {
    return (
      <div className="notification-feed__empty">
        <Bell size={22} />
        <strong>Loading notifications...</strong>
        <span>Syncing alerts from MongoDB.</span>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="notification-feed__empty">
        <CheckCircle2 size={24} />
        <strong>
          {totalCount === 0
            ? 'No notifications yet'
            : 'No notifications match this filter'}
        </strong>
        <span>
          {totalCount === 0
            ? 'AI sentiment escalations, vendor KYC submissions, and order alerts will appear here automatically.'
            : 'Try switching tabs or clearing your topbar search filter.'}
        </span>
      </div>
    );
  }

  return (
    <div className="notification-feed">
      {notifications.map((item, idx) => {
        const meta = TYPE_META[item.type] || TYPE_META.system;
        const TypeIcon = meta.icon;
        const severity = item.severity || 'info';
        const vendorId = item.linkTarget?.vendorId;
        const orderId = item.linkTarget?.orderId;

        return (
          <article
            key={item._id}
            className={`notification-card notification-card--${severity} ${
              item.isRead ? 'is-read' : 'is-unread'
            } notification-card--delay-${idx % 5}`}
          >
            <div className={`notification-card__icon-box is-${meta.tone}`}>
              <TypeIcon size={18} />
            </div>

            <div className="notification-card__body">
              <div className="notification-card__top">
                <div className="notification-card__badges">
                  {!item.isRead && (
                    <span
                      className="notification-card__unread-dot"
                      title="Unread"
                    />
                  )}
                  <h3 className="notification-card__title">{item.title}</h3>
                  <span className={`notification-card__type-pill is-${meta.tone}`}>
                    {meta.label}
                  </span>
                  {item.severity === 'critical' && (
                    <span className="notification-card__severity-pill">
                      Critical
                    </span>
                  )}
                  {item.isRead && (
                    <span className="notification-card__read-pill">Read</span>
                  )}
                </div>

                <span className="notification-card__time tabular-nums">
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>

              <p className="notification-card__message">{item.message}</p>

              <div className="notification-card__actions">
                <button
                  type="button"
                  className="notification-card__btn notification-card__btn--accent"
                  onClick={() => {
                    if (onInspectNotification) {
                      onInspectNotification(item);
                    } else if (vendorId && onInspectVendor) {
                      onInspectVendor(vendorId);
                    } else if (onNavigate) {
                      const target = item.targetRoute || item.linkTarget?.page || 'overview';
                      onNavigate(target === 'dashboard' ? 'overview' : target);
                    }
                  }}
                >
                  <Eye size={13} />
                  Inspect →
                </button>

                <button
                  type="button"
                  className="notification-card__btn"
                  onClick={() => onMarkRead(item._id, !item.isRead)}
                >
                  {item.isRead ? (
                    <>
                      <RotateCcw size={13} />
                      Mark Unread
                    </>
                  ) : (
                    <>
                      <Check size={13} />
                      Mark as Read
                    </>
                  )}
                </button>

                <button
                  type="button"
                  className="notification-card__btn notification-card__btn--danger"
                  onClick={() => onDeleteNotification(item._id)}
                  title="Delete notification"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
