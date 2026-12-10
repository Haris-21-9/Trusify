import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { formatPKR } from '../../../../utils/formatters.js';
import './HeroSection.css';

const SLIDE_THEMES = ['dark', 'emerald', 'indigo'];
const PROMO_TONES = ['orange', 'emerald'];

const HeroMedia = ({ src, alt, fallbackLabel, className }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="hero-media__fallback" aria-label={fallbackLabel}>
        <svg viewBox="0 0 180 140" className="hero-media__fallback-svg" aria-hidden="true">
          <rect x="20" y="18" width="140" height="104" rx="16" fill="#E2E8F0" />
          <circle cx="62" cy="54" r="14" fill="#CBD5E1" />
          <path d="M36 106 L74 68 L100 92 L122 76 L146 106 Z" fill="#94A3B8" />
        </svg>
        <span className="hero-media__fallback-text">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
};

export const HeroSection = ({
  products = [],
  categories = [],
  onSelectCategory,
  onApplyQuickFilter,
  onScrollFlash,
  onOpenProduct,
}) => {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  const newestProducts = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    return [...products].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeB !== timeA) return timeB - timeA;
      return Number(b.isFlashSale) - Number(a.isFlashSale) || b.discount - a.discount;
    });
  }, [products]);

  const slides = useMemo(() => {
    if (newestProducts.length === 0) {
      return [];
    }

    const prioritized = newestProducts.slice(0, 10);

    return prioritized.map((product, index) => ({
      id: product.id || product._id || index,
      product,
      badge: product.isFlashSale
        ? `Flash Drop • -${product.discount}% Off`
        : product.discount > 0
          ? `New Arrival • -${product.discount}% Off`
          : `${product.category} • AI-Verified`,
      title: product.title,
      subtitle:
        product.description ||
        `Direct from ${product.vendorName} with ${product.aiSentiment}% verified buyer trust.`,
      price: Number(product.price || 0),
      originalPrice: Number(product.originalPrice || 0),
      ctaLabel: `Shop ${product.category}`,
      filterCategory: product.category,
      vendorName: product.vendorName,
      sentiment: product.aiSentiment,
      image: product.image,
      theme: SLIDE_THEMES[index % SLIDE_THEMES.length],
    }));
  }, [newestProducts]);

  const renderedSlides = useMemo(() => {
    if (slides.length <= 1) return slides;
    return [
      ...slides,
      {
        ...slides[0],
        id: `${slides[0].id}-loop-clone`,
      },
    ];
  }, [slides]);

  const activeDotIndex = slides.length > 0 ? trackIndex % slides.length : 0;

  const promoPool = useMemo(() => {
    if (newestProducts.length === 0) return [];
    const seenIds = new Set();
    const picks = [];
    for (const product of newestProducts) {
      const pid = String(product.id || product._id || '');
      if (!pid || seenIds.has(pid)) continue;
      seenIds.add(pid);
      picks.push(product);
      if (picks.length === 10) break;
    }

    return picks.map((product, idx) => ({
      id: `promo-${product.id || idx}`,
      product,
      eyebrow:
        product.discount > 0 ? `Up to ${product.discount}% Off` : `${product.aiSentiment}% AI Trust`,
      title: product.title,
      subtitle: `${product.category} • ${product.vendorName}`,
      filterType: 'category',
      value: product.category,
      tone: PROMO_TONES[idx % PROMO_TONES.length],
      image: product.image,
    }));
  }, [newestProducts]);

  const promoCards = useMemo(() => {
    if (promoPool.length <= 2) return promoPool;
    const firstIdx = (activeDotIndex * 2) % promoPool.length;
    const secondIdx = (firstIdx + 1) % promoPool.length;
    return [promoPool[firstIdx], promoPool[secondIdx]];
  }, [promoPool, activeDotIndex]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setTrackIndex((prev) => (prev >= slides.length ? 1 : prev + 1));
    }, 4000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    if (trackIndex > slides.length && slides.length > 0) {
      setIsTransitioning(false);
      setTrackIndex(0);
    }
  }, [trackIndex, slides.length]);

  const handleTrackTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return;
    if (slides.length > 1 && trackIndex >= slides.length) {
      setIsTransitioning(false);
      setTrackIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    }
  };

  const handlePrev = () => {
    if (slides.length <= 1) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => (prev <= 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (slides.length <= 1) return;
    setIsTransitioning(true);
    setTrackIndex((prev) => (prev >= slides.length ? 1 : prev + 1));
  };

  if (slides.length === 0) {
    return (
      <section className="hero-section">
        <div className="hero-bento">
          <div className="hero-slider" data-wf-reveal="fade">
            <div className="hero-slide hero-slide--dark">
              <div className="hero-slide__content">
                <span className="hero-slide__badge">
                  <Sparkles size={13} />
                  <span>Trusify AI-Verified Marketplace</span>
                </span>
                <h1 className="hero-slide__title">
                  Verified Multi-Vendor Storefront
                </h1>
                <p className="hero-slide__subtitle">
                  Browse live vendor catalogs protected by NLP sentiment scoring and 14-day buyer escrow.
                </p>
                <div className="hero-slide__actions">
                  <button
                    type="button"
                    className="hero-slide__cta"
                    onClick={() => onSelectCategory(categories[0] || '')}
                  >
                    <span>Browse Catalog</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="hero-section">
      <div className="hero-bento">
        <div className="hero-slider" data-wf-reveal="fade">
          <div
            className="hero-slider__track"
            style={{
              transform: `translateX(-${trackIndex * 100}%)`,
              transition: isTransitioning ? 'transform 0.6s var(--ease-smooth)' : 'none',
            }}
            onTransitionEnd={handleTrackTransitionEnd}
          >
            {renderedSlides.map((slide) => (
              <div
                key={slide.id}
                className={`hero-slide hero-slide--${slide.theme}`}
              >
                <div className="hero-slide__content">
                  <span className="hero-slide__badge">
                    <Sparkles size={13} />
                    <span>{slide.badge}</span>
                  </span>

                  <h1 className="hero-slide__title">{slide.title}</h1>
                  <p className="hero-slide__subtitle">{slide.subtitle}</p>

                  <div className="hero-slide__meta">
                    <div className="hero-slide__pricing">
                      <span className="hero-slide__price">{formatPKR(slide.price)}</span>
                      {slide.originalPrice > slide.price && (
                        <span className="hero-slide__orig">
                          {formatPKR(slide.originalPrice)}
                        </span>
                      )}
                    </div>
                    <span className="hero-slide__vendor">
                      <ShieldCheck size={14} />
                      <span>
                        {slide.vendorName} • {slide.sentiment}% AI Trust
                      </span>
                    </span>
                  </div>

                  <div className="hero-slide__actions">
                    <button
                      type="button"
                      className="hero-slide__cta"
                      onClick={() => onSelectCategory(slide.filterCategory)}
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      className="hero-slide__secondary-cta"
                      onClick={onScrollFlash}
                    >
                      <span>View Flash Drops</span>
                    </button>
                  </div>
                </div>

                <div className="hero-slide__visual">
                  <div
                    className="hero-slide__card-float"
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenProduct?.(slide.product)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProduct?.(slide.product);
                      }
                    }}
                    style={{ cursor: onOpenProduct ? 'pointer' : 'default' }}
                    aria-label={`View ${slide.title}`}
                  >
                    <HeroMedia
                      src={slide.image}
                      alt={slide.title}
                      fallbackLabel={slide.title}
                      className="hero-slide__img"
                    />
                    <div className="hero-slide__float-pill">
                      <ShieldCheck size={14} />
                      <span>Verified Stock</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                className="hero-slider__arrow hero-slider__arrow--prev"
                onClick={handlePrev}
                aria-label="Previous slide"
              >
                <ChevronLeft size={19} />
              </button>

              <button
                type="button"
                className="hero-slider__arrow hero-slider__arrow--next"
                onClick={handleNext}
                aria-label="Next slide"
              >
                <ChevronRight size={19} />
              </button>

              <div className="hero-slider__indicators" role="tablist" aria-label="Hero slides">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    className={`hero-indicator ${
                      activeDotIndex === idx ? 'hero-indicator--active' : ''
                    }`}
                    onClick={() => {
                      setIsTransitioning(true);
                      setTrackIndex(idx);
                    }}
                    aria-label={`Go to slide ${idx + 1}`}
                  >
                    <span className="hero-indicator__fill" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {promoCards.length > 0 && (
          <div className="hero-promos" data-wf-reveal="fade" style={{ '--wf-delay': '80ms' }}>
            {promoCards.map((card) => (
              <button
                key={card.id}
                type="button"
                className={`hero-promo-card hero-promo-card--${card.tone}`}
                onClick={() => (onOpenProduct ? onOpenProduct(card.product) : onApplyQuickFilter(card))}
              >
                <div className="hero-promo-card__copy">
                  <span className="hero-promo-card__eyebrow">{card.eyebrow}</span>
                  <h2 className="hero-promo-card__title">{card.title}</h2>
                  <p className="hero-promo-card__sub">{card.subtitle}</p>
                  <span className="hero-promo-card__link">
                    <span>Explore</span>
                    <ArrowUpRight size={15} />
                  </span>
                </div>
                <div className="hero-promo-card__thumb">
                  <HeroMedia
                    src={card.image}
                    alt={card.title}
                    fallbackLabel={card.title}
                    className="hero-promo-card__img"
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
