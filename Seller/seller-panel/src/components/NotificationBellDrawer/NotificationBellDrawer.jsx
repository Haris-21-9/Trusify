import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  Sparkles,
  Package,
  ShieldCheck,
  CheckCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  getStoredSellerSession,
  fetchSellerNotifications,
  markSellerNotificationRead,
  markAllSellerNotificationsRead,
} from '../../api/sellerApi';
import './NotificationBellDrawer.css';

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  const mins = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return dt.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
};

const getTypeMeta = (type) => {
  if (type === 'ai_sentiment') {
    return { label: 'AI Sentiment', icon: Sparkles, tone: 'danger' };
  }
  if (type === 'vendor_kyc') {
    return { label: 'Store KYC', icon: ShieldCheck, tone: 'success' };
  }
  if (type === 'order' || type === 'dispatch') {
    return { label: 'Sub-Order', icon: Package, tone: 'accent' };
  }
  return { label: 'System', icon: Bell, tone: 'neutral' };
};

export default function NotificationBellDrawer({
  vendorId,
  activePage,
  onNavigate,
  onJumpToReview,
  onOpenNotifications,
}) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  const resolvedVendorId =
    vendorId || getStoredSellerSession()?.user?._id || '';

  const loadNotifications = useCallback(async () => {
    const { token } = getStoredSellerSession();
    if (!token || !resolvedVendorId) return;

    setLoading(true);
    try {
      const res = await fetchSellerNotifications(resolvedVendorId);
      if (res?.success) {
        setNotifications(Array.isArray(res.notifications) ? res.notifications : []);
        setUnreadCount(Number(res.unreadCount || 0));
      }
    } catch {
      // Keep clean state if backend is offline
    } finally {
      setLoading(false);
    }
  }, [resolvedVendorId]);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllSellerNotificationsRead(resolvedVendorId);
    } catch {
      // Ignore network errors
    }
  };

  const handleInspect = async (item) => {
    setOpen(false);
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await markSellerNotificationRead(item._id, resolvedVendorId);
      } catch {
        // Ignore network errors
      }
    }

    if (item.type === 'ai_sentiment' && item.referenceId && onJumpToReview) {
      onJumpToReview(item.referenceId);
      return;
    }

    if (onNavigate) {
      const route = item.targetRoute || 'overview';
      onNavigate(route === 'dashboard' ? 'overview' : route);
    }
  };

  return (
    <div className="seller-notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`seller-notif-btn ${unreadCount > 0 ? 'has-unread' : ''} ${
          open || activePage === 'notifications' ? 'is-open' : ''
        }`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Seller notifications"
        aria-expanded={open}
        title="Store Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="seller-notif-badge tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="seller-notif-drawer"
          role="dialog"
          aria-label="Vendor Notifications"
        >
          <div className="seller-notif-drawer__head">
            <div className="seller-notif-drawer__title">
              <Bell size={15} />
              <span>Seller Alerts</span>
              {unreadCount > 0 && (
                <span className="seller-notif-drawer__pill tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <button
              type="button"
              className="seller-notif-drawer__mark-all"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={13} />
              Mark All Read
            </button>
          </div>

          <div className="seller-notif-drawer__list">
            {loading && notifications.length === 0 ? (
              <div className="seller-notif-drawer__empty">
                <span>Loading alerts...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="seller-notif-drawer__empty">
                <CheckCircle2 size={20} />
                <strong>You are all caught up</strong>
                <span>New sub-orders, KYC updates, and AI alerts will appear here.</span>
              </div>
            ) : (
              notifications.map((item) => {
                const meta = getTypeMeta(item.type);
                const Icon = meta.icon;
                return (
                  <div
                    key={item._id}
                    className={`seller-notif-item ${
                      !item.isRead ? 'is-unread' : ''
                    }`}
                  >
                    <div className={`seller-notif-item__icon is-${meta.tone}`}>
                      <Icon size={14} />
                    </div>
                    <div className="seller-notif-item__body">
                      <div className="seller-notif-item__top">
                        <span className="seller-notif-item__tag">
                          {!item.isRead && <i className="seller-notif-item__dot" />}
                          {meta.label}
                        </span>
                        <span className="seller-notif-item__time tabular-nums">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <strong className="seller-notif-item__title">
                        {item.title}
                      </strong>
                      <p className="seller-notif-item__msg">{item.message}</p>
                      <button
                        type="button"
                        className="seller-notif-item__inspect"
                        onClick={() => handleInspect(item)}
                      >
                        <span>Inspect</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {onOpenNotifications && (
            <div className="seller-notif-drawer__foot">
              <button
                type="button"
                className="seller-notif-drawer__view-all"
                onClick={() => {
                  setOpen(false);
                  onOpenNotifications();
                }}
              >
                <span>See all notifications</span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
