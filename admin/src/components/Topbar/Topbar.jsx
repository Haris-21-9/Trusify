import { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  LogOut,
  Settings,
  UserCog,
  Sun,
  Moon,
  CheckCircle2,
  Sparkles,
  Store,
  Package,
  ArrowRight,
  X,
} from 'lucide-react';
import './Topbar.css';

const formatShortTime = (isoDate) => {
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

const getNotificationIcon = (type) => {
  if (type === 'ai_sentiment') return Sparkles;
  if (type === 'vendor_kyc') return Store;
  if (type === 'order') return Package;
  return Bell;
};

export default function Topbar({
  activePage,
  searchQuery,
  onSearchChange,
  notifications = [],
  unreadNotificationsCount = 0,
  adminProfile,
  welcomeHeading = 'Welcome! admin',
  theme = 'light',
  onToggleTheme,
  onMarkNotificationRead,
  onInspectNotification,
  onInspectVendor,
  onRequestLogout,
  onNavigate,
}) {
  const profile = adminProfile || {
    name: 'Admin',
    role: 'Super Admin',
    tagline: 'Platform Administrator',
    email: '',
    avatarInitials: 'AD',
    lastLogin: '',
  };
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const bellRef = useRef(null);
  const profileRef = useRef(null);

  const previewNotifications = notifications.slice(0, 5);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleOpenNotificationItem = (item) => {
    setBellOpen(false);
    if (onInspectNotification) {
      onInspectNotification(item);
      return;
    }
    if (!item.isRead && onMarkNotificationRead) {
      onMarkNotificationRead(item._id, true);
    }
    if (item.linkTarget?.vendorId && onInspectVendor) {
      onInspectVendor(item.linkTarget.vendorId);
    } else if (item.targetRoute || item.linkTarget?.page) {
      const route = item.targetRoute || item.linkTarget?.page;
      onNavigate(route === 'dashboard' ? 'overview' : route);
    } else {
      onNavigate('notifications');
    }
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        <div className="topbar__title-group">
          <h1 className="topbar__title">{welcomeHeading}</h1>
        </div>

        <nav className="topbar__mobile-tabs" aria-label="Quick Mobile Navigation">
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'overview' ? 'is-active' : ''}`}
            onClick={() => onNavigate('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'vendors' ? 'is-active' : ''}`}
            onClick={() => onNavigate('vendors')}
          >
            Vendors
          </button>
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'commissions' ? 'is-active' : ''}`}
            onClick={() => onNavigate('commissions')}
          >
            Commissions
          </button>
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'returns' ? 'is-active' : ''}`}
            onClick={() => onNavigate('returns')}
          >
            Returns
          </button>
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'notifications' ? 'is-active' : ''}`}
            onClick={() => onNavigate('notifications')}
          >
            Alerts
          </button>
          <button
            type="button"
            className={`topbar__mobile-tab ${activePage === 'settings' ? 'is-active' : ''}`}
            onClick={() => onNavigate('settings')}
          >
            Settings
          </button>
        </nav>
      </div>

      <div className="topbar__center">
        <div className="topbar__search">
          <Search size={16} className="topbar__search-icon" />
          <input
            type="search"
            className="topbar__search-input"
            placeholder="Search vendor, order ID, tracking..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Global admin search"
          />
          {searchQuery && (
            <button
              type="button"
              className="topbar__search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="topbar__right">

        <div className="topbar__popover-anchor" ref={bellRef}>
          <button
            type="button"
            className={`topbar__icon-btn ${
              bellOpen || activePage === 'notifications' ? 'is-open' : ''
            }`}
            onClick={() => {
              setBellOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={bellOpen}
            title="Notifications"
          >
            <Bell size={18} />
            {unreadNotificationsCount > 0 && (
              <>
                <span className="topbar__bell-dot" aria-hidden="true" />
                <span className="topbar__bell-count tabular-nums">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              </>
            )}
          </button>

          {bellOpen && (
            <div className="topbar__popover topbar__alerts-popover">
              <div className="topbar__popover-header">
                <div className="topbar__popover-title-row">
                  <Bell size={15} className="topbar__accent-icon" />
                  <span>Notifications</span>
                </div>
                <span className="topbar__popover-count tabular-nums">
                  {unreadNotificationsCount} unread
                </span>
              </div>

              <div className="topbar__alerts-list">
                {previewNotifications.length === 0 ? (
                  <div className="topbar__alerts-empty">
                    <CheckCircle2 size={20} />
                    <span>No notifications yet.</span>
                  </div>
                ) : (
                  previewNotifications.map((item) => {
                    const ItemIcon = getNotificationIcon(item.type);
                    return (
                      <button
                        key={item._id}
                        type="button"
                        className={`topbar__alert-item ${
                          !item.isRead ? 'is-unread' : ''
                        }`}
                        onClick={() => handleOpenNotificationItem(item)}
                      >
                        <div className="topbar__alert-top">
                          <span className="topbar__alert-tag topbar__alert-tag--info">
                            <ItemIcon size={11} />
                            {item.type === 'ai_sentiment'
                              ? 'AI Sentiment'
                              : item.type === 'vendor_kyc'
                              ? 'Vendor KYC'
                              : item.type === 'order'
                              ? 'Order'
                              : 'System'}
                          </span>
                          <span className="topbar__alert-time tabular-nums">
                            {formatShortTime(item.createdAt)}
                          </span>
                        </div>
                        <div className="topbar__alert-vendor">{item.title}</div>
                        <p className="topbar__alert-excerpt">{item.message}</p>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="topbar__popover-footer">
                <button
                  type="button"
                  className="topbar__see-all-btn"
                  onClick={() => {
                    setBellOpen(false);
                    onNavigate('notifications');
                  }}
                >
                  <span>See full notification</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className={`topbar__icon-btn ${
            activePage === 'settings' ? 'is-open' : ''
          }`}
          onClick={() => {
            setBellOpen(false);
            setProfileOpen(false);
            onNavigate('settings');
          }}
          aria-label="Platform Settings"
          title="Platform Settings"
        >
          <Settings size={18} />
        </button>

        <button
          type="button"
          className="topbar__icon-btn topbar__theme-btn"
          onClick={() => {
            if (onToggleTheme) onToggleTheme();
          }}
          aria-label={
            theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={
            theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
          }
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="topbar__popover-anchor" ref={profileRef}>
          <button
            type="button"
            className={`topbar__profile-circle-btn ${
              profileOpen || activePage === 'profile' ? 'is-open' : ''
            }`}
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setBellOpen(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            title={profile.name}
          >
            <span className="topbar__avatar">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="topbar__avatar-img"
                />
              ) : (
                profile.avatarInitials
              )}
            </span>
          </button>

          {profileOpen && (
            <div className="topbar__popover topbar__profile-popover">
              <div className="topbar__profile-card">
                <strong>{profile.name}</strong>
                {profile.email && <span>{profile.email}</span>}
                <small>{profile.role}</small>
              </div>
              <button
                type="button"
                className="topbar__menu-item"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('profile');
                }}
              >
                <UserCog size={15} />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                className="topbar__menu-item topbar__menu-item--danger"
                onClick={() => {
                  setProfileOpen(false);
                  if (onRequestLogout) onRequestLogout();
                }}
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
