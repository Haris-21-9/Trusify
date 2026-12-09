import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  ShieldCheck,
  Store,
  ShoppingCart,
  Heart,
  Truck,
  Undo2,
  Plus,
  Minus,
  CheckCircle2,
  Flame,
  Zap,
  Sparkles,
} from 'lucide-react';
import { formatPKR } from '../../utils/formatters.js';
import './ProductQuickViewModal.css';

export const ProductQuickViewModal = ({
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [selectedSwatch, setSelectedSwatch] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setSelectedSwatch(0);
    setImgFailed(false);
  }, [product]);

  useEffect(() => {
    if (!product) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [product, onClose]);

  if (!product) return null;

  const swatches = product.swatches || [{ name: 'Standard', tone: 'obsidian' }];
  const activeSwatch = swatches[selectedSwatch] || swatches[0];

  const handleAdd = () => {
    onAddToCart(product, quantity);
    onClose();
  };

  const handleBuy = () => {
    if (onBuyNow) {
      onBuyNow(product, quantity);
    } else {
      onAddToCart(product, quantity);
    }
    onClose();
  };

  return (
    <div className="quick-view__backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="quick-view" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="quick-view__close"
          onClick={onClose}
          aria-label="Close product quick view"
        >
          <X size={20} />
        </button>

        <div className="quick-view__grid">
          <div className="quick-view__gallery">
            <div className="quick-view__media">
              {!imgFailed ? (
                <img
                  src={product.image}
                  alt={product.title}
                  className="quick-view__img"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="quick-view__fallback" aria-label="Product preview unavailable">
                  <svg viewBox="0 0 140 120" className="quick-view__fallback-svg" aria-hidden="true">
                    <rect x="15" y="15" width="110" height="90" rx="14" fill="#E2E8F0" />
                    <circle cx="48" cy="48" r="11" fill="#CBD5E1" />
                    <path d="M26 92 L58 60 L82 82 L98 68 L116 92 Z" fill="#94A3B8" />
                  </svg>
                </div>
              )}

              {product.discount > 0 && (
                <span className="quick-view__discount">-{product.discount}% OFF</span>
              )}
            </div>

            <div className="quick-view__trust-strip">
              <div className="quick-view__trust-item">
                <Truck size={15} />
                <span>Free Express Over PKR 75</span>
              </div>
              <div className="quick-view__trust-item">
                <Undo2 size={15} />
                <span>14-Day Buyer Escrow</span>
              </div>
            </div>
          </div>

          <div className="quick-view__details">
            <div className="quick-view__top-meta">
              <span className="quick-view__category">{product.category}</span>
              <span className="quick-view__sku">SKU: {product.sku || `TRS-${product.id}`}</span>
            </div>

            <h2 className="quick-view__title">{product.title}</h2>

            <div className="quick-view__badges">
              <span className="quick-view__vendor">
                <Store size={13} />
                <span>{product.vendorName}</span>
              </span>
              <span className="quick-view__sentiment">
                <ShieldCheck size={13} />
                <span>✓ {product.aiSentiment}% Positive Sentiment</span>
              </span>
              <span className="quick-view__demand">
                <Flame size={13} />
                <span>{product.demandTag}</span>
              </span>
            </div>

            <div className="quick-view__rating-row">
              <div className="quick-view__stars">
                <Star size={15} fill="currentColor" className="quick-view__star" />
                <strong>{product.rating.toFixed(1)}</strong>
              </div>
              <span className="quick-view__reviews">{product.reviews} verified buyer reviews</span>
              <span className="quick-view__stock">
                <CheckCircle2 size={13} />
                <span>{product.stockLeft} in stock</span>
              </span>
            </div>

            <div className="quick-view__price-box">
              <span className="quick-view__price">{formatPKR(product.price)}</span>
              {product.originalPrice > product.price && (
                <span className="quick-view__orig">{formatPKR(product.originalPrice)}</span>
              )}
              {product.originalPrice > product.price && (
                <span className="quick-view__save-tag">
                  Save {formatPKR(product.originalPrice - product.price)}
                </span>
              )}
            </div>

            <p className="quick-view__desc">{product.description}</p>

            {product.longevityPrediction && (
              <div
                style={{
                  margin: '10px 0 14px',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  fontSize: '0.8rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#0f172a' }}>
                    <Sparkles size={13} color="#ff5a1f" />
                    AI Longevity Predictor
                  </span>
                  <span style={{ fontWeight: 800, color: '#059669' }}>
                    {product.longevityPrediction.longevityScore}% · {product.longevityPrediction.expectedLifespanMonths} mo ({product.longevityPrediction.marketRelevanceTrend})
                  </span>
                </div>
                <div style={{ color: '#475569', fontSize: '0.75rem' }}>
                  {product.longevityPrediction.careAndUpgradeTip}
                </div>
              </div>
            )}

            <div className="quick-view__swatches">
              <span className="quick-view__label">
                Edition / Finish: <strong>{activeSwatch.name}</strong>
              </span>
              <div className="quick-view__swatch-row">
                {swatches.map((swatch, idx) => (
                  <button
                    key={swatch.name}
                    type="button"
                    className={`quick-view__swatch quick-view__swatch--${swatch.tone} ${
                      selectedSwatch === idx ? 'quick-view__swatch--active' : ''
                    }`}
                    onClick={() => setSelectedSwatch(idx)}
                    aria-label={`Select ${swatch.name}`}
                    title={swatch.name}
                  />
                ))}
              </div>
            </div>

            <div className="quick-view__actions">
              <div className="quick-view__qty">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>

              <button
                type="button"
                className="quick-view__add-btn"
                onClick={handleAdd}
              >
                <ShoppingCart size={16} />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                className="quick-view__buy-btn"
                onClick={handleBuy}
              >
                <Zap size={16} />
                <span>Buy Now — {formatPKR(product.price * quantity)}</span>
              </button>

              <button
                type="button"
                className={`quick-view__wish-btn ${
                  isWishlisted ? 'quick-view__wish-btn--active' : ''
                }`}
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
