import { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Truck,
  WalletCards,
  Bell,
  Settings,
  SlidersHorizontal,
  Palette,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  UserPen,
  LogOut,
} from 'lucide-react';
import './SellerSidebar.css';

const NAV_CATEGORIES = [
  {
    id: 'store-operations',
    title: 'Store Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'products', label: 'Manage Products', icon: Package, badgeKey: 'lowStock' },
    ],
  },
  {
    id: 'orders-finance',
    title: 'Orders & Finance',
    items: [
      { id: 'orders', label: 'Vendor Sub-Orders', icon: Truck, badgeKey: 'pendingOrders' },
      { id: 'payouts', label: 'Payouts & Reviews', icon: WalletCards },
    ],
  },
  {
    id: 'store-alerts',
    title: 'Store & Alerts',
    items: [
      { id: 'notifications', label: 'Notifications', icon: Bell, badgeKey: 'unreadNotifications' },
      {
        id: 'settings-group',
        label: 'Settings',
        icon: Settings,
        children: [
          {
            id: 'store-settings',
            label: 'Store & Operations',
            icon: SlidersHorizontal,
          },
          {
            id: 'seller-page-settings',
            label: 'Page & Theme Settings',
            icon: Palette,
            pill: 'Theme & AI',
          },
        ],
      },
    ],
  },
];

export default function SellerSidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  isResizing,
  onStartResize,
  onResetWidth,
  pendingOrdersCount = 0,
  lowStockCount = 0,
  unreadNotificationsCount = 0,
  storeProfile,
  brandName = 'Trusify',
  brandLogo = '',
  onOpenProfile,
  onRequestLogout,
}) {
  const isSettingsRoute =
    activePage === 'store-settings' ||
    activePage === 'seller-page-settings' ||
    activePage === 'settings';

  const [settingsExpanded, setSettingsExpanded] = useState(isSettingsRoute);
  const [profileOpen, setProfileOpen] = useState(false);
  const [brandLogoFailed, setBrandLogoFailed] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    setBrandLogoFailed(false);
  }, [brandLogo]);

  useEffect(() => {
    if (isSettingsRoute) {
      setSettingsExpanded(true);
    }
  }, [isSettingsRoute]);

  const badgeCounts = {
    lowStock: lowStockCount,
    pendingOrders: pendingOrdersCount,
    unreadNotifications: unreadNotificationsCount,
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const sellerName = storeProfile?.ownerName || 'New Seller';
  const sellerTagline =
    storeProfile?.categoryFocus?.trim() || storeProfile?.ownerTitle || 'Store Merchant';
  const sellerInitials = storeProfile?.ownerInitials || 'NS';
  const displayBrandName = String(brandName || '').trim() || 'Trusify';
  const brandMonogram = displayBrandName.charAt(0).toUpperCase() || 'T';
  const hasBrandLogo = Boolean(String(brandLogo || '').trim()) && !brandLogoFailed;

  return (
    <aside
      className={`seller-sidebar ${collapsed ? 'is-collapsed' : ''} ${
        isResizing ? 'is-resizing' : ''
      }`}
      aria-label="Vendor navigation"
    >
      {/* Brand + Collapse Header */}
      <div className="sidebar-brand-row">
        <div className="sidebar-brand-mark">
          <div className="brand-logo-box" aria-hidden="true">
            {hasBrandLogo ? (
              <img
                src={brandLogo}
                alt={displayBrandName}
                className="brand-logo-img"
                onError={() => setBrandLogoFailed(true)}
              />
            ) : (
              <span>{brandMonogram}</span>
            )}
          </div>
          {!collapsed && <span className="brand-wordmark">{displayBrandName}</span>}
        </div>
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Categorized Navigation */}
      <nav className="sidebar-nav">
        {NAV_CATEGORIES.map((category) => (
          <div key={category.id} className="sidebar-category-group">
            <span className="sidebar-nav-heading">
              {!collapsed ? category.title : '•••'}
            </span>
            <ul className="sidebar-nav-list">
              {category.items.map((item) => {
                const Icon = item.icon;

                if (Array.isArray(item.children)) {
                  const isParentActive = item.children.some((child) => child.id === activePage);
                  return (
                    <li key={item.id} className="sidebar-dropdown-group">
                      <button
                        type="button"
                        className={`sidebar-nav-item sidebar-submenu-toggle ${
                          isParentActive ? 'is-parent-active' : ''
                        }`}
                        onClick={() => {
                          if (collapsed) {
                            onToggleCollapse?.();
                            setSettingsExpanded(true);
                          } else {
                            setSettingsExpanded((prev) => !prev);
                          }
                        }}
                        aria-expanded={settingsExpanded}
                        title={collapsed ? item.label : undefined}
                      >
                        <span className="nav-icon-wrap">
                          <Icon size={19} />
                        </span>
                        {!collapsed && (
                          <>
                            <span className="nav-label">{item.label}</span>
                            <ChevronDown
                              size={16}
                              className={`sidebar-dropdown-chevron ${
                                settingsExpanded ? 'is-open' : ''
                              }`}
                            />
                          </>
                        )}
                      </button>

                      {!collapsed && settingsExpanded && (
                        <ul className="sidebar-submenu" role="group" aria-label="Settings pages">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isChildActive = activePage === child.id;
                            return (
                              <li key={child.id}>
                                <button
                                  type="button"
                                  className={`sidebar-subitem ${
                                    isChildActive ? 'is-active' : ''
                                  }`}
                                  onClick={() => onNavigate(child.id)}
                                >
                                  <ChildIcon size={15} />
                                  <span className="sidebar-subitem-label">{child.label}</span>
                                  {child.pill && (
                                    <span className="sidebar-subitem-pill">{child.pill}</span>
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                }

                const isActive = activePage === item.id;
                const badgeCount = item.badgeKey ? badgeCounts[item.badgeKey] || 0 : 0;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`sidebar-nav-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => onNavigate(item.id)}
                      title={collapsed ? item.label : undefined}
                    >
                      <span className="nav-icon-wrap">
                        <Icon size={19} />
                      </span>
                      {!collapsed && <span className="nav-label">{item.label}</span>}
                      {badgeCount > 0 && (
                        <span
                          className={`nav-badge tabular-nums ${
                            item.id === 'products' ? 'is-amber' : 'is-orange'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Profile Tab + Popover Menu */}
      <div className="sidebar-profile-footer" ref={profileRef}>
        {profileOpen && (
          <div
            className="sidebar-profile-menu"
            role="menu"
            aria-label="Sidebar seller profile menu"
          >
            <div className="sidebar-menu-header">
              <strong className="sidebar-menu-name">{sellerName}</strong>
              <span className="sidebar-menu-tagline">{sellerTagline}</span>
            </div>

            <div className="sidebar-menu-divider" />

            <button
              type="button"
              role="menuitem"
              className={`sidebar-menu-item ${
                activePage === 'profile' ? 'is-active' : ''
              }`}
              onClick={() => {
                setProfileOpen(false);
                onOpenProfile?.();
              }}
            >
              <UserPen size={16} />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="sidebar-menu-item is-logout"
              onClick={() => {
                setProfileOpen(false);
                onRequestLogout?.();
              }}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        )}

        <div
          className={`sidebar-profile-tab ${
            profileOpen || activePage === 'profile' ? 'is-open' : ''
          }`}
        >
          <button
            type="button"
            className="sidebar-profile-direct-btn"
            onClick={() => {
              setProfileOpen(false);
              onOpenProfile?.();
            }}
            aria-label="Open Seller Profile Page"
            title={collapsed ? `${sellerName} — ${sellerTagline}` : 'Open Seller Profile & Credentials'}
          >
            <span className="sidebar-profile-avatar" aria-hidden="true">
              {sellerInitials}
            </span>
            {!collapsed && (
              <span className="sidebar-profile-info">
                <strong className="sidebar-profile-name">{sellerName}</strong>
                <span className="sidebar-profile-tagline">{sellerTagline}</span>
              </span>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              className="sidebar-profile-menu-toggle"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-label="Toggle seller profile options"
              title="Profile & Logout options"
            >
              <ChevronUp
                size={16}
                className={`sidebar-profile-chevron ${profileOpen ? 'is-rotated' : ''}`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Invisible Chrome-DevTools-style drag resizer along the right edge */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Drag to resize sidebar"
        className="sidebar-resize-handle"
        onPointerDown={onStartResize}
        onDoubleClick={onResetWidth}
      />
    </aside>
  );
}
