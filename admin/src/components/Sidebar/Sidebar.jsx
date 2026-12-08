import { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Store,
  Users,
  Percent,
  RotateCcw,
  Bell,
  Settings,
  Globe,
  Palette,
  ShieldCheck,
  Monitor,
  KeyRound,
  Menu,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Search,
  UserCog,
  LogOut,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig';
import './Sidebar.css';

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 420;
const COLLAPSE_THRESHOLD = 135;
const DEFAULT_SIDEBAR_WIDTH = 260;

const getVendorStatusTone = (storeStatus) => {
  const normalized = String(storeStatus || '').toLowerCase();
  if (normalized === 'approved' || normalized === 'active') return 'approved';
  if (normalized === 'flagged' || normalized === 'suspended') return 'flagged';
  return 'pending';
};

const isSettingsRoute = (page) =>
  page === 'website-settings' || String(page || '').startsWith('settings');

export default function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  onSetCollapsed,
  sidebarWidth,
  onResizeWidth,
  isResizing,
  onResizingChange,
  badges,
  vendors: syncedVendors = null,
  adminProfile,
  brandIdentity,
  onRequestLogout,
}) {
  const dragCleanupRef = useRef(null);
  const profileRef = useRef(null);

  const [terminalsOpen, setTerminalsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(() =>
    isSettingsRoute(activePage)
  );
  const [terminalVendors, setTerminalVendors] = useState([]);
  const [terminalsLoading, setTerminalsLoading] = useState(false);
  const [terminalsError, setTerminalsError] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [launchingVendorId, setLaunchingVendorId] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const brandName = String(brandIdentity?.platformName || 'Trusify').trim() || 'Trusify';
  const brandLogoUrl = String(brandIdentity?.brandLogoUrl || '').trim();

  useEffect(() => {
    setLogoError(false);
  }, [brandLogoUrl]);

  useEffect(() => {
    if (isSettingsRoute(activePage)) {
      setSettingsOpen(true);
    }
  }, [activePage]);

  const profileName = adminProfile?.name || 'Admin';
  const profileTagline =
    adminProfile?.tagline?.trim() || adminProfile?.role || 'Platform Administrator';
  const profileInitials = adminProfile?.avatarInitials || 'AD';

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (dragCleanupRef.current) {
        dragCleanupRef.current();
      }
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadVendorTerminals = async () => {
      let token = '';
      try {
        token =
          localStorage.getItem('trusify_admin_token') ||
          localStorage.getItem('trusify_token') ||
          '';
      } catch {
        token = '';
      }
      if (!token) {
        setTerminalVendors([]);
        return;
      }

      setTerminalsLoading(true);
      setTerminalsError('');
      try {
        const res = await axiosClient.get('/admin/vendors/terminals');
        if (!active) return;
        setTerminalVendors(Array.isArray(res.data?.vendors) ? res.data.vendors : []);
      } catch (err) {
        if (!active) return;
        setTerminalsError(err.message || 'Unable to load vendor terminals.');
      } finally {
        if (active) setTerminalsLoading(false);
      }
    };

    loadVendorTerminals();
    return () => {
      active = false;
    };
  }, [syncedVendors?.length]);

  useEffect(() => {
    if (Array.isArray(syncedVendors)) {
      setTerminalVendors(
        syncedVendors.map((v) => ({
          _id: v._id,
          name: v.ownerName || v.name,
          storeName: v.storeName,
          storeStatus: v.status || v.storeStatus,
          sentimentScore: v.sentimentScore,
        }))
      );
    }
  }, [syncedVendors]);

  const handleToggleTerminals = () => {
    if (collapsed && onSetCollapsed) {
      onSetCollapsed(false);
      setTerminalsOpen(true);
      return;
    }
    setTerminalsOpen((prev) => !prev);
  };

  const handleToggleSettings = () => {
    if (collapsed && onSetCollapsed) {
      onSetCollapsed(false);
      setSettingsOpen(true);
      return;
    }
    setSettingsOpen((prev) => !prev);
  };

  const settingsSubItems = [
    {
      id: 'website-settings',
      label: 'Website & Brand',
      tag: 'Branding',
      icon: Globe,
    },
    {
      id: 'settings-theme',
      label: 'Admin Theme & AI',
      tag: 'Theme & AI',
      icon: Palette,
    },
    {
      id: 'settings-login',
      label: 'Login Page',
      tag: 'Gateway',
      icon: KeyRound,
    },
    {
      id: 'settings-seller',
      label: 'Seller & KYC Rules',
      icon: Store,
    },
    {
      id: 'settings-customer',
      label: 'Customer & Security',
      icon: ShieldCheck,
    },
  ];

  const handleLaunchVendorTerminal = async (vendor) => {
    if (!vendor?._id || launchingVendorId) return;
    const isLocalhost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const sellerOrigin =
      import.meta.env?.VITE_SELLER_URL ||
      (isLocalhost ? 'http://localhost:3002' : 'https://trusify-seller.vercel.app');
    const targetTab = window.open('about:blank', '_blank');

    setLaunchingVendorId(vendor._id);
    setTerminalsError('');
    try {
      const res = await axiosClient.post(`/admin/vendors/${vendor._id}/launch-terminal`, {
        sellerOrigin,
      });
      const baseUrl = res.data?.launchUrl;
      if (baseUrl) {
        const sep = baseUrl.includes('?') ? '&' : '?';
        const finalUrl = `${baseUrl}${sep}adminUrl=${encodeURIComponent(window.location.origin)}`;
        if (targetTab && !targetTab.closed) {
          targetTab.location.href = finalUrl;
        } else {
          window.open(finalUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        if (targetTab && !targetTab.closed) targetTab.close();
        setTerminalsError('Launch URL was not returned by server.');
      }
    } catch (err) {
      if (targetTab && !targetTab.closed) targetTab.close();
      setTerminalsError(err.message || 'Failed to launch vendor terminal.');
    } finally {
      setLaunchingVendorId(null);
    }
  };

  const handleResizePointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();

    onResizingChange(true);

    const handlePointerMove = (moveEvent) => {
      const pointerX = moveEvent.clientX;
      if (pointerX < COLLAPSE_THRESHOLD) {
        onSetCollapsed(true);
        return;
      }
      onSetCollapsed(false);
      const clamped = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, Math.round(pointerX))
      );
      onResizeWidth(clamped);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      dragCleanupRef.current = null;
      onResizingChange(false);
    };

    const handlePointerUp = () => {
      cleanup();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    dragCleanupRef.current = cleanup;
  };

  const handleResizeDoubleClick = () => {
    onSetCollapsed(false);
    onResizeWidth(DEFAULT_SIDEBAR_WIDTH);
  };

  const handleResizeKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (!collapsed) {
        onResizeWidth(Math.max(MIN_SIDEBAR_WIDTH, sidebarWidth - 16));
      }
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (collapsed) {
        onSetCollapsed(false);
      } else {
        onResizeWidth(Math.min(MAX_SIDEBAR_WIDTH, sidebarWidth + 16));
      }
    }
  };

  const navCategories = [
    {
      id: 'operations',
      title: 'PLATFORM OPERATIONS',
      items: [
        {
          id: 'overview',
          label: 'Overview',
          icon: LayoutDashboard,
          badgeCount: badges.unresolvedAlerts,
          badgeTone: 'danger',
          badgeTitle: 'Unresolved AI sentiment alerts',
        },
        {
          id: 'vendors',
          label: 'Vendor Management',
          icon: Store,
          badgeCount: badges.vendorAttention,
          badgeTone: 'warning',
          badgeTitle: 'Flagged or pending KYC vendors',
        },
        {
          id: 'buyers',
          label: 'Buyers Directory',
          icon: Users,
          badgeCount: badges.verifiedBuyers || 0,
          badgeTone: 'success',
          badgeTitle: 'WhatsApp-verified registered buyers',
        },
      ],
    },
    {
      id: 'finance-returns',
      title: 'FINANCE & RETURNS',
      items: [
        {
          id: 'commissions',
          label: 'Commission Engine',
          icon: Percent,
          badgeCount: badges.pendingPayouts,
          badgeTone: 'accent',
          badgeTitle: 'Pending monthly vendor payouts',
        },
        {
          id: 'returns',
          label: 'Cancellations & Returns',
          icon: RotateCcw,
          badgeCount: badges.openDisputes,
          badgeTone: 'danger',
          badgeTitle: 'Open return disputes',
        },
      ],
    },
    {
      id: 'system-alerts',
      title: 'SYSTEM & ALERTS',
      items: [
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badgeCount: badges.unreadNotifications || 0,
          badgeTone: 'accent',
          badgeTitle: 'Unread system & AI alerts',
        },
        {
          id: 'settings-dropdown',
          label: 'Settings',
          icon: Settings,
          badgeCount: 0,
          badgeTone: 'accent',
          badgeTitle: 'Platform & Theme settings',
          isSettingsDropdown: true,
        },
      ],
    },
  ];

  const normalizedFilter = vendorFilter.trim().toLowerCase();
  const filteredTerminalVendors = terminalVendors.filter((vendor) => {
    if (!normalizedFilter) return true;
    const label = `${vendor.storeName || ''} ${vendor.name || ''}`.toLowerCase();
    return label.includes(normalizedFilter);
  });

  return (
    <aside
      className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}
      aria-label="Primary Admin Navigation"
    >
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <div className="sidebar__logo-mark" aria-hidden="true">
            {brandLogoUrl && !logoError ? (
              <img
                src={brandLogoUrl}
                alt={brandName}
                className="sidebar__logo-img"
                onError={() => setLogoError(true)}
              />
            ) : (
              <span>{brandName.charAt(0).toUpperCase()}</span>
            )}
          </div>
          {!collapsed && (
            <div className="sidebar__brand-text">
              <span className="sidebar__wordmark">{brandName}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sidebar__collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <Menu size={16} />
        </button>
      </div>

      <nav className="sidebar__nav">
        <div className="sidebar__section-label sidebar__section-label--first">
          {!collapsed ? 'VENDOR TERMINALS' : '•••'}
        </div>

        <div className="sidebar__terminals-group">
          <button
            type="button"
            className={`sidebar__nav-item sidebar__terminals-trigger ${
              terminalsOpen && !collapsed ? 'sidebar__nav-item--active' : ''
            }`}
            onClick={handleToggleTerminals}
            aria-expanded={terminalsOpen && !collapsed}
            title={collapsed ? 'Vendor Terminals' : undefined}
          >
            <span className="sidebar__nav-icon">
              <Monitor size={19} />
            </span>
            {!collapsed && (
              <>
                <span className="sidebar__nav-label">Vendor Terminals</span>
                <span
                  className="sidebar__badge sidebar__badge--accent tabular-nums"
                  title="Registered vendor terminals"
                >
                  {terminalVendors.length}
                </span>
                <ChevronDown
                  size={15}
                  className={`sidebar__terminals-chevron ${
                    terminalsOpen ? 'is-open' : ''
                  }`}
                />
              </>
            )}
            {collapsed && terminalVendors.length > 0 && (
              <span
                className="sidebar__badge sidebar__badge--accent tabular-nums"
                title="Registered vendor terminals"
              >
                {terminalVendors.length}
              </span>
            )}
          </button>

          {!collapsed && (
            <div
              className={`sidebar__terminals-dropdown ${
                terminalsOpen ? 'is-open' : ''
              }`}
              aria-hidden={!terminalsOpen}
            >
              <div className="sidebar__terminals-inner">
                {terminalVendors.length > 5 && (
                  <div className="sidebar__terminals-search">
                    <Search size={13} className="sidebar__terminals-search-icon" />
                    <input
                      type="search"
                      className="sidebar__terminals-search-input"
                      placeholder="Filter stores..."
                      value={vendorFilter}
                      onChange={(e) => setVendorFilter(e.target.value)}
                      aria-label="Filter vendor terminals"
                    />
                  </div>
                )}

                {terminalsError && (
                  <div className="sidebar__terminals-empty is-error">
                    {terminalsError}
                  </div>
                )}

                {terminalsLoading ? (
                  <div className="sidebar__terminals-empty">
                    Loading vendor stores...
                  </div>
                ) : filteredTerminalVendors.length === 0 ? (
                  <div className="sidebar__terminals-empty">
                    {terminalVendors.length === 0
                      ? 'No vendors registered yet.'
                      : 'No matching vendor stores.'}
                  </div>
                ) : (
                  <div className="sidebar__terminals-list">
                    {filteredTerminalVendors.map((vendor) => {
                      const statusTone = getVendorStatusTone(vendor.storeStatus);
                      const displayName = vendor.storeName || vendor.name || 'Unnamed Store';
                      const isLaunching = launchingVendorId === vendor._id;

                      return (
                        <button
                          key={vendor._id}
                          type="button"
                          className="sidebar__terminal-item"
                          onClick={() => handleLaunchVendorTerminal(vendor)}
                          disabled={Boolean(launchingVendorId)}
                          title={`Open ${displayName} terminal in new tab`}
                        >
                          <span
                            className={`sidebar__terminal-dot sidebar__terminal-dot--${statusTone}`}
                            title={vendor.storeStatus || 'Pending'}
                          />
                          <span className="sidebar__terminal-name">
                            {isLaunching ? `Opening ${displayName}...` : displayName}
                          </span>
                          <ExternalLink
                            size={13}
                            className="sidebar__terminal-launch-icon"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {navCategories.map((category) => (
          <div key={category.id} className="sidebar__category-group">
            <div className="sidebar__section-label">
              {!collapsed ? category.title : '•••'}
            </div>

            <div className="sidebar__category-items">
              {category.items.map((item) => {
                const Icon = item.icon;
                if (item.isSettingsDropdown) {
                  const anySettingsActive = isSettingsRoute(activePage);
                  return (
                    <div key={item.id} className="sidebar__settings-group">
                      <button
                        type="button"
                        className={`sidebar__nav-item sidebar__settings-trigger ${
                          anySettingsActive ? 'sidebar__nav-item--active' : ''
                        }`}
                        onClick={handleToggleSettings}
                        aria-expanded={settingsOpen && !collapsed}
                        title={collapsed ? 'Settings' : undefined}
                      >
                        <span className="sidebar__nav-icon">
                          <Icon size={19} />
                        </span>
                        {!collapsed && (
                          <>
                            <span className="sidebar__nav-label">{item.label}</span>
                            <ChevronDown
                              size={15}
                              className={`sidebar__terminals-chevron ${
                                settingsOpen ? 'is-open' : ''
                              }`}
                            />
                          </>
                        )}
                      </button>

                      {!collapsed && (
                        <div
                          className={`sidebar__settings-dropdown ${
                            settingsOpen ? 'is-open' : ''
                          }`}
                          aria-hidden={!settingsOpen}
                        >
                          <div className="sidebar__settings-inner">
                            {settingsSubItems.map((sub) => {
                              const SubIcon = sub.icon;
                              const isSubActive =
                                activePage === sub.id ||
                                ((activePage === 'settings' ||
                                  activePage === 'settings-website') &&
                                  sub.id === 'website-settings');
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  className={`sidebar__settings-subitem ${
                                    isSubActive ? 'is-active' : ''
                                  }`}
                                  onClick={() => onNavigate(sub.id)}
                                >
                                  <SubIcon size={15} className="sidebar__settings-subicon" />
                                  <span className="sidebar__settings-sublabel">
                                    {sub.label}
                                  </span>
                                  {sub.tag && (
                                    <span className="sidebar__settings-tag">
                                      {sub.tag}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar__nav-item ${
                      isActive ? 'sidebar__nav-item--active' : ''
                    }`}
                    onClick={() => onNavigate(item.id)}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="sidebar__nav-icon">
                      <Icon size={19} />
                    </span>
                    {!collapsed && (
                      <span className="sidebar__nav-label">{item.label}</span>
                    )}
                    {item.badgeCount > 0 && (
                      <span
                        className={`sidebar__badge sidebar__badge--${item.badgeTone} tabular-nums`}
                        title={item.badgeTitle}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebar__profile-footer" ref={profileRef}>
        {profileMenuOpen && (
          <div
            className="sidebar__profile-menu"
            role="menu"
            aria-label="Sidebar admin profile menu"
          >
            <div className="sidebar__profile-menu-header">
              <strong className="sidebar__profile-menu-name">{profileName}</strong>
              <span className="sidebar__profile-menu-tagline">{profileTagline}</span>
            </div>

            <div className="sidebar__profile-menu-divider" />

            <button
              type="button"
              role="menuitem"
              className={`sidebar__profile-menu-item ${
                activePage === 'profile' ? 'is-active' : ''
              }`}
              onClick={() => {
                setProfileMenuOpen(false);
                onNavigate('profile');
              }}
            >
              <UserCog size={16} />
              <span>Edit Profile</span>
            </button>

            <button
              type="button"
              role="menuitem"
              className="sidebar__profile-menu-item is-logout"
              onClick={() => {
                setProfileMenuOpen(false);
                if (onRequestLogout) onRequestLogout();
              }}
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className={`sidebar__profile-tab ${
            profileMenuOpen || activePage === 'profile' ? 'is-open' : ''
          }`}
          onClick={() => setProfileMenuOpen((prev) => !prev)}
          aria-expanded={profileMenuOpen}
          aria-label="Open admin profile menu"
          title={collapsed ? `${profileName} — ${profileTagline}` : undefined}
        >
          <span className="sidebar__profile-avatar" aria-hidden="true">
            {adminProfile?.avatarUrl ? (
              <img
                src={adminProfile.avatarUrl}
                alt={profileName}
                className="sidebar__profile-avatar-img"
              />
            ) : (
              profileInitials
            )}
          </span>
          {!collapsed && (
            <>
              <span className="sidebar__profile-info">
                <strong className="sidebar__profile-name">{profileName}</strong>
                <span className="sidebar__profile-tagline">{profileTagline}</span>
              </span>
              <ChevronUp
                size={16}
                className={`sidebar__profile-chevron ${
                  profileMenuOpen ? 'is-rotated' : ''
                }`}
              />
            </>
          )}
        </button>
      </div>

      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuemin={MIN_SIDEBAR_WIDTH}
        aria-valuemax={MAX_SIDEBAR_WIDTH}
        aria-valuenow={collapsed ? 80 : sidebarWidth}
        title="Drag to resize sidebar (double-click to reset)"
        className={`sidebar__resizer ${isResizing ? 'is-active' : ''}`}
        onPointerDown={handleResizePointerDown}
        onDoubleClick={handleResizeDoubleClick}
        onKeyDown={handleResizeKeyDown}
      />
    </aside>
  );
}
