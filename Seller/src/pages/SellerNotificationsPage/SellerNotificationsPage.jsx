import { useState, useMemo } from 'react';
import { BellRing, CheckCheck, Trash2 } from 'lucide-react';
import SellerAlertFeed from './sections/SellerAlertFeed/SellerAlertFeed';
import './SellerNotificationsPage.css';

const FILTER_TABS = [
  { id: 'all', label: 'All Alerts' },
  { id: 'low_stock', label: 'My Low Stock' },
  { id: 'order', label: 'My Sub-Orders' },
  { id: 'ai_sentiment', label: 'My Product Reviews' },
  { id: 'payout', label: 'My Payouts' },
];

export default function SellerNotificationsPage({
  notifications = [],
  searchQuery = '',
  unreadCount = 0,
  onMarkAllRead,
  onToggleRead,
  onDeleteNotification,
  onClearAllNotifications,
  onNavigate,
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((item) => {
      const matchesType =
        activeFilter === 'all' ||
        item.type === activeFilter ||
        (activeFilter === 'ai_sentiment' && item.type === 'review');
      const matchesRead = !unreadOnly || !item.isRead;
      const matchesSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.message || '').toLowerCase().includes(q);
      return matchesType && matchesRead && matchesSearch;
    });
  }, [notifications, activeFilter, unreadOnly, searchQuery]);

  return (
    <div className="seller-notifications-page">
      <div className="notifications-header-card stagger-1">
        <div className="notifications-header-left">
          <div className="notifications-hero-icon">
            <BellRing size={20} />
          </div>
          <div>
            <h2 className="notifications-heading">Store Notifications &amp; Activity</h2>
            <p className="notifications-subheading">
              Scoped strictly to your store&apos;s inventory, sub-orders, customer review emotion, and payouts.
            </p>
          </div>
        </div>

        <div className="notifications-header-actions">
          <label className="unread-filter-toggle">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            <span>Unread only</span>
          </label>

          <button
            type="button"
            className="mark-all-read-btn"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck size={15} />
            <span>Mark All Read ({unreadCount})</span>
          </button>

          {onClearAllNotifications && (
            <button
              type="button"
              className="mark-all-read-btn"
              onClick={onClearAllNotifications}
              disabled={notifications.length === 0}
              style={{ backgroundColor: '#fef2f2', color: '#dc2626', borderColor: '#fecaca' }}
            >
              <Trash2 size={14} />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      <div className="notifications-tabs-bar stagger-2" role="tablist" aria-label="Filter notifications">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeFilter === tab.id}
            className={`notif-filter-pill ${activeFilter === tab.id ? 'is-active' : ''}`}
            onClick={() => setActiveFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="stagger-3">
        <SellerAlertFeed
          notifications={filteredNotifications}
          onToggleRead={onToggleRead}
          onDeleteNotification={onDeleteNotification}
          onNavigateTarget={onNavigate}
        />
      </div>
    </div>
  );
}
