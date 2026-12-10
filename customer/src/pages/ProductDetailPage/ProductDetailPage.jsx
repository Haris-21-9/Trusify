import React, { useState, useEffect, useCallback } from 'react';
import {
  ChevronRight,
  ArrowLeft,
  Star,
  ShieldCheck,
  Store,
  Heart,
  Share2,
  MapPin,
  Truck,
  Banknote,
  RotateCcw,
  Sparkles,
  Plus,
  Minus,
  ShoppingCart,
  Zap,
  CheckCircle2,
  MessageSquare,
  Send,
  AlertCircle,
  Flame,
} from 'lucide-react';
import { fetchProductDetails, submitCustomerReview } from '../../services/api.js';
import { formatPKR } from '../../utils/formatters.js';
import { ProductCard } from '../../components/ProductCard/ProductCard.jsx';
import './ProductDetailPage.css';

const FREE_SHIPPING_THRESHOLD = 75;

const renderStars = (score, size = 15) => {
  const rounded = Math.round(Number(score || 0));
  return [1, 2, 3, 4, 5].map((idx) => (
    <Star
      key={idx}
      size={size}
      className={idx <= rounded ? 'pdp-star--filled' : 'pdp-star--empty'}
      fill={idx <= rounded ? 'currentColor' : 'none'}
    />
  ));
};

export const ProductDetailPage = ({
  product,
  allProducts = [],
  wishlist = [],
  currentUser = null,
  isBuyerAuthenticated = false,
  onBackToStore,
  onSelectCategory,
  onFilterByVendor,
  onOpenProduct,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onRequireAuthForReview,
  onProductStatsUpdated,
}) => {
  const [liveProduct, setLiveProduct] = useState(product);
  const [reviews, setReviews] = useState([]);
  const [ratingBreakdown, setRatingBreakdown] = useState([
    { star: 5, count: 0, pct: 0 },
    { star: 4, count: 0, pct: 0 },
    { star: 3, count: 0, pct: 0 },
    { star: 2, count: 0, pct: 0 },
    { star: 1, count: 0, pct: 0 },
  ]);
  const [sellerStats, setSellerStats] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [selectedSwatch, setSelectedSwatch] = useState(0);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [flashTimer, setFlashTimer] = useState({ hours: 6, minutes: 42, seconds: 19 });
  const [copiedLink, setCopiedLink] = useState(false);

  // Review composer state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmittedMsg, setReviewSubmittedMsg] = useState('');

  const loadProductDetails = useCallback(async (targetId) => {
    if (!targetId) return;
    setIsLoadingDetails(true);
    try {
      const res = await fetchProductDetails(targetId);
      if (res?.product) {
        setLiveProduct(res.product);
        onProductStatsUpdated?.(res.product);
      }
      if (Array.isArray(res?.reviews)) {
        setReviews(res.reviews);
      }
      if (Array.isArray(res?.ratingBreakdown) && res.ratingBreakdown.length > 0) {
        setRatingBreakdown(res.ratingBreakdown);
      }
      if (res?.sellerStats) {
        setSellerStats(res.sellerStats);
      }
    } catch {
      // Fall back to catalog product snapshot if offline
    } finally {
      setIsLoadingDetails(false);
    }
  }, [onProductStatsUpdated]);

  useEffect(() => {
    setLiveProduct(product);
    setQuantity(1);
    setSelectedSwatch(0);
    setActiveImageIndex(0);
    setImgFailed(false);
    setReviewError('');
    setReviewSubmittedMsg('');
    setReviewComment('');
    setReviewRating(5);
    if (product?.id) {
      loadProductDetails(product.id);
    }
  }, [product?.id, loadProductDetails]);

  useEffect(() => {
    if (!liveProduct?.isFlashSale) return undefined;
    const timer = setInterval(() => {
      setFlashTimer((prev) => {
        let { hours, minutes, seconds } = prev;
        seconds -= 1;
        if (seconds < 0) {
          seconds = 59;
          minutes -= 1;
        }
        if (minutes < 0) {
          minutes = 59;
          hours -= 1;
        }
        if (hours < 0) hours = 23;
        return { hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [liveProduct?.isFlashSale]);

  if (!liveProduct) return null;

  const activeProduct = liveProduct;
  const isWishlisted = wishlist.includes(activeProduct.id);
  const swatches =
    Array.isArray(activeProduct.swatches) && activeProduct.swatches.length > 0
      ? activeProduct.swatches
      : [{ name: 'Standard Edition', tone: 'obsidian' }];
  const activeSwatch = swatches[selectedSwatch] || swatches[0];
  const pad = (n) => String(n).padStart(2, '0');

  const totalReviews = Number(activeProduct.reviews ?? reviews.length ?? 0);
  const displayRating = Number(activeProduct.rating ?? 4.8);
  const stockLeft = Number(activeProduct.stockLeft ?? 0);
  const maxQty = stockLeft > 0 ? stockLeft : 99;
  const savings =
    activeProduct.originalPrice > activeProduct.price
      ? Math.round((activeProduct.originalPrice - activeProduct.price) * 100) / 100
      : 0;
  const shippingFee = activeProduct.price >= FREE_SHIPPING_THRESHOLD ? 0 : 4.99;

  const totalStock = Math.max(1, Number(activeProduct.stockTotal || stockLeft || 1));
  const soldPercent = Math.min(
    100,
    Math.max(0, Math.round(((totalStock - stockLeft) / totalStock) * 100))
  );

  const relatedProducts = allProducts
    .filter(
      (item) =>
        item.id !== activeProduct.id &&
        (item.category === activeProduct.category || item.vendorName === activeProduct.vendorName)
    )
    .slice(0, 4);

  const handleShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewSubmittedMsg('');

    if (!isBuyerAuthenticated) {
      onRequireAuthForReview?.(activeProduct);
      return;
    }

    const cleanComment = reviewComment.trim();
    if (!cleanComment) {
      setReviewError('Please write your product review before submitting.');
      return;
    }

    setIsSubmittingReview(true);
    try {
      const res = await submitCustomerReview({
        productId: activeProduct.id,
        rating: reviewRating,
        comment: cleanComment,
      });

      setReviewComment('');
      setReviewRating(5);
      setReviewSubmittedMsg(
        res?.message || 'Thank you! Your review has been saved and synced with the seller & admin.'
      );
      await loadProductDetails(activeProduct.id);
    } catch (err) {
      setReviewError(err.message || 'Could not submit review. Please try again.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const scrollToReviews = () => {
    const el = document.getElementById('product-reviews-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pdp-page">
      <div className="pdp-container">
        {/* Top Breadcrumb Bar */}
        <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="pdp-back-btn" onClick={onBackToStore}>
            <ArrowLeft size={15} />
            <span>Back to Shop</span>
          </button>

          <div className="pdp-breadcrumb__trail">
            <button type="button" onClick={onBackToStore}>
              Home
            </button>
            <ChevronRight size={14} />
            <button
              type="button"
              onClick={() => onSelectCategory?.(activeProduct.category)}
            >
              {activeProduct.category}
            </button>
            {activeProduct.subCategory && (
              <>
                <ChevronRight size={14} />
                <span>{activeProduct.subCategory}</span>
              </>
            )}
            <ChevronRight size={14} />
            <span className="pdp-breadcrumb__current">{activeProduct.title}</span>
          </div>
        </nav>

        {/* Daraz-style 3-Column Main Product Showcase */}
        <section className="pdp-main-card" data-wf-reveal="fade">
          {/* Column 1: Gallery */}
          <div className="pdp-gallery">
            {(() => {
              const galleryImages =
                Array.isArray(activeProduct.images) && activeProduct.images.length > 0
                  ? activeProduct.images
                  : activeProduct.image
                    ? [activeProduct.image]
                    : [];
              const activeGalleryImage =
                galleryImages[activeImageIndex] || galleryImages[0] || activeProduct.image || '';

              return (
                <>
                  <div className="pdp-gallery__stage">
                    {!imgFailed && activeGalleryImage ? (
                      <img
                        src={activeGalleryImage}
                        alt={activeProduct.title}
                        className="pdp-gallery__img"
                        onError={() => setImgFailed(true)}
                      />
                    ) : (
                      <div className="pdp-gallery__fallback" aria-label="Product image unavailable">
                        <svg viewBox="0 0 140 120" className="pdp-gallery__fallback-svg" aria-hidden="true">
                          <rect x="15" y="15" width="110" height="90" rx="14" fill="#E2E8F0" />
                          <circle cx="48" cy="48" r="11" fill="#CBD5E1" />
                          <path d="M26 92 L58 60 L82 82 L98 68 L116 92 Z" fill="#94A3B8" />
                        </svg>
                        <span>Trusify Verified Item</span>
                      </div>
                    )}

                    {activeProduct.discount > 0 && (
                      <span className="pdp-gallery__discount">-{activeProduct.discount}%</span>
                    )}
                  </div>

                  <div className="pdp-gallery__thumbs">
                    {galleryImages.length > 0 ? (
                      galleryImages.map((imgSrc, idx) => (
                        <button
                          key={`pdp-thumb-${idx}`}
                          type="button"
                          className={`pdp-gallery__thumb ${
                            activeImageIndex === idx ? 'pdp-gallery__thumb--active' : ''
                          }`}
                          onClick={() => {
                            setImgFailed(false);
                            setActiveImageIndex(idx);
                          }}
                          aria-label={`Product image ${idx + 1}`}
                        >
                          <img src={imgSrc} alt={`${activeProduct.title} ${idx + 1}`} />
                        </button>
                      ))
                    ) : (
                      <button
                        type="button"
                        className="pdp-gallery__thumb pdp-gallery__thumb--active"
                        aria-label="Primary product image"
                      >
                        <Store size={18} />
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>

          {/* Column 2: Core Product Details & Actions */}
          <div className="pdp-info">
            {activeProduct.isFlashSale && (
              <div className="pdp-flash-bar">
                <div className="pdp-flash-bar__left">
                  <span className="pdp-flash-bar__tag">
                    <Zap size={13} fill="currentColor" />
                    FLASH DROP
                  </span>
                  <span className="pdp-flash-bar__ends">
                    Ends in {pad(flashTimer.hours)}:{pad(flashTimer.minutes)}:{pad(flashTimer.seconds)}
                  </span>
                </div>
                <div className="pdp-flash-bar__right">
                  <span>{activeProduct.soldCount || 0} sold</span>
                  <progress className="pdp-flash-bar__progress" value={soldPercent} max={100} />
                </div>
              </div>
            )}

            <div className="pdp-top-meta">
              <span className="pdp-category-pill">{activeProduct.category}</span>
              <span className="pdp-sku-text">SKU: {activeProduct.sku || `TRS-${activeProduct.id}`}</span>
              {activeProduct.demandTag && (
                <span className="pdp-demand-pill">
                  <Flame size={12} />
                  <span>{activeProduct.demandTag}</span>
                </span>
              )}
            </div>

            <div className="pdp-title-row">
              <h1 className="pdp-title">{activeProduct.title}</h1>
              <div className="pdp-title-actions">
                <button
                  type="button"
                  className="pdp-icon-btn"
                  onClick={handleShare}
                  title={copiedLink ? 'Link copied!' : 'Share product'}
                  aria-label="Share product"
                >
                  <Share2 size={17} />
                </button>
                <button
                  type="button"
                  className={`pdp-icon-btn ${isWishlisted ? 'pdp-icon-btn--wish' : ''}`}
                  onClick={() => onToggleWishlist?.(activeProduct.id)}
                  title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-label="Wishlist"
                >
                  <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>

            <div className="pdp-rating-strip">
              <button
                type="button"
                className="pdp-rating-link"
                onClick={scrollToReviews}
              >
                <span className="pdp-stars-row">{renderStars(displayRating, 14)}</span>
                <span className="pdp-rating-text">
                  {displayRating.toFixed(1)} · Ratings ({totalReviews})
                </span>
              </button>

              <span className="pdp-divider">|</span>

              <span className="pdp-sentiment-pill">
                <ShieldCheck size={13} />
                <span>✓ {activeProduct.aiSentiment}% AI Positive</span>
              </span>
            </div>

            <div className="pdp-brand-line">
              <span className="pdp-brand-label">Seller:</span>
              <button
                type="button"
                className="pdp-brand-link"
                onClick={() => onFilterByVendor?.(activeProduct.vendorName)}
              >
                {activeProduct.vendorName}
              </button>
              <span className="pdp-divider">|</span>
              <button
                type="button"
                className="pdp-brand-link"
                onClick={() => onFilterByVendor?.(activeProduct.vendorName)}
              >
                More from {activeProduct.vendorName}
              </button>
            </div>

            <div className="pdp-price-block">
              <div className="pdp-price-row">
                <span
                  className={`pdp-price-main ${
                    activeProduct.isFlashSale ? 'pdp-price-main--flash' : ''
                  }`}
                >
                  {formatPKR(activeProduct.price)}
                </span>
                {activeProduct.originalPrice > activeProduct.price && (
                  <span className="pdp-price-orig">
                    {formatPKR(activeProduct.originalPrice)}
                  </span>
                )}
                {activeProduct.discount > 0 && (
                  <span className="pdp-price-pct">-{activeProduct.discount}% OFF</span>
                )}
                {savings > 0 && (
                  <span className="pdp-price-save">Save {formatPKR(savings)}</span>
                )}
              </div>
            </div>

            <div className="pdp-option-block">
              <span className="pdp-option-label">
                Edition / Variant: <strong>{activeSwatch.name}</strong>
              </span>
              <div className="pdp-swatch-row">
                {swatches.map((sw, idx) => (
                  <button
                    key={sw.name}
                    type="button"
                    className={`pdp-swatch pdp-swatch--${sw.tone} ${
                      selectedSwatch === idx ? 'pdp-swatch--active' : ''
                    }`}
                    onClick={() => setSelectedSwatch(idx)}
                    aria-label={sw.name}
                    title={sw.name}
                  />
                ))}
              </div>
            </div>

            <div className="pdp-qty-row">
              <span className="pdp-option-label">Quantity</span>
              <div className="pdp-qty-control">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={quantity >= maxQty}
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>
              <span className="pdp-stock-note">
                {stockLeft > 0 ? `${stockLeft} items available` : 'Out of stock'}
              </span>
            </div>

            <div className="pdp-cta-row">
              <button
                type="button"
                className="pdp-btn-cart"
                disabled={stockLeft === 0}
                onClick={() => onAddToCart?.(activeProduct, quantity)}
              >
                <ShoppingCart size={16} />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                className="pdp-btn-buy"
                disabled={stockLeft === 0}
                onClick={() => onBuyNow?.(activeProduct, quantity)}
              >
                <Zap size={16} />
                <span>Buy Now — {formatPKR(activeProduct.price * quantity)}</span>
              </button>
            </div>
          </div>

          {/* Column 3: Daraz-style Delivery, Warranty & Seller Trust Sidebar */}
          <aside className="pdp-sidebar">
            <div className="pdp-side-box">
              <div className="pdp-side-heading">Delivery Options</div>

              <div className="pdp-side-item">
                <MapPin size={17} className="pdp-side-icon" />
                <div>
                  <strong>
                    {currentUser?.address?.city || 'Lahore'}, Pakistan
                  </strong>
                  <span>Nationwide TCS &amp; Express Courier</span>
                </div>
              </div>

              <div className="pdp-side-item pdp-side-item--split">
                <div className="pdp-side-item__left">
                  <Truck size={17} className="pdp-side-icon" />
                  <div>
                    <strong>Standard Delivery</strong>
                    <span>Guaranteed in 2 - 3 Days</span>
                  </div>
                </div>
                <strong className="pdp-side-fee">
                  {shippingFee === 0 ? 'FREE' : formatPKR(shippingFee)}
                </strong>
              </div>

              <div className="pdp-side-item">
                <Banknote size={17} className="pdp-side-icon" />
                <div>
                  <strong>Cash on Delivery Available</strong>
                  <span>Pay securely at your doorstep</span>
                </div>
              </div>
            </div>

            <div className="pdp-side-box">
              <div className="pdp-side-heading">Return &amp; Warranty</div>

              <div className="pdp-side-item">
                <RotateCcw size={17} className="pdp-side-icon" />
                <div>
                  <strong>14 Days Easy Return</strong>
                  <span>Protected by Trusify Buyer Escrow</span>
                </div>
              </div>

              {activeProduct.longevityPrediction && (
                <div className="pdp-side-item">
                  <Sparkles size={17} className="pdp-side-icon pdp-side-icon--orange" />
                  <div>
                    <strong>
                      AI Longevity {activeProduct.longevityPrediction.longevityScore}% ·{' '}
                      {activeProduct.longevityPrediction.expectedLifespanMonths} mo
                    </strong>
                    <span>{activeProduct.longevityPrediction.careAndUpgradeTip}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="pdp-side-box">
              <div className="pdp-seller-top">
                <div>
                  <span className="pdp-side-heading pdp-side-heading--tight">Sold by</span>
                  <strong className="pdp-seller-name">{activeProduct.vendorName}</strong>
                </div>
                <span className="pdp-verified-tag">
                  <ShieldCheck size={13} /> Verified
                </span>
              </div>

              <div className="pdp-seller-metrics">
                <div>
                  <span>Positive Seller</span>
                  <strong>
                    {sellerStats?.sellerPositivePct ?? activeProduct.aiSentiment}%
                  </strong>
                </div>
                <div>
                  <span>Seller Reviews</span>
                  <strong>{sellerStats?.sellerReviewCount ?? totalReviews}</strong>
                </div>
                <div>
                  <span>Avg Rating</span>
                  <strong>
                    {(sellerStats?.sellerAvgRating || displayRating).toFixed(1)} ★
                  </strong>
                </div>
              </div>

              <button
                type="button"
                className="pdp-visit-store-btn"
                onClick={() => onFilterByVendor?.(activeProduct.vendorName)}
              >
                <Store size={14} />
                <span>GO TO STORE</span>
              </button>
            </div>
          </aside>
        </section>

        {/* Product Specifications & Description */}
        <section className="pdp-section-card" data-wf-reveal="">
          <h2 className="pdp-section-title">
            Product Details of {activeProduct.title}
          </h2>
          <p className="pdp-description">
            {activeProduct.description ||
              `Authentic ${activeProduct.title} supplied directly by ${activeProduct.vendorName} under Trusify AI Trust verification and 14-day buyer escrow protection.`}
          </p>
          <div className="pdp-specs-grid">
            <div>
              <span>Category</span>
              <strong>{activeProduct.category}</strong>
            </div>
            <div>
              <span>SKU</span>
              <strong>{activeProduct.sku || `TRS-${activeProduct.id}`}</strong>
            </div>
            <div>
              <span>Seller</span>
              <strong>{activeProduct.vendorName}</strong>
            </div>
            <div>
              <span>Stock Available</span>
              <strong>{stockLeft} units</strong>
            </div>
          </div>
        </section>

        {/* Ratings & Reviews Section (Synced with Product, Seller & Admin) */}
        <section id="product-reviews-section" className="pdp-section-card" data-wf-reveal="">
          <div className="pdp-reviews-header">
            <h2 className="pdp-section-title">
              Ratings &amp; Reviews of {activeProduct.title}
            </h2>
            <span className="pdp-reviews-sync-note">
              <ShieldCheck size={14} />
              <span>Synced with {activeProduct.vendorName} &amp; Trusify AI Admin</span>
            </span>
          </div>

          <div className="pdp-reviews-summary">
            <div className="pdp-reviews-score">
              <div className="pdp-reviews-big">
                <strong>{displayRating.toFixed(1)}</strong>
                <span>/5</span>
              </div>
              <div className="pdp-stars-row">{renderStars(displayRating, 20)}</div>
              <p className="pdp-reviews-count">
                {totalReviews} {totalReviews === 1 ? 'Rating' : 'Ratings'}
              </p>
            </div>

            <div className="pdp-reviews-bars">
              {ratingBreakdown.map((row) => (
                <div key={row.star} className="pdp-bar-row">
                  <div className="pdp-bar-stars">{renderStars(row.star, 13)}</div>
                  <div className="pdp-bar-track">
                    <div
                      className="pdp-bar-fill"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="pdp-bar-count">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Write a Product Review */}
          <form className="pdp-review-form" onSubmit={handleSubmitReview}>
            <div className="pdp-review-form__top">
              <span className="pdp-review-form__title">
                <MessageSquare size={15} />
                <span>Write a Review for this Product</span>
              </span>
              <div className="pdp-star-picker" role="group" aria-label="Select star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`pdp-star-pick-btn ${
                      star <= reviewRating ? 'pdp-star-pick-btn--active' : ''
                    }`}
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  >
                    <Star size={18} fill={star <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
                <span className="pdp-star-pick-label">{reviewRating}.0 / 5</span>
              </div>
            </div>

            <textarea
              className="pdp-review-textarea"
              rows={3}
              placeholder="Share your experience with product quality, delivery, and packaging..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />

            {reviewError && (
              <div className="pdp-review-alert pdp-review-alert--error" role="alert">
                <AlertCircle size={14} />
                <span>{reviewError}</span>
              </div>
            )}

            {reviewSubmittedMsg && (
              <div className="pdp-review-alert pdp-review-alert--success">
                <CheckCircle2 size={14} />
                <span>{reviewSubmittedMsg}</span>
              </div>
            )}

            <div className="pdp-review-form__actions">
              <button
                type="submit"
                className="pdp-review-submit"
                disabled={isSubmittingReview}
              >
                <Send size={14} />
                <span>{isSubmittingReview ? 'Submitting...' : 'Submit Review'}</span>
              </button>
            </div>
          </form>

          {/* Product Reviews Feed */}
          <div className="pdp-reviews-list">
            {isLoadingDetails && reviews.length === 0 ? (
              <p className="pdp-reviews-empty">Loading product reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="pdp-reviews-empty">
                No reviews yet for this product. Be the first verified buyer to rate it!
              </p>
            ) : (
              reviews.map((rev) => {
                const reviewerName = rev.customerId?.name || 'Verified Buyer';
                const dateText = rev.createdAt
                  ? new Date(rev.createdAt).toLocaleDateString('en-PK', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '';

                return (
                  <article key={rev._id} className="pdp-review-item">
                    <div className="pdp-review-item__top">
                      <div className="pdp-stars-row">{renderStars(rev.rating, 14)}</div>
                      <span className="pdp-review-date">{dateText}</span>
                    </div>

                    <div className="pdp-review-author">
                      <strong>{reviewerName}</strong>
                      <span className="pdp-verified-buyer">
                        <CheckCircle2 size={12} /> Verified Purchase
                      </span>
                      {rev.emotionTag && (
                        <span className="pdp-emotion-chip">{rev.emotionTag}</span>
                      )}
                    </div>

                    <p className="pdp-review-comment">{rev.comment}</p>

                    {rev.sellerReply && (
                      <div className="pdp-seller-reply">
                        <strong>Seller Response ({activeProduct.vendorName}):</strong>
                        <p>{rev.sellerReply}</p>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="pdp-related">
            <h2 className="pdp-section-title" data-wf-reveal="fade">More Products You May Like</h2>
            <div className="pdp-related-grid">
              {relatedProducts.map((item, idx) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  revealDelay={(idx % 4) * 65}
                  isWishlisted={wishlist.includes(item.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onOpenProduct={onOpenProduct}
                  onQuickView={onOpenProduct}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
