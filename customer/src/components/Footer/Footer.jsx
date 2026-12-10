import React, { useState } from 'react';
import {
  Instagram,
  Twitter,
  Youtube,
  Send,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import './Footer.css';

export const Footer = ({ onOpenTracking, onSelectCategory, onSubscribe }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    if (onSubscribe) {
      await onSubscribe(email.trim());
    }
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="footer">
      <div className="footer__container">
        <div className="footer__newsletter" data-wf-reveal="">
          <div className="footer__newsletter-copy">
            <h3>Get Verified Deal Alerts First</h3>
            <p>Weekly curated drops from 98%+ AI-trusted vendors with zero spam.</p>
          </div>
          {subscribed ? (
            <div className="footer__newsletter-done">
              <CheckCircle2 size={17} />
              <span>You&apos;re subscribed to Trusify Insider Drops!</span>
            </div>
          ) : (
            <form className="footer__newsletter-form" onSubmit={handleSubscribe}>
              <div className="footer__newsletter-input-wrap">
                <Mail size={16} className="footer__newsletter-icon" />
                <input
                  type="email"
                  required
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="footer__newsletter-input"
                  aria-label="Email address for newsletter"
                />
              </div>
              <button type="submit" className="footer__newsletter-btn">
                Subscribe
              </button>
            </form>
          )}
        </div>

        <div className="footer__grid" data-wf-reveal="fade" style={{ '--wf-delay': '80ms' }}>
          <div className="footer__brand-col">
            <div className="footer__brand">
              <span className="footer__logo-mark">T</span>
              <span className="footer__logo-text">Trusify</span>
            </div>
            <p className="footer__tagline">
              High-trust multi-vendor marketplace powered by AI sentiment scoring, buyer escrow protection, and live parcel telemetry.
            </p>
            <div className="footer__socials" aria-label="Trusify social links">
              <a
                href="#catalog-section"
                className="footer__social-link"
                aria-label="Explore Trusify Instagram Storefront"
              >
                <Instagram size={17} />
              </a>
              <a
                href="#flash-sale-section"
                className="footer__social-link"
                aria-label="Trusify Flash Drops Updates"
              >
                <Twitter size={17} />
              </a>
              <a
                href="#ai-trust-section"
                className="footer__social-link"
                aria-label="Trusify AI Trust Showcase"
              >
                <Youtube size={17} />
              </a>
              <button
                type="button"
                className="footer__social-link"
                onClick={onOpenTracking}
                aria-label="Live Parcel Telemetry"
              >
                <Send size={17} />
              </button>
            </div>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Customer Care</h4>
            <ul className="footer__list">
              <li>
                <button type="button" className="footer__link" onClick={onOpenTracking}>
                  Track My Order
                </button>
              </li>
              <li>
                <a href="#catalog-section" className="footer__link">
                  Browse Verified Deals
                </a>
              </li>
              <li>
                <a href="#flash-sale-section" className="footer__link">
                  Flash Drop Guarantee
                </a>
              </li>
              <li>
                <a href="#ai-trust-section" className="footer__link">
                  14-Day Buyer Protection
                </a>
              </li>
              <li>
                <a href="#ai-trust-section" className="footer__link">
                  100% Verified Network
                </a>
              </li>
            </ul>
          </div>

          <div className="footer__col">
            <h4 className="footer__heading">Top Collections</h4>
            <ul className="footer__list">
              {[
                'Electronic Devices',
                'Electronic Accessories',
                'Home & Lifestyle',
                'Sports & Outdoor',
              ].map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    className="footer__link"
                    onClick={() => onSelectCategory(cat)}
                  >
                    {cat}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="footer__link"
                  onClick={() => onSelectCategory('All')}
                >
                  All Collections
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>Copyright &copy; 2026 Trusify Marketplace. All rights reserved.</span>
          <div className="footer__bottom-links">
            <a href="#ai-trust-section" className="footer__bottom-link">
              14-Day Buyer Escrow
            </a>
            <a href="#ai-trust-section" className="footer__bottom-link">
              AI Trust Scoring
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
