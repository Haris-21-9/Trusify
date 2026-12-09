import React from 'react';
import { HeroSection } from './sections/HeroSection/HeroSection.jsx';
import { QuickCategories } from './sections/QuickCategories/QuickCategories.jsx';
import { FlashSaleSection } from './sections/FlashSaleSection/FlashSaleSection.jsx';
import { FilterAndCatalog } from './sections/FilterAndCatalog/FilterAndCatalog.jsx';
import { AiTrustBanner } from './sections/AiTrustBanner/AiTrustBanner.jsx';
import './Home.css';

export const Home = ({
  allProducts,
  filteredProducts,
  categories,
  reviews = [],
  searchQuery,
  setSearchQuery,
  filters,
  setFilters,
  sortBy,
  setSortBy,
  onResetFilters,
  onSelectCategory,
  onApplyQuickFilter,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onQuickView,
  onOpenTracking,
  isCatalogLoading = false,
  catalogError = '',
  onRetryCatalog,
}) => {
  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleViewAllFlash = () => {
    setFilters((prev) => ({
      ...prev,
      flashOnly: true,
    }));
    scrollToSection('catalog-section');
  };

  return (
    <div className="home-page">
      <div className="home-page__container">
        <HeroSection
          products={allProducts}
          categories={categories}
          onSelectCategory={onSelectCategory}
          onApplyQuickFilter={onApplyQuickFilter}
          onScrollFlash={() => scrollToSection('flash-sale-section')}
          onOpenProduct={onOpenProduct || onQuickView}
        />

        <QuickCategories
          categories={categories}
          filters={filters}
          onApplyQuickFilter={onApplyQuickFilter}
        />

        <FlashSaleSection
          products={allProducts}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
          onOpenProduct={onOpenProduct || onQuickView}
          onViewAllFlash={handleViewAllFlash}
        />

        <FilterAndCatalog
          products={filteredProducts}
          allProducts={allProducts}
          categories={categories}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filters={filters}
          setFilters={setFilters}
          sortBy={sortBy}
          setSortBy={setSortBy}
          onResetFilters={onResetFilters}
          wishlist={wishlist}
          onToggleWishlist={onToggleWishlist}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
          onOpenProduct={onOpenProduct || onQuickView}
          onQuickView={onQuickView}
          isCatalogLoading={isCatalogLoading}
          catalogError={catalogError}
          onRetryCatalog={onRetryCatalog}
        />

        <AiTrustBanner reviews={reviews} onOpenTracking={onOpenTracking} />
      </div>
    </div>
  );
};
