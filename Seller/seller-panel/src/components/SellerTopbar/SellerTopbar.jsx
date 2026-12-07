import { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Settings,
  SlidersHorizontal,
  Palette,
  Search,
  X,
  ArrowRight,
  LayoutDashboard,
  Package,
  Truck,
  WalletCards,
  UserPen,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import NotificationBellDrawer from '../NotificationBellDrawer/NotificationBellDrawer';
import './SellerTopbar.css';

const PAGE_DIRECTORY = [
  {
    id: 'overview',
    label: 'Overview',
    keywords: ['overview', 'dashboard', 'home', 'command', 'kpi', 'sales', 'forecast'],
    icon: LayoutDashboard,
  },
  {
    id: 'products',
    label: 'Manage Products',
    keywords: ['products', 'manage products', 'catalog', 'sku', 'stock', 'inventory', 'add product'],
    icon: Package,
  },
  {
    id: 'orders',
    label: 'Vendor Sub-Orders',
    keywords: ['orders', 'sub-orders', 'vendor sub-orders', 'dispatch', 'tracking', 'shipping', 'courier'],
    icon: Truck,
  },
  {
    id: 'payouts',
    label: 'Payouts & Reviews',
    keywords: ['payouts', 'reviews', 'finance', 'ledger', 'commission', 'earnings', 'sentiment'],
    icon: WalletCards,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    keywords: ['notifications', 'alerts', 'low stock', 'messages', 'bell'],
    icon: Bell,
  },
  {
    id: 'store-settings',
    label: 'Store & Operations',
    keywords: ['settings', 'store settings', 'preferences', 'vacation', 'courier', 'operations'],
    icon: SlidersHorizontal,
  },
  {
    id: 'seller-page-settings',
    label: 'Page & Theme Settings',
    keywords: ['theme', 'page', 'appearance', 'color', 'dark', 'light', 'layout', 'preset', 'ai'],
    icon: Palette,
  },
  {
    id: 'profile',
    label: 'Edit Profile',
    keywords: ['profile', 'edit profile', 'account', 'owner', 'phone', 'payout'],
    icon: UserPen,
  },
];

const SEARCH_PLACEHOLDERS = {
  overview: 'Search page name (Products, Orders, Theme Settings)...',
  products: 'Search Manage Products by name, SKU, or page...',
  orders: 'Search Vendor Sub-Orders by ID, customer, or page...',
  payouts: 'Search Payouts & Reviews or page...',
  notifications: 'Search Notifications or page...',
  'store-settings': 'Search Store & Operations or page...',
  'seller-page-settings': 'Search Page & Theme Settings or page...',
  profile: 'Search Edit Profile or page...',
};

export default function SellerTopbar({
  activePage,
  storeProfile,
  searchQuery = '',
  onSearchChange,
  onNavigate,
  onOpenNotifications,
  onOpenProfile,
  onRequestLogout,
  onJumpToReview,
  theme = 'light',
  onToggleTheme,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const settingsRef = useRef(null);
  const profileRef = useRef(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchingPages = normalizedQuery
    ? PAGE_DIRECTORY.filter(
        (page) =>
          page.label.toLowerCase().includes(normalizedQuery) ||
          page.id.toLowerCase().includes(normalizedQuery) ||
          page.keywords.some((kw) => kw.includes(normalizedQuery))
      )
    : [];

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setSettingsMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setSettingsMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleSelectPage = (pageId) => {
    onNavigate(pageId);
    onSearchChange('');
    setDropdownOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && matchingPages.length > 0) {
      event.preventDefault();
      handleSelectPage(matchingPages[0].id);
    } else if (event.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  return (
    <header className="seller-topbar">
      {/* Left-Aligned Page-Aware Search Input (no page title heading in navbar) */}
      <div className="topbar-search-wrap" ref={searchRef}>
        <div className="topbar-search-box">
          <Search size={16} className="topbar-search-icon" />
          <input
            type="search"
            className="topbar-search-input"
            placeholder={SEARCH_PLACEHOLDERS[activePage] || SEARCH_PLACEHOLDERS.overview}
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
            }}
            onKeyDown={handleKeyDown}
            aria-label="Search pages and store records"
          />
          {searchQuery && (
            <button
              type="button"
              className="topbar-search-clear"
              onClick={() => {
                onSearchChange('');
                setDropdownOpen(false);
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {dropdownOpen && normalizedQuery && matchingPages.length > 0 && (
          <div className="topbar-search-dropdown" role="listbox" aria-label="Matching pages">
            <span className="topbar-search-group-label">Jump to Page</span>
            {matchingPages.map((page) => {
              const Icon = page.icon;
              return (
                <button
                  key={page.id}
                  type="button"
                  role="option"
                  aria-selected={activePage === page.id}
                  className={`topbar-search-option ${
                    activePage === page.id ? 'is-current' : ''
                  }`}
                  onClick={() => handleSelectPage(page.id)}
                >
                  <span className="topbar-search-option-left">
                    <Icon size={15} />
                    <span>{page.label}</span>
                  </span>
                  <ArrowRight size={14} className="topbar-search-option-arrow" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        {/* Single-Click Dark / Light Theme Toggle */}
        <button
          type="button"
          className={`topbar-theme-btn ${theme === 'dark' ? 'is-dark' : ''}`}
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Seller Notification Bell Drawer */}
        <NotificationBellDrawer
          vendorId={storeProfile?._id}
          activePage={activePage}
          onNavigate={onNavigate}
          onJumpToReview={onJumpToReview}
          onOpenNotifications={onOpenNotifications}
        />

        {/* Seller Settings Dropdown Button */}
        <div className="topbar-settings-anchor" ref={settingsRef}>
          <button
            type="button"
            className={`topbar-icon-btn ${
              settingsMenuOpen ||
              activePage === 'store-settings' ||
              activePage === 'seller-page-settings'
                ? 'is-active'
                : ''
            }`}
            onClick={() => setSettingsMenuOpen((prev) => !prev)}
            aria-label="Open Settings Menu"
            aria-expanded={settingsMenuOpen}
            title="Settings"
          >
            <Settings size={18} />
          </button>

          {settingsMenuOpen && (
            <div
              className="topbar-settings-dropdown"
              role="menu"
              aria-label="Seller settings pages"
            >
              <span className="topbar-settings-group-label">Settings</span>
              <button
                type="button"
                role="menuitem"
                className={`topbar-settings-item ${
                  activePage === 'store-settings' ? 'is-active' : ''
                }`}
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onNavigate?.('store-settings');
                }}
              >
                <SlidersHorizontal size={15} />
                <span>Store &amp; Operations</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={`topbar-settings-item ${
                  activePage === 'seller-page-settings' ? 'is-active' : ''
                }`}
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onNavigate?.('seller-page-settings');
                }}
              >
                <Palette size={15} />
                <span>Page &amp; Theme Settings</span>
                <span className="topbar-settings-pill">Theme &amp; AI</span>
              </button>
            </div>
          )}
        </div>

        {/* Seller Circle Profile Button + Dropdown */}
        <div className="topbar-profile-anchor" ref={profileRef}>
          <button
            type="button"
            className={`topbar-profile-circle-btn ${
              profileMenuOpen || activePage === 'profile' ? 'is-open' : ''
            }`}
            onClick={() => {
              setProfileMenuOpen(false);
              onOpenProfile?.();
            }}
            aria-label="Open Seller Profile Page"
            title={storeProfile.ownerName || 'Seller Profile'}
          >
            {storeProfile.ownerInitials}
          </button>

          {profileMenuOpen && (
            <div
              className="topbar-profile-dropdown"
              role="menu"
              aria-label="Seller profile options"
            >
              <div className="profile-dropdown-header">
                <div className="profile-dropdown-avatar" aria-hidden="true">
                  {storeProfile.ownerInitials}
                </div>
                <div className="profile-dropdown-meta">
                  <strong className="profile-dropdown-name">
                    {storeProfile.ownerName}
                  </strong>
                  <span className="profile-dropdown-store">
                    {storeProfile.storeName}
                  </span>
                  {storeProfile.email && (
                    <span className="profile-dropdown-email">
                      {storeProfile.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="profile-dropdown-divider" />

              <button
                type="button"
                role="menuitem"
                className={`profile-dropdown-item ${
                  activePage === 'profile' ? 'is-active' : ''
                }`}
                onClick={() => {
                  setProfileMenuOpen(false);
                  onOpenProfile?.();
                }}
              >
                <UserPen size={16} />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                className="profile-dropdown-item is-logout"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onRequestLogout?.();
                }}
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
