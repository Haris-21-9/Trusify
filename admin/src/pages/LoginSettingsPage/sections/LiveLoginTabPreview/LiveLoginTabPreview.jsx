import React, { useState, useEffect } from 'react';
import {
  Globe,
  Lock,
  Mail,
  Phone,
  Eye,
} from 'lucide-react';
import './LiveLoginTabPreview.css';

export default function LiveLoginTabPreview({
  draft,
  resolvedHeroImage,
}) {
  const [previewMethod, setPreviewMethod] = useState(
    draft.defaultAuthMethod === 'phone' ? 'phone' : 'email'
  );
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setPreviewMethod(draft.defaultAuthMethod === 'phone' ? 'phone' : 'email');
  }, [draft.defaultAuthMethod]);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedHeroImage]);

  const isOrangeCta = String(draft.ctaColor).toUpperCase() === '#FF5A1F';

  return (
    <aside className="live-preview-card" aria-label="Live Login Page Preview">
      <div className="live-preview-card__head">
        <div>
          <h3>Live Browser Tab &amp; Split-Screen Preview</h3>
          <p>Updates instantaneously as you adjust titles, imagery, or CTA styles.</p>
        </div>
        <span className="live-preview-card__badge">Live Simulator</span>
      </div>

      {/* Browser Chrome & Live Tab Bar Mockup */}
      <div className="browser-mockup">
        <div className="browser-mockup__tab-strip">
          <div className="browser-mockup__dots" aria-hidden="true">
            <span className="browser-mockup__dot browser-mockup__dot--red" />
            <span className="browser-mockup__dot browser-mockup__dot--amber" />
            <span className="browser-mockup__dot browser-mockup__dot--green" />
          </div>

          <div className="browser-mockup__active-tab" title={draft.browserTabTitle}>
            <span className="browser-mockup__favicon">T</span>
            <span className="browser-mockup__tab-title">
              {draft.browserTabTitle || 'Trusify — Sign In & Create Account'}
            </span>
          </div>
        </div>

        <div className="browser-mockup__address-bar">
          <Lock size={11} className="browser-mockup__lock" />
          <Globe size={11} className="browser-mockup__globe" />
          <span className="browser-mockup__url">http://localhost:3003/login</span>
        </div>

        {/* Mini 50/50 Editorial Split Simulator */}
        <div className="mini-split-stage">
          {/* Left 50% Hero Panel */}
          <div className="mini-hero">
            {!imgFailed && resolvedHeroImage ? (
              <img
                src={resolvedHeroImage}
                alt={draft.heroHeadline || 'Login Showcase'}
                className="mini-hero__img"
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="mini-hero__fallback" aria-hidden="true">
                <svg viewBox="0 0 240 300" className="mini-hero__fallback-svg">
                  <rect width="240" height="300" fill="#1E293B" />
                  <circle cx="120" cy="120" r="46" fill="rgba(255,90,31,0.3)" />
                  <path
                    d="M84 122 C84 100 100 84 120 84 C140 84 156 100 156 122"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            )}

            <div className="mini-hero__scrim" aria-hidden="true" />

            <div className="mini-hero__bottom">
              <h4 className="mini-hero__headline">
                {draft.heroHeadline || 'Seasonal Flagship Collection Sale'}
              </h4>
              <p className="mini-hero__subtext">
                {draft.heroSubtext ||
                  'Discounts of up to 50% on AI-verified products across Trusify.'}
              </p>
            </div>
          </div>

          {/* Right 50% Minimalist Woodelle-Style Form */}
          <div className="mini-form">
            <div className="mini-form__brand">
              <span className="mini-form__mark">T</span>
              <span className="mini-form__wordmark">Trusify</span>
            </div>

            <div className="mini-form__head">
              <p>
                {draft.welcomeSubtitle ||
                  'Sign in with your verified credentials to continue.'}
              </p>
            </div>

            <div className="mini-form__switch">
              <button
                type="button"
                className={`mini-form__switch-btn ${
                  previewMethod === 'email' ? 'is-active' : ''
                }`}
                onClick={() => setPreviewMethod('email')}
              >
                Email
              </button>
              <button
                type="button"
                className={`mini-form__switch-btn ${
                  previewMethod === 'phone' ? 'is-active' : ''
                }`}
                onClick={() => setPreviewMethod('phone')}
              >
                Phone number
              </button>
            </div>

            <div className="mini-form__fields">
              <div className="mini-form__input">
                {previewMethod === 'phone' ? (
                  <Phone size={11} />
                ) : (
                  <Mail size={11} />
                )}
                <span>
                  {previewMethod === 'phone'
                    ? '+92 301 9988776'
                    : 'Enter your email'}
                </span>
              </div>

              <div className="mini-form__input mini-form__input--pass">
                <span className="mini-form__input-left">
                  <Lock size={11} />
                  <span>••••••••</span>
                </span>
                <Eye size={11} />
              </div>

              <div className="mini-form__action-row">
                <span className="mini-form__remember">Remember me</span>
                <span className="mini-form__forgot">Forget password?</span>
              </div>

              <div
                className={`mini-form__cta ${
                  isOrangeCta ? 'mini-form__cta--orange' : 'mini-form__cta--slate'
                }`}
              >
                Sign In
              </div>
            </div>

            <p className="mini-form__legal">
              Don&apos;t have an account? <strong>Sign Up</strong>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
