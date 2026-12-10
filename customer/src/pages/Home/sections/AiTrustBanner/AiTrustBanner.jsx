import React from 'react';
import { ShieldCheck, Cpu, Truck, Sparkles, ArrowRight, Star, Quote, Mic } from 'lucide-react';
import './AiTrustBanner.css';

export const AiTrustBanner = ({ reviews = [], onOpenTracking }) => {
  const pillars = [
    {
      icon: Cpu,
      title: 'AI Buyer Profiling & Smart Match',
      description:
        'Personalized product discovery ranks deals by verified sentiment, fair pricing, and real buyer fit.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Vendor Sentiment',
      description:
        'Every seller displays live NLP-audited feedback scores so you buy with confidence before checkout.',
    },
    {
      icon: Truck,
      title: 'Real-Time Parcel Telemetry',
      description:
        'End-to-end courier checkpoints from vendor packing to doorstep delivery, synced in one modal.',
    },
  ];

  return (
    <section id="ai-trust-section" className="ai-trust">
      <div className="ai-trust__inner" data-wf-reveal="fade">
        <div className="ai-trust__header" data-wf-reveal="">
          <div className="ai-trust__headline">
            <span className="ai-trust__eyebrow">
              <Sparkles size={13} />
              <span>Why Shoppers Trust Trusify</span>
            </span>
            <h2 className="ai-trust__title">
              Built Around Verified Sellers &amp; Transparent Delivery
            </h2>
          </div>

          <button
            type="button"
            className="ai-trust__track-btn"
            onClick={onOpenTracking}
          >
            <span>Open Live Parcel Tracker</span>
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="ai-trust__grid">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="ai-trust__card"
                data-wf-reveal=""
                style={{ '--wf-delay': `${idx * 85}ms` }}
              >
                <div className="ai-trust__card-icon">
                  <Icon size={20} />
                </div>
                <h3 className="ai-trust__card-title">{pillar.title}</h3>
                <p className="ai-trust__card-desc">{pillar.description}</p>
              </article>
            );
          })}
        </div>
      </div>

      <div className="social-proof">
        <div className="social-proof__header" data-wf-reveal="fade">
          <span className="social-proof__eyebrow">Verified Buyer Feedback</span>
          <h3 className="social-proof__title">Loved by Smart Marketplace Shoppers</h3>
        </div>

        {reviews.length === 0 ? (
          <div className="social-proof__empty">
            <ShieldCheck size={22} />
            <p>
              Verified buyer reviews will appear here once customers rate delivered orders.
            </p>
          </div>
        ) : (
          <div className="social-proof__grid">
            {reviews.map((review, idx) => {
              const ratingCount = Math.min(5, Math.max(1, Math.round(Number(review.rating || 5))));
              const buyerName = review.customerId?.name || 'Verified Buyer';
              const verifiedLabel = review.customerId?.isWhatsAppVerified
                ? 'WhatsApp 2FA Verified Buyer'
                : review.productId?.title || 'Verified Purchase';
              return (
                <article
                  key={review._id || review.id}
                  className="review-card"
                  data-wf-reveal=""
                  style={{ '--wf-delay': `${(idx % 3) * 80}ms` }}
                >
                  <div className="review-card__top">
                    <div
                      className="review-card__stars"
                      aria-label={`${ratingCount} out of 5 stars`}
                    >
                      {[...Array(ratingCount)].map((_, idx) => (
                        <Star key={idx} size={14} fill="currentColor" />
                      ))}
                    </div>
                    <Quote size={18} className="review-card__quote-icon" />
                  </div>
                  <p className="review-card__quote">&ldquo;{review.comment}&rdquo;</p>
                  {review.reviewType === 'audio' && (
                    <div style={{ marginTop: 8, marginBottom: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.72rem', fontWeight: 700, color: '#ff5a1f', marginBottom: 4 }}>
                        <Mic size={12} />
                        Audio Review ({review.audioDurationSec || 0}s) · {review.emotionTag || 'Verified'}
                      </span>
                      {review.audioUrl && (
                        <audio controls preload="none" src={review.audioUrl} style={{ width: '100%', height: 30 }} />
                      )}
                    </div>
                  )}
                  <div className="review-card__meta">
                    <strong>{buyerName}</strong>
                    <span>{verifiedLabel}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
