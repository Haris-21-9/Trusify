import React, { useState, useEffect } from 'react';
import { Zap, ShieldCheck, ShoppingCart, ArrowRight } from 'lucide-react';
import { formatPKR } from '../../../../utils/formatters.js';
import './FlashSaleSection.css';

const FlashCardMedia = ({ src, alt, discount }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="flash-card__media">
      {!failed ? (
        <img
          src={src}
          alt={alt}
          className="flash-card__img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flash-card__fallback" aria-label="Flash deal image unavailable">
          <svg viewBox="0 0 100 80" className="flash-card__fallback-svg" aria-hidden="true">
            <rect x="10" y="10" width="80" height="60" rx="10" fill="#E2E8F0" />
            <circle cx="34" cy="30" r="7" fill="#CBD5E1" />
            <path d="M18 60 L40 38 L56 52 L68 42 L82 60 Z" fill="#94A3B8" />
          </svg>
        </div>
      )}

      {discount > 0 && (
        <span className="flash-card__badge">-{discount}%</span>
      )}
    </div>
  );
};

export const FlashSaleSection = ({
  products,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onViewAllFlash,
}) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 6, minutes: 42, seconds: 19 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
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
        if (hours < 0) {
          hours = 23;
        }
        return { hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n) => String(n).padStart(2, '0');
  const flashItems = products.filter((item) => item.isFlashSale);

  if (flashItems.length === 0) return null;

  return (
    <section id="flash-sale-section" className="flash-section">
      <div className="flash-section__header" data-wf-reveal="fade">
        <div className="flash-section__title-wrap">
          <div className="flash-section__title-row">
            <span className="flash-section__icon-pill">
              <Zap size={16} fill="currentColor" />
            </span>
            <h2 className="flash-section__title">Flash Drops</h2>
            <span className="flash-section__live-tag">LIVE NOW</span>
          </div>

          <div className="flash-countdown" aria-label="Flash sale countdown">
            <span className="flash-countdown__label">Ends in</span>
            <div className="flash-countdown__digits">
              <span className="flash-countdown__box">{pad(timeLeft.hours)}</span>
              <span className="flash-countdown__sep">:</span>
              <span className="flash-countdown__box">{pad(timeLeft.minutes)}</span>
              <span className="flash-countdown__sep">:</span>
              <span className="flash-countdown__box">{pad(timeLeft.seconds)}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="flash-section__all-btn"
          onClick={onViewAllFlash}
        >
          <span>Filter Flash Deals</span>
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="flash-section__rail">
        {flashItems.map((product, idx) => {
          const totalStock = Math.max(1, Number(product.stockTotal || product.stockLeft || 1));
          const soldPercent = Math.min(
            100,
            Math.max(0, Math.round(((totalStock - product.stockLeft) / totalStock) * 100))
          );

          const handleCardSelect = () => {
            if (onOpenProduct) {
              onOpenProduct(product);
            } else if (onAddToCart) {
              onAddToCart(product);
            }
          };

          const handleClaimDeal = () => {
            if (onAddToCart) {
              onAddToCart(product);
            } else if (onBuyNow) {
              onBuyNow(product);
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
              key={product.id}
              className="flash-card"
              data-wf-reveal=""
              style={{ '--wf-delay': `${(idx % 5) * 65}ms` }}
              onClick={handleCardSelect}
              onKeyDown={handleCardKeyDown}
              role="button"
              tabIndex={0}
              aria-label={`View ${product.title}`}
            >
              <FlashCardMedia
                src={product.image}
                alt={product.title}
                discount={product.discount}
              />

              <div className="flash-card__body">
                <div className="flash-card__trust">
                  <ShieldCheck size={12} />
                  <span>{product.aiSentiment}% AI Trust</span>
                </div>

                <h3 className="flash-card__title" title={product.title}>
                  {product.title}
                </h3>

                <div className="flash-card__pricing">
                  <span className="flash-card__price">{formatPKR(product.price)}</span>
                  {product.originalPrice > product.price && (
                    <span className="flash-card__orig">
                      {formatPKR(product.originalPrice)}
                    </span>
                  )}
                </div>

                <div className="flash-card__stock">
                  <progress
                    className="flash-card__progress"
                    value={soldPercent}
                    max={100}
                  />
                  <div className="flash-card__stock-meta">
                    <span>Only {product.stockLeft} left</span>
                    <span>{soldPercent}% claimed</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="flash-card__add-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClaimDeal();
                  }}
                >
                  <ShoppingCart size={14} />
                  <span>Claim Deal</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
