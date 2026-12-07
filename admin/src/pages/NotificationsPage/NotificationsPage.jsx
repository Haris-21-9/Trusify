import { useState, useMemo } from 'react';
import { Bell, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import NotificationFeed from './sections/NotificationFeed/NotificationFeed';
import './NotificationsPage.css';

const NOTIFICATION_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'ai_sentiment', label: 'AI Sentiment Flags' },
  { id: 'vendor_kyc', label: 'Vendor KYC' },
  { id: 'order', label: 'Orders' },
];

export default function NotificationsPage({
  notifications,
  loading,
  searchQuery,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onClearAllNotifications,
  onRefresh,
  onInspectNotification,
  onInspectVendor,
  onNavigate,
}) {
  const [activeTab, setActiveTab] = useState('all');

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const tabCounts = useMemo(
    () => ({
      all: notifications.length,
      unread: unreadCount,
      ai_sentiment: notifications.filter((n) => n.type === 'ai_sentiment').length,
      vendor_kyc: notifications.filter((n) => n.type === 'vendor_kyc').length,
      order: notifications.filter((n) => n.type === 'order').length,
    }),
    [notifications, unreadCount]
  );

  const filteredNotifications = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return notifications.filter((item) => {
      const matchesTab =
        activeTab === 'all'
          ? true
          : activeTab === 'unread'
          ? !item.isRead
          : item.type === activeTab;

      const matchesQuery =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.message || '').toLowerCase().includes(q) ||
        (item.linkTarget?.orderId || '').toLowerCase().includes(q);

      return matchesTab && matchesQuery;
    });
  }, [notifications, activeTab, searchQuery]);

  return (
    <div className="notifications-page">
      <div className="notifications-page__summary-grid">
        <div className="notifications-page__stat-card">
          <span>Total Alerts</span>
          <strong className="tabular-nums">{notifications.length}</strong>
        </div>
        <div className="notifications-page__stat-card">
          <span>Unread Queue</span>
          <strong className="tabular-nums text-accent">{unreadCount}</strong>
        </div>
        <div className="notifications-page__stat-card">
          <span>AI Sentiment Flags</span>
          <strong className="tabular-nums text-danger">
            {tabCounts.ai_sentiment}
          </strong>
        </div>
        <div className="notifications-page__stat-card">
          <span>Vendor KYC & Orders</span>
          <strong className="tabular-nums text-emerald">
            {tabCounts.vendor_kyc + tabCounts.order}
          </strong>
        </div>
      </div>

      <section className="notifications-page__card">
        <div className="notifications-page__header">
          <div className="notifications-page__title-wrap">
            <div className="notifications-page__title-row">
              <Bell size={18} className="notifications-page__icon" />
              <h2>System & Escalation Feed</h2>
              {unreadCount > 0 && (
                <span className="notifications-page__unread-pill tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p>
              Real-time MongoDB alerts for AI emotion spikes, KYC approvals & sub-order events
            </p>
          </div>

          <div className="notifications-page__actions">
            {onRefresh && (
              <button
                type="button"
                className="notifications-page__btn notifications-page__btn--ghost"
                onClick={onRefresh}
                disabled={loading}
              >
                <RefreshCw size={14} className={loading ? 'is-spinning' : ''} />
                Refresh
              </button>
            )}
            <button
              type="button"
              className="notifications-page__btn notifications-page__btn--primary"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={15} />
              Mark All Read
            </button>
            {onClearAllNotifications && (
              <button
                type="button"
                className="notifications-page__btn notifications-page__btn--ghost"
                onClick={onClearAllNotifications}
                disabled={notifications.length === 0}
                style={{ color: '#dc2626', borderColor: 'rgba(239, 68, 68, 0.3)' }}
              >
                <Trash2 size={14} />
                Clear All
              </button>
            )}
          </div>
        </div>

        <div className="notifications-page__tabs" role="tablist">
          {NOTIFICATION_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`notifications-page__tab ${
                activeTab === tab.id ? 'is-active' : ''
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.label}</span>
              <span className="notifications-page__tab-count tabular-nums">
                {tabCounts[tab.id]}
              </span>
            </button>
          ))}
        </div>

        <NotificationFeed
          notifications={filteredNotifications}
          totalCount={notifications.length}
          loading={loading}
          onMarkRead={onMarkRead}
          onDeleteNotification={onDeleteNotification}
          onInspectNotification={onInspectNotification}
          onInspectVendor={onInspectVendor}
          onNavigate={onNavigate}
        />
      </section>
    </div>
  );
}
