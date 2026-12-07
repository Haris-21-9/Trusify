import React, { useState, useEffect, useMemo } from 'react';
import { Star, ShieldCheck } from 'lucide-react';
import './EditorialHeroPanel.css';

const SLIDE_INTERVAL_MS = 3800;

const formatPricePKR = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return '';
  return `PKR ${Math.round(num).toLocaleString('en-PK')}`;
};

export const EditorialHeroPanel = ({
  heroImageUrl,
  heroHeadline,
  heroSubtext,
  featuredProduct,
  showcaseProducts = [],
}) => {
  const [failedKeys, setFailedKeys] = useState({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(-1);

  const slides = useMemo(() => {
    const seen = new Set();
    const list = [];

    const pushItem = (item, fallbackKey) => {
      const img = String(item?.imageUrl || '').trim();
      if (!img) return;
      const key = String(item._id || `${item.title || 'item'}-${img}` || fallbackKey);
      if (seen.has(key) || failedKeys[key]) return;
      seen.add(key);
      list.push({
        key,
        title: item.title || 'Trusify Featured Product',
        imageUrl: img,
        price: item.price,
        rating: item.rating,
        sellerName: item.sellerName || '',
        category: item.category || '',
      });
    };

    if (Array.isArray(showcaseProducts)) {
      showcaseProducts.forEach((prod, idx) => pushItem(prod, `seller-${idx}`));
    }

    if (list.length === 0 && featuredProduct?.imageUrl) {
      pushItem(featuredProduct, 'featured');
    }

    if (list.length === 0 && heroImageUrl && !failedKeys['hero-fallback']) {
      list.push({
        key: 'hero-fallback',
        title: featuredProduct?.title || heroHeadline || 'Trusify Featured Product',
        imageUrl: heroImageUrl,
        price: featuredProduct?.price,
        rating: featuredProduct?.rating,
        sellerName: featuredProduct?.sellerName || 'Trusify Official',
        category: featuredProduct?.category || '',
      });
    }

    return list;
  }, [showcaseProducts, featuredProduct, heroImageUrl, heroHeadline, failedKeys]);

  const slideCount = slides.length;

  useEffect(() => {
    if (activeIndex >= slideCount) {
      setActiveIndex(0);
      setPrevIndex(-1);
    }
  }, [activeIndex, slideCount]);

  useEffect(() => {
    if (slideCount <= 1) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % slideCount;
        setPrevIndex(current);
        return next;
      });
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [slideCount]);

  const handleSelectSlide = (nextIdx) => {
    if (nextIdx === activeIndex || nextIdx < 0 || nextIdx >= slideCount) return;
    setPrevIndex(activeIndex);
    setActiveIndex(nextIdx);
  };

  const handleImageError = (slideKey) => {
    setFailedKeys((prev) => ({ ...prev, [slideKey]: true }));
  };

  const currentSlide = slides[activeIndex] || null;
  const formattedPrice = formatPricePKR(currentSlide?.price);
  const formattedRating =
    Number(currentSlide?.rating) > 0 ? Number(currentSlide.rating).toFixed(1) : null;

  return (
    <section
      className="editorial-hero"
      aria-label="Trusify Seller Product Showcase"
    >
      {slideCount > 0 ? (
        <div className="editorial-hero__slider" aria-live="off">
          {slides.map((slide, idx) => {
            const stateClass =
              idx === activeIndex
                ? 'is-active'
                : idx === prevIndex
                  ? 'is-prev'
                  : 'is-next';
            return (
              <div key={slide.key} className={`editorial-hero__slide ${stateClass}`}>
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="editorial-hero__image"
                  onError={() => handleImageError(slide.key)}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="editorial-hero__fallback" aria-hidden="true">
          <svg
            viewBox="0 0 640 800"
            className="editorial-hero__fallback-svg"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="editorialBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="55%" stopColor="#0F172A" />
                <stop offset="100%" stopColor="#090E1A" />
              </linearGradient>
              <radialGradient id="editorialGlow" cx="65%" cy="32%" r="52%">
                <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FF5A1F" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="640" height="800" fill="url(#editorialBgGrad)" />
            <rect width="640" height="800" fill="url(#editorialGlow)" />
            <circle cx="320" cy="340" r="145" fill="rgba(255,255,255,0.06)" />
            <path
              d="M210 340 C210 278 260 228 320 228 C380 228 430 278 430 340"
              stroke="rgba(255,255,255,0.38)"
              strokeWidth="18"
              fill="none"
              strokeLinecap="round"
            />
            <rect x="184" y="330" width="44" height="96" rx="22" fill="#FF5A1F" />
            <rect x="412" y="330" width="44" height="96" rx="22" fill="#FF5A1F" />
          </svg>
        </div>
      )}

      <div className="editorial-hero__scrim" aria-hidden="true" />

      <div className="editorial-hero__bottom">
        <div className="editorial-hero__copy">
          <h1 className="editorial-hero__headline">{heroHeadline}</h1>
          <p className="editorial-hero__subtext">{heroSubtext}</p>
        </div>

        {currentSlide && (
          <div className="editorial-hero__product-pill" aria-live="polite">
            <div className="editorial-hero__product-meta">
              <span className="editorial-hero__product-tag">
                <ShieldCheck size={12} />
                <span>
                  {currentSlide.sellerName || 'Verified Seller'}
                  {currentSlide.category ? ` · ${currentSlide.category}` : ''}
                </span>
              </span>
              <strong className="editorial-hero__product-title">
                {currentSlide.title}
              </strong>
            </div>

            <div className="editorial-hero__product-stats">
              {formattedRating && (
                <span className="editorial-hero__rating tabular-nums">
                  <Star size={12} fill="currentColor" className="editorial-hero__star" />
                  <span>{formattedRating}</span>
                </span>
              )}
              {formattedPrice && (
                <span className="editorial-hero__price tabular-nums">
                  {formattedPrice}
                </span>
              )}
            </div>
          </div>
        )}

        {slideCount > 1 && (
          <div className="editorial-hero__dots-row" aria-label="Product slide controls">
            <div className="editorial-hero__dots">
              {slides.slice(0, 12).map((slide, idx) => (
                <button
                  key={slide.key}
                  type="button"
                  className={`editorial-hero__dot ${
                    idx === activeIndex % Math.min(slideCount, 12) ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectSlide(idx)}
                  aria-label={`Show product ${idx + 1}: ${slide.title}`}
                />
              ))}
            </div>
            <span className="editorial-hero__counter tabular-nums">
              {activeIndex + 1} / {slideCount}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
