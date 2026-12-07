import React, { useRef } from 'react';
import {
  Type,
  Image as ImageIcon,
  Upload,
  Sparkles,
  MousePointerClick,
  Mail,
  Phone,
  X,
  Package,
} from 'lucide-react';
import './LoginConfigForm.css';

export default function LoginConfigForm({
  draft,
  products,
  productsLoading,
  onChangeField,
  onUploadError,
}) {
  const fileInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      if (onUploadError) {
        onUploadError('Please upload a PNG, JPG, or WebP image file.', 'warning');
      }
      event.target.value = '';
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      if (onUploadError) {
        onUploadError('Banner image must be smaller than 2.5 MB.', 'warning');
      }
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeField('customHeroImageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div className="login-config-form">
      {/* Section 1: Live Browser Tab Title & Brand Heading */}
      <section className="login-config-card">
        <div className="login-config-card__head">
          <Type size={16} className="login-config-card__icon" />
          <div>
            <h3>Live Browser Tab Title &amp; Brand Heading</h3>
            <p>
              Updates the browser tab &lt;title&gt; and the main welcome copy on
              the Login Page.
            </p>
          </div>
        </div>

        <div className="login-config-fields">
          <label className="login-config-field">
            <span>Browser Tab Title (&lt;title&gt;)</span>
            <input
              type="text"
              maxLength={120}
              value={draft.browserTabTitle}
              onChange={(e) => onChangeField('browserTabTitle', e.target.value)}
              placeholder="Trusify — Sign In & Create Account"
            />
          </label>

          <label className="login-config-field">
            <span>Welcome Headline</span>
            <input
              type="text"
              maxLength={120}
              value={draft.welcomeTitle}
              onChange={(e) => onChangeField('welcomeTitle', e.target.value)}
              placeholder="Welcome back to Trusify"
            />
          </label>

          <label className="login-config-field">
            <span>Welcome Subcopy</span>
            <textarea
              rows={2}
              maxLength={240}
              value={draft.welcomeSubtitle}
              onChange={(e) => onChangeField('welcomeSubtitle', e.target.value)}
              placeholder="Sign in with your verified credentials to shop or manage your storefront."
            />
          </label>
        </div>
      </section>

      {/* Section 2: Left Hero Image & Product Linker */}
      <section className="login-config-card">
        <div className="login-config-card__head">
          <ImageIcon size={16} className="login-config-card__icon" />
          <div>
            <h3>Left Hero Image &amp; Product Linker</h3>
            <p>
              Link an active MongoDB product to display its verified rating &amp;
              price, or override with a custom banner.
            </p>
          </div>
        </div>

        <div className="login-config-fields">
          <label className="login-config-field">
            <span className="login-config-field__label-inline">
              <Package size={13} />
              <span>Featured MongoDB Product</span>
            </span>
            <select
              value={draft.featuredProductId || ''}
              onChange={(e) =>
                onChangeField('featuredProductId', e.target.value || null)
              }
              disabled={productsLoading}
            >
              <option value="">Auto-select Top Flagship Product</option>
              {products.map((product) => (
                <option key={product._id || product.id} value={product._id || ''}>
                  {product.title} — PKR{' '}
                  {Number(product.price || 0).toLocaleString('en-PK')}
                </option>
              ))}
            </select>
          </label>

          <div className="login-config-field">
            <div className="login-config-field__row-head">
              <span>Custom Banner Image URL or Upload</span>
              {draft.customHeroImageUrl && (
                <button
                  type="button"
                  className="login-config-clear-btn"
                  onClick={() => onChangeField('customHeroImageUrl', '')}
                >
                  <X size={12} />
                  <span>Use Product Image</span>
                </button>
              )}
            </div>

            <div className="login-config-upload-row">
              <input
                type="url"
                value={
                  draft.customHeroImageUrl?.startsWith('data:image/')
                    ? 'Custom uploaded banner (PNG/JPG/WebP)'
                    : draft.customHeroImageUrl || ''
                }
                readOnly={draft.customHeroImageUrl?.startsWith('data:image/')}
                onChange={(e) =>
                  onChangeField('customHeroImageUrl', e.target.value)
                }
                placeholder="https://images.unsplash.com/..."
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="login-config-file-hidden"
                onChange={handleFileSelect}
              />

              <button
                type="button"
                className="login-config-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                <span>Upload</span>
              </button>
            </div>
            <small className="login-config-hint">
              Supports PNG, JPG, WebP up to 2.5 MB or any public HTTPS image URL.
            </small>
          </div>
        </div>
      </section>

      {/* Section 3: Promo Overlay Headline & Discount Subtext */}
      <section className="login-config-card">
        <div className="login-config-card__head">
          <Sparkles size={16} className="login-config-card__icon" />
          <div>
            <h3>Promo Overlay Headline &amp; Discount Subtext</h3>
            <p>
              Displayed over the bottom editorial scrim on the left 50% showcase
              panel.
            </p>
          </div>
        </div>

        <div className="login-config-fields">
          <label className="login-config-field">
            <span>Promo Headline</span>
            <input
              type="text"
              maxLength={140}
              value={draft.heroHeadline}
              onChange={(e) => onChangeField('heroHeadline', e.target.value)}
              placeholder="Seasonal Flagship Collection Sale"
            />
          </label>

          <label className="login-config-field">
            <span>Discount Subtext</span>
            <textarea
              rows={2}
              maxLength={240}
              value={draft.heroSubtext}
              onChange={(e) => onChangeField('heroSubtext', e.target.value)}
              placeholder="Discounts of up to 50% on AI-verified products across Trusify."
            />
          </label>
        </div>
      </section>

      {/* Section 4: Primary CTA Style & Default Login Tab */}
      <section className="login-config-card">
        <div className="login-config-card__head">
          <MousePointerClick size={16} className="login-config-card__icon" />
          <div>
            <h3>Primary CTA Button Style &amp; Default Login Tab</h3>
            <p>
              Control the editorial button tone and whether Email or Phone is
              preselected.
            </p>
          </div>
        </div>

        <div className="login-config-toggle-grid">
          <div className="login-config-toggle-group">
            <span className="login-config-toggle-label">Primary CTA Color</span>
            <div className="login-config-pills">
              <button
                type="button"
                className={`login-config-pill ${
                  draft.ctaColor === '#0F172A' ? 'is-active' : ''
                }`}
                onClick={() => onChangeField('ctaColor', '#0F172A')}
              >
                <span className="login-config-swatch login-config-swatch--slate" />
                <span>Deep Slate (#0F172A)</span>
              </button>
              <button
                type="button"
                className={`login-config-pill ${
                  draft.ctaColor === '#FF5A1F' ? 'is-active' : ''
                }`}
                onClick={() => onChangeField('ctaColor', '#FF5A1F')}
              >
                <span className="login-config-swatch login-config-swatch--orange" />
                <span>Trusify Orange (#FF5A1F)</span>
              </button>
            </div>
          </div>

          <div className="login-config-toggle-group">
            <span className="login-config-toggle-label">Default Login Method</span>
            <div className="login-config-pills">
              <button
                type="button"
                className={`login-config-pill ${
                  draft.defaultAuthMethod === 'email' ? 'is-active' : ''
                }`}
                onClick={() => onChangeField('defaultAuthMethod', 'email')}
              >
                <Mail size={13} />
                <span>Email</span>
              </button>
              <button
                type="button"
                className={`login-config-pill ${
                  draft.defaultAuthMethod === 'phone' ? 'is-active' : ''
                }`}
                onClick={() => onChangeField('defaultAuthMethod', 'phone')}
              >
                <Phone size={13} />
                <span>Phone number</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
