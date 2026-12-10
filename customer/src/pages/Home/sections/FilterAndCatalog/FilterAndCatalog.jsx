import React from 'react';
import {
  SlidersHorizontal,
  RotateCcw,
  Star,
  ShieldCheck,
  SearchX,
  Tag,
  Banknote,
  LayoutGrid,
  Zap,
  ArrowUpDown,
  Laptop,
  Headphones,
  Home,
  Shirt,
  ShoppingBag,
  Watch,
  Dumbbell,
  HeartPulse,
  Briefcase,
  X,
} from 'lucide-react';
import { ProductCard } from '../../../../components/ProductCard/ProductCard.jsx';
import './FilterAndCatalog.css';

const SIDEBAR_ICONS = {
  'Electronic Devices': Laptop,
  Electronics: Laptop,
  'Electronic Accessories': Headphones,
  'Home & Lifestyle': Home,
  "Men's Fashion": Shirt,
  Apparel: Shirt,
  "Women's Fashion": ShoppingBag,
  'Leather Goods': Briefcase,
  'Watches & Jewellery': Watch,
  'Sports & Outdoor': Dumbbell,
  'Health & Beauty': HeartPulse,
};

export const FilterAndCatalog = ({
  products,
  allProducts,
  categories,
  searchQuery,
  setSearchQuery,
  filters,
  setFilters,
  sortBy,
  setSortBy,
  onResetFilters,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onQuickView,
  isCatalogLoading = false,
  catalogError = '',
  onRetryCatalog,
}) => {
  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    Boolean(filters.category) ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '' ||
    filters.minRating > 0 ||
    filters.minSentiment > 0 ||
    filters.flashOnly;

  const getCategoryCount = (cat) =>
    allProducts.filter(
      (item) =>
        String(item.category || '').trim().toLowerCase() ===
        String(cat || '').trim().toLowerCase()
    ).length;

  return (
    <section id="catalog-section" className="catalog-section">
      <div className="catalog-layout">
        <aside className="facet-sidebar" data-wf-reveal="fade" aria-label="Product catalog filters">
          <div className="facet-sidebar__header">
            <div className="facet-sidebar__title-group">
              <SlidersHorizontal size={17} className="facet-sidebar__icon" />
              <h2 className="facet-sidebar__title">Filters</h2>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                className="facet-sidebar__reset"
                onClick={onResetFilters}
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="facet-group">
            <h3 className="facet-group__label">
              <Tag size={12} />
              <span>Collections</span>
            </h3>
            <div className="facet-cat-list">
              <button
                type="button"
                className={`facet-cat-item ${
                  !filters.category ? 'facet-cat-item--active' : ''
                }`}
                onClick={() => updateFilter('category', '')}
              >
                <span className="facet-cat-item__left">
                  <LayoutGrid size={14} />
                  <span>All Products</span>
                </span>
                <span className="facet-cat-item__count">{allProducts.length}</span>
              </button>

              {categories.map((cat) => {
                const Icon = SIDEBAR_ICONS[cat] || Tag;
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`facet-cat-item ${active ? 'facet-cat-item--active' : ''}`}
                    onClick={() => updateFilter('category', active ? '' : cat)}
                  >
                    <span className="facet-cat-item__left">
                      <Icon size={14} />
                      <span>{cat}</span>
                    </span>
                    <span className="facet-cat-item__count">{getCategoryCount(cat)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="facet-group">
            <h3 className="facet-group__label">
              <Banknote size={12} />
              <span>Price Range (PKR)</span>
            </h3>
            <div className="facet-price-row">
              <input
                type="number"
                min="0"
                placeholder="Min"
                className="facet-input"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                aria-label="Minimum price"
              />
              <span className="facet-price-dash">-</span>
              <input
                type="number"
                min="0"
                placeholder="Max"
                className="facet-input"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                aria-label="Maximum price"
              />
            </div>
          </div>

          <div className="facet-group">
            <h3 className="facet-group__label">
              <Star size={12} />
              <span>Min Star Rating</span>
            </h3>
            <div className="facet-stars" role="group" aria-label="Minimum star rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= filters.minRating;
                return (
                  <button
                    key={star}
                    type="button"
                    className={`facet-stars__btn ${active ? 'facet-stars__btn--active' : ''}`}
                    onClick={() =>
                      updateFilter('minRating', filters.minRating === star ? 0 : star)
                    }
                    aria-label={`${star} stars and up`}
                  >
                    <Star size={17} fill={active ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
              <span className="facet-stars__label">
                {filters.minRating > 0 ? `${filters.minRating}.0+` : 'Any'}
              </span>
            </div>
          </div>

          <div className="facet-group">
            <label htmlFor="filter-sentiment" className="facet-group__label">
              <ShieldCheck size={12} />
              <span>AI Vendor Sentiment</span>
            </label>
            <div className="facet-sentiment">
              <ShieldCheck size={15} className="facet-sentiment__icon" />
              <select
                id="filter-sentiment"
                className="facet-sentiment__select"
                value={filters.minSentiment}
                onChange={(e) => updateFilter('minSentiment', Number(e.target.value))}
              >
                <option value={0}>All Verified Vendors</option>
                <option value={95}>95%+ Positive</option>
                <option value={98}>98%+ Positive</option>
                <option value={99}>99% Elite Trust</option>
              </select>
            </div>
          </div>

          <label className="facet-flash-toggle">
            <input
              type="checkbox"
              checked={filters.flashOnly}
              onChange={(e) => updateFilter('flashOnly', e.target.checked)}
            />
            <Zap size={14} className="facet-flash-toggle__icon" />
            <span>Flash Drops Only</span>
          </label>
        </aside>

        <div className="catalog-main">
          <div className="catalog-toolbar" data-wf-reveal="fade">
            <div className="catalog-toolbar__left">
              <span className="catalog-toolbar__icon">
                <LayoutGrid size={17} />
              </span>
              <div>
                <h2 className="catalog-toolbar__title">
                  {searchQuery.trim()
                    ? `Results for "${searchQuery.trim()}"`
                    : filters.category
                      ? filters.category
                      : filters.flashOnly
                        ? 'Flash Drop Deals'
                        : 'Shop Verified Collection'}
                </h2>
                <span className="catalog-toolbar__count">
                  Showing {products.length} {products.length === 1 ? 'product' : 'products'}
                </span>
              </div>
            </div>

            <div className="catalog-toolbar__sort">
              <ArrowUpDown size={14} className="catalog-toolbar__sort-icon" />
              <label htmlFor="catalog-sort" className="catalog-toolbar__sort-label">
                Sort:
              </label>
              <select
                id="catalog-sort"
                className="catalog-toolbar__select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured &amp; Demand</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Buyer Rating</option>
                <option value="sentiment">Highest AI Trust</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="active-chips">
              {searchQuery.trim() && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => setSearchQuery('')}
                >
                  <span>Search: {searchQuery.trim()}</span>
                  <X size={12} />
                </button>
              )}
              {filters.category && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => updateFilter('category', '')}
                >
                  <span>{filters.category}</span>
                  <X size={12} />
                </button>
              )}
              {filters.minSentiment > 0 && (
                <button
                  type="button"
                  className="active-chip active-chip--emerald"
                  onClick={() => updateFilter('minSentiment', 0)}
                >
                  <span>{filters.minSentiment}%+ AI Trust</span>
                  <X size={12} />
                </button>
              )}
              {filters.flashOnly && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => updateFilter('flashOnly', false)}
                >
                  <span>Flash Drops</span>
                  <X size={12} />
                </button>
              )}
              {filters.minRating > 0 && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => updateFilter('minRating', 0)}
                >
                  <span>{filters.minRating}+ Stars</span>
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          {products.length > 0 ? (
            <div className="catalog-grid">
              {products.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  revealDelay={(idx % 3) * 65}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onOpenProduct={onOpenProduct}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
          ) : isCatalogLoading && allProducts.length === 0 ? (
            <div className="catalog-empty">
              <div className="catalog-empty__icon">
                <ShoppingBag size={32} />
              </div>
              <h3>Loading verified collection...</h3>
              <p>Fetching live products from the Trusify marketplace API.</p>
            </div>
          ) : catalogError && allProducts.length === 0 ? (
            <div className="catalog-empty">
              <div className="catalog-empty__icon">
                <SearchX size={32} />
              </div>
              <h3>Unable to load storefront catalog</h3>
              <p>{catalogError}</p>
              {onRetryCatalog && (
                <button
                  type="button"
                  className="catalog-empty__btn"
                  onClick={onRetryCatalog}
                >
                  Retry Connection
                </button>
              )}
            </div>
          ) : allProducts.length === 0 ? (
            <div className="catalog-empty">
              <div className="catalog-empty__icon">
                <ShoppingBag size={32} />
              </div>
              <h3>No vendor products published yet</h3>
              <p>
                Products uploaded by verified sellers from their Seller Dashboard will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="catalog-empty">
              <div className="catalog-empty__icon">
                <SearchX size={32} />
              </div>
              <h3>No matching products found</h3>
              <p>
                Try adjusting your price range, clearing the rating threshold, or resetting collection filters.
              </p>
              <button
                type="button"
                className="catalog-empty__btn"
                onClick={onResetFilters}
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
