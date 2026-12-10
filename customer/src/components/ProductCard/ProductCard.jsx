import React, { useState } from 'react';
import { Heart, ShoppingCart, Star, ShieldCheck, Store, Flame, Eye, Zap } from 'lucide-react';
import { formatPKR } from '../../utils/formatters.js';
import './ProductCard.css';

export const ProductCard = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onQuickView,
  revealDelay = 0,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const demandModifier =
    product.demandTag === 'Selling Fast'
      ? 'product-card__demand--fast'
      : product.demandTag === 'High Demand'
        ? 'product-card__demand--high'
        : 'product-card__demand--trending';

  const swatches = product.swatches || [];

  const handleCardSelect = () => {
    if (onOpenProduct) {
      onOpenProduct(product);
    } else if (onQuickView) {
      onQuickView(product);
    } else if (onAddToCart) {
      onAddToCart(product);
    }
  };

  const handleCardKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardSelect();
    }
  };

  return (
    <article
      className="product-card"
      data-wf-reveal=""
      style={{ '--wf-delay': `${revealDelay}ms` }}
      onClick={handleCardSelect}
      onKeyDown={handleCardKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View ${product.title}`}
    >
      <div className="product-card__media">
        {!imgFailed ? (
          <img
            src={product.image}
            alt={product.title}
            className="product-card__img"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="product-card__fallback" aria-label="Product image unavailable">
            <svg
              viewBox="0 0 120 120"
              className="product-card__fallback-svg"
              role="img"
              aria-hidden="true"
            >
              <rect x="14" y="22" width="92" height="76" rx="12" fill="#E2E8F0" />
              <circle cx="42" cy="48" r="9" fill="#CBD5E1" />
              <path
                d="M24 84 L50 58 L68 74 L82 62 L98 84 Z"
                fill="#94A3B8"
              />
            </svg>
            <span className="product-card__fallback-label">Trusify Verified Item</span>
          </div>
        )}

        <div className="product-card__top-layer">
          {product.discount > 0 ? (
            <span className="product-card__discount-badge">-{product.discount}%</span>
          ) : (
            <span />
          )}

          <div className="product-card__icon-stack">
            <button
              type="button"
              className={`product-card__action-icon ${
                isWishlisted ? 'product-card__action-icon--active' : ''
              }`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product.id);
              }}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              title="Wishlist"
            >
              <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              className="product-card__action-icon"
              onClick={(e) => {
                e.stopPropagation();
                (onOpenProduct || onQuickView)?.(product);
              }}
              aria-label={`View ${product.title}`}
              title="View Details"
            >
              <Eye size={15} />
            </button>
          </div>
        </div>

        <div className="product-card__quick-actions">
          <button
            type="button"
            className="product-card__quick-add"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
          >
            <ShoppingCart size={14} />
            <span>Add to Cart</span>
          </button>
          <button
            type="button"
            className="product-card__quick-buy"
            onClick={(e) => {
              e.stopPropagation();
              if (onBuyNow) {
                onBuyNow(product);
              } else {
                onAddToCart(product);
              }
            }}
          >
            <Zap size={14} />
            <span>Buy Now</span>
          </button>
        </div>
      </div>

      <div className="product-card__body">
        <div className="product-card__vendor-row">
          <span className="product-card__vendor">
            <Store size={12} />
            <span>{product.vendorName}</span>
          </span>
          <span className={`product-card__demand ${demandModifier}`}>
            <Flame size={11} />
            <span>{product.demandTag}</span>
          </span>
        </div>

        <h3 className="product-card__title-btn" title={product.title}>
          {product.title}
        </h3>

        <div className="product-card__trust-line">
          <span className="product-card__sentiment">
            <ShieldCheck size={13} />
            <span>✓ {product.aiSentiment}% Positive</span>
          </span>

          {swatches.length > 0 && (
            <div className="product-card__swatches" aria-label="Available finishes">
              {swatches.slice(0, 3).map((sw) => (
                <span
                  key={sw.name}
                  className={`product-card__swatch product-card__swatch--${sw.tone}`}
                  title={sw.name}
                />
              ))}
            </div>
          )}
        </div>

        <div className="product-card__footer">
          <div className="product-card__pricing">
            <span className="product-card__price">{formatPKR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="product-card__original-price">
                {formatPKR(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="product-card__rating">
            <Star size={13} className="product-card__star" fill="currentColor" />
            <span className="product-card__rating-score">{product.rating.toFixed(1)}</span>
            <span className="product-card__reviews">({product.reviews})</span>
          </div>
        </div>
      </div>
    </article>
  );
};
