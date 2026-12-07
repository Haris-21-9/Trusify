import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  ShoppingCart,
  Heart,
  PackageSearch,
  Sparkles,
  User,
  LogOut,
  X,
  ChevronDown,
  Smile,
  Package,
  Star,
  XCircle,
} from 'lucide-react';
import { CustomerAlertPopover } from '../CustomerAlertPopover/CustomerAlertPopover.jsx';
import { formatPKR } from '../../utils/formatters.js';
import './Navbar.css';

export const Navbar = ({
  products,
  searchQuery,
  setSearchQuery,
  cartCount,
  wishlistCount,
  totalSavings,
  isCartBumping,
  currentUser,
  onOpenAuth,
  onOpenAccount,
  onLogout,
  onOpenCart,
  onOpenTracking,
  onOpenBuyerHub,
  onLogoClick,
  onSearchSubmit,
  onNavigateSection,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const searchBoxRef = useRef(null);
  const accountMenuRef = useRef(null);

  const suggestions = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (trimmed.length < 2) return [];

    const seen = new Set();
    const list = [];

    products.forEach((product) => {
      if (product.category.toLowerCase().includes(trimmed) && !seen.has(product.category)) {
        seen.add(product.category);
        list.push({ label: product.category, kind: 'Category' });
      }
    });

    products.forEach((product) => {
      if (product.vendorName.toLowerCase().includes(trimmed) && !seen.has(product.vendorName)) {
        seen.add(product.vendorName);
        list.push({ label: product.vendorName, kind: 'Verified Vendor' });
      }
    });

    products.forEach((product) => {
      if (product.title.toLowerCase().includes(trimmed) && !seen.has(product.title)) {
        seen.add(product.title);
        list.push({ label: product.title, kind: 'Product' });
      }
    });

    return list.slice(0, 6);
  }, [products, searchQuery]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target)) {
        setShowAccountMenu(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowAccountMenu(false);
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleAccountNav = (tab) => {
    setShowAccountMenu(false);
    if (onOpenAccount) onOpenAccount(tab);
  };

  const accountButtonLabel = currentUser
    ? `${String(currentUser.name || currentUser.email?.split('@')[0] || 'MY').toUpperCase()}'S ACCOUNT`
    : '';

  const handleSelectSuggestion = (value) => {
    setSearchQuery(value);
    setShowSuggestions(false);
    if (onSearchSubmit) onSearchSubmit();
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (onSearchSubmit) onSearchSubmit();
  };

  return (
    <header className="navbar">
      <div className="navbar__utility">
        <div className="navbar__container navbar__utility-inner">
          <div className="navbar__utility-links">
            <button
              type="button"
              className="navbar__utility-btn"
              onClick={onOpenTracking}
            >
              <PackageSearch size={14} />
              <span>Track My Order</span>
            </button>
            <span className="navbar__divider" aria-hidden="true" />
            <button
              type="button"
              className="navbar__utility-btn"
              onClick={() => onOpenBuyerHub && onOpenBuyerHub('closet')}
            >
              <Sparkles size={14} />
              <span>Smart Closet &amp; Trade-In</span>
            </button>
            <span className="navbar__divider" aria-hidden="true" />
            {currentUser ? (
              <div className="navbar__account-dropdown" ref={accountMenuRef}>
                <button
                  type="button"
                  className="navbar__account-trigger"
                  onClick={() => setShowAccountMenu((prev) => !prev)}
                  aria-expanded={showAccountMenu}
                  aria-haspopup="menu"
                  title={`${currentUser.name || 'Buyer'}'s Account`}
                >
                  <span className="navbar__account-label">{accountButtonLabel}</span>
                  <ChevronDown size={13} className="navbar__account-caret" />
                </button>

                {showAccountMenu && (
                  <div className="navbar__account-menu" role="menu">
                    <button
                      type="button"
                      className="navbar__account-item"
                      role="menuitem"
                      onClick={() => handleAccountNav('manage')}
                    >
                      <Smile size={16} />
                      <span>Manage My Account</span>
                    </button>
                    <button
                      type="button"
                      className="navbar__account-item"
                      role="menuitem"
                      onClick={() => handleAccountNav('orders')}
                    >
                      <Package size={16} />
                      <span>My Orders</span>
                    </button>
                    <button
                      type="button"
                      className="navbar__account-item"
                      role="menuitem"
                      onClick={() => handleAccountNav('wishlist')}
                    >
                      <Heart size={16} />
                      <span>My Wishlist &amp; Followed Stores</span>
                    </button>
                    <button
                      type="button"
                      className="navbar__account-item"
                      role="menuitem"
                      onClick={() => handleAccountNav('reviews')}
                    >
                      <Star size={16} />
                      <span>My Reviews</span>
                    </button>
                    <button
                      type="button"
                      className="navbar__account-item"
                      role="menuitem"
                      onClick={() => handleAccountNav('returns')}
                    >
                      <XCircle size={16} />
                      <span>My Returns &amp; Cancellations</span>
                    </button>
                    <button
                      type="button"
                      className="navbar__account-item navbar__account-item--logout"
                      role="menuitem"
                      onClick={() => {
                        setShowAccountMenu(false);
                        onLogout();
                      }}
                    >
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="navbar__auth-links">
                <button
                  type="button"
                  className="navbar__utility-btn"
                  onClick={() => onOpenAuth && onOpenAuth('login')}
                >
                  <User size={14} />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  className="navbar__utility-cta"
                  onClick={() => onOpenAuth && onOpenAuth('signup')}
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="navbar__main">
        <div className="navbar__container navbar__main-inner">
          <div className="navbar__left-group">
            <button
              type="button"
              className="navbar__brand"
              onClick={onLogoClick}
              aria-label="Trusify Home"
            >
              <span className="navbar__logo-mark">T</span>
              <span className="navbar__logo-text">Trusify</span>
            </button>

            <nav className="navbar__nav" aria-label="Primary navigation">
              <button
                type="button"
                className="navbar__nav-link"
                onClick={() => onNavigateSection('catalog-section')}
              >
                Shop
              </button>
              <button
                type="button"
                className="navbar__nav-link"
                onClick={() => onNavigateSection('flash-sale-section')}
              >
                Flash Drops
              </button>
              <button
                type="button"
                className="navbar__nav-link"
                onClick={() => onNavigateSection('quick-categories-section')}
              >
                Collections
              </button>
              <button
                type="button"
                className="navbar__nav-link"
                onClick={() => onNavigateSection('ai-trust-section')}
              >
                AI Trust
              </button>
            </nav>
          </div>

          <form className="navbar__search" ref={searchBoxRef} onSubmit={handleFormSubmit}>
            <div className="navbar__search-bar">
              <Search size={17} className="navbar__search-lead" />
              <input
                type="text"
                className="navbar__search-input"
                placeholder="Search products, sellers, or categories..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="navbar__clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="navbar__search-submit">
                Search
              </button>
            </div>

            {showSuggestions && suggestions.length > 0 && (
              <div className="navbar__suggestions" role="listbox">
                {suggestions.map((item) => (
                  <button
                    key={`${item.kind}-${item.label}`}
                    type="button"
                    className="navbar__suggestion-item"
                    onClick={() => handleSelectSuggestion(item.label)}
                  >
                    <span className="navbar__suggestion-left">
                      <Search size={14} className="navbar__suggestion-icon" />
                      <span className="navbar__suggestion-text">{item.label}</span>
                    </span>
                    <span className="navbar__suggestion-kind">{item.kind}</span>
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="navbar__actions">
            {currentUser && (
              <div
                className="navbar__savings-pill"
                title="Estimated total savings from Trusify deals & AI price matching"
              >
                <Sparkles size={14} className="navbar__savings-icon" />
                <span>Saved {formatPKR(totalSavings)}</span>
              </div>
            )}

            <button
              type="button"
              className="navbar__icon-btn navbar__track-mobile"
              onClick={() =>
                currentUser
                  ? onOpenAccount && onOpenAccount('manage')
                  : onOpenAuth && onOpenAuth('login')
              }
              aria-label={currentUser ? 'Manage my account' : 'Login or Sign Up'}
              title={currentUser ? 'Manage My Account' : 'Login / Sign Up'}
            >
              <User size={19} />
            </button>

            <button
              type="button"
              className="navbar__icon-btn navbar__track-mobile"
              onClick={onOpenTracking}
              aria-label="Track my order"
              title="Track My Order"
            >
              <PackageSearch size={20} />
            </button>

            <CustomerAlertPopover
              currentUser={currentUser}
              onOpenTracking={onOpenTracking}
            />

            <button
              type="button"
              className="navbar__icon-btn"
              onClick={() =>
                currentUser && onOpenAccount
                  ? onOpenAccount('wishlist')
                  : onSearchSubmit && onSearchSubmit()
              }
              aria-label="Wishlist items"
              title="Wishlist"
            >
              <Heart size={20} />
              {wishlistCount > 0 && (
                <span className="navbar__badge navbar__badge--dark">{wishlistCount}</span>
              )}
            </button>

            <button
              type="button"
              className={`navbar__cart-btn ${isCartBumping ? 'navbar__cart-btn--bump' : ''}`}
              onClick={onOpenCart}
              aria-label="Open shopping cart"
            >
              <ShoppingCart size={19} />
              <span className="navbar__cart-label">Cart</span>
              <span className="navbar__badge navbar__badge--orange">{cartCount}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
