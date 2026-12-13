import { useRef } from 'react';
import {
  Globe,
  ImagePlus,
  Link2,
  Trash2,
  Lock,
  Mail,
  Coins,
  Percent,
  Wrench,
  Monitor,
  Smartphone,
} from 'lucide-react';
import './BrandIdentityForm.css';

const CURRENCIES = ['PKR', 'USD', 'AED', 'GBP', 'EUR'];

const readImageFileAsDataUrl = (file, maxDim = 512) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml' || rawDataUrl.length <= 220000) {
        resolve(rawDataUrl);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });

function ImageUploadRow({
  label,
  hint,
  value,
  placeholder,
  resetLabel = 'Remove Image',
  maxDim = 320,
  onChange,
  onErrorToast,
}) {
  const fileRef = useRef(null);
  const cleanVal = String(value || '').trim();

  const handleOpenPicker = () => {
    fileRef.current?.click();
  };

  const handleFilePick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onErrorToast?.('Please choose a valid PNG, JPG, SVG, or WebP image file.', 'warning');
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file, maxDim);
      onChange(dataUrl);
    } catch (err) {
      onErrorToast?.(err.message || 'Unable to load image.', 'danger');
    }
  };

  return (
    <div className="brand-media-field">
      <div className="brand-media-field__header">
        <span className="brand-form-label">{label}</span>
        {cleanVal && (
          <button
            type="button"
            className="brand-media-reset-btn"
            onClick={() => onChange('')}
          >
            <Trash2 size={12} />
            <span>{resetLabel}</span>
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/*"
        className="brand-file-hidden"
        onChange={handleFilePick}
        aria-label={label}
      />

      <div
        role="button"
        tabIndex={0}
        className={`brand-dropzone ${cleanVal ? 'has-media' : ''}`}
        onClick={handleOpenPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenPicker();
          }
        }}
      >
        <div className="brand-dropzone__thumb">
          {cleanVal ? (
            <img src={cleanVal} alt={label} className="brand-dropzone__img" />
          ) : (
            <ImagePlus size={20} className="brand-dropzone__icon" />
          )}
        </div>
        <div className="brand-dropzone__copy">
          <strong>{cleanVal ? 'Click to replace from device' : 'Click to upload from device'}</strong>
          <small>{hint}</small>
        </div>
      </div>

      <div className="brand-url-input-wrap">
        <Link2 size={13} className="brand-url-icon" />
        <input
          type="url"
          className="brand-form-input brand-form-input--with-icon"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
      </div>
    </div>
  );
}

export default function BrandIdentityForm({
  values,
  availableProductImages = [],
  onChange,
  onErrorToast,
}) {
  return (
    <div className="brand-identity-form">
      {/* Unified Marketplace & Multi-Terminal Identity */}
      <section className="brand-form-card">
        <div className="brand-form-card__head">
          <div className="brand-form-title-row">
            <Globe size={17} className="brand-form-icon" />
            <h3>Website &amp; Multi-Terminal Identity</h3>
          </div>
          <p>
            Configure primary brand identity, browser tab titles across Admin, Customer &amp; Seller portals, and store currency
          </p>
        </div>

        <div className="brand-form-grid">
          <label className="brand-form-field">
            <span className="brand-form-label">Main Brand Name</span>
            <input
              type="text"
              className="brand-form-input"
              value={values.mainBrandName}
              onChange={(e) => onChange('mainBrandName', e.target.value)}
              placeholder="Trusify"
              required
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Mail size={13} /> Support Email
            </span>
            <input
              type="email"
              className="brand-form-input"
              value={values.supportEmail}
              onChange={(e) => onChange('supportEmail', e.target.value)}
              placeholder="support@trusify.pk"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Monitor size={13} /> Customer Terminal Title
            </span>
            <input
              type="text"
              className="brand-form-input"
              value={values.customerTerminalName}
              onChange={(e) => onChange('customerTerminalName', e.target.value)}
              placeholder="Trusify — Online AI Marketplace"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Monitor size={13} /> Seller Terminal Title
            </span>
            <input
              type="text"
              className="brand-form-input"
              value={values.sellerTerminalName}
              onChange={(e) => onChange('sellerTerminalName', e.target.value)}
              placeholder="Trusify Seller Portal — Vendor Workspace"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Monitor size={13} /> Admin Terminal Title
            </span>
            <input
              type="text"
              className="brand-form-input"
              value={values.adminTerminalName}
              onChange={(e) => onChange('adminTerminalName', e.target.value)}
              placeholder="Trusify — Super Admin Command Center"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Smartphone size={13} /> Mobile App Name
            </span>
            <input
              type="text"
              className="brand-form-input"
              value={values.mobileTerminalName}
              onChange={(e) => onChange('mobileTerminalName', e.target.value)}
              placeholder="Trusify"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Coins size={13} /> Settlement Currency
            </span>
            <select
              className="brand-form-input"
              value={values.currencySymbol}
              onChange={(e) => onChange('currencySymbol', e.target.value)}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">
              <Percent size={13} /> Sales Tax Rate (%)
            </span>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              className="brand-form-input tabular-nums"
              value={values.salesTaxRate}
              onChange={(e) => onChange('salesTaxRate', e.target.value)}
            />
          </label>
        </div>

        <div className="brand-media-stack">
          <ImageUploadRow
            label="Master Brand Logo & Browser Favicon"
            hint="PNG, JPG, SVG, or WebP · Applied across Web Terminals & Mobile App"
            value={values.brandLogoUrl}
            placeholder="https://example.com/trusify-logo.png"
            maxDim={256}
            onChange={(val) => onChange('brandLogoUrl', val)}
            onErrorToast={onErrorToast}
          />

          <ImageUploadRow
            label="Mobile App Logo (Optional Override)"
            hint="PNG, JPG, SVG, or WebP · Leave empty to use Master Brand Logo (or default website T mark)"
            value={values.mobileLogoUrl}
            placeholder="https://example.com/trusify-mobile-logo.png"
            resetLabel="Use Master Logo"
            maxDim={256}
            onChange={(val) => onChange('mobileLogoUrl', val)}
            onErrorToast={onErrorToast}
          />
        </div>

        <div className="brand-toggle-row">
          <div className="brand-toggle-row__copy">
            <span className="brand-toggle-row__title">
              <Wrench size={14} /> Storefront Maintenance Mode
            </span>
            <small>
              Pause customer storefront checkouts while keeping Super Admin access live
            </small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(values.maintenanceMode)}
            className={`brand-switch ${values.maintenanceMode ? 'is-on' : ''}`}
            onClick={() => onChange('maintenanceMode', !values.maintenanceMode)}
          >
            <span className="brand-switch__thumb" />
          </button>
        </div>
      </section>

      {/* Consolidated Login & Sign-Up Page Branding Section */}
      <section className="brand-form-card">
        <div className="brand-form-card__head">
          <div className="brand-form-title-row">
            <Lock size={17} className="brand-form-icon" />
            <h3>🔐 LOGIN &amp; SIGN-UP PAGE BRANDING, LOGO &amp; HERO IMAGE</h3>
          </div>
          <p>
            Syncs live with your Editorial 50/50 Split AuthPage on localhost:3003 (Logo, Tab Title, Hero Banner &amp; Headline)
          </p>
        </div>

        <div className="brand-form-grid">
          <label className="brand-form-field">
            <span className="brand-form-label">Login Page Brand Name</span>
            <input
              type="text"
              className="brand-form-input"
              value={values.loginPageBrandName}
              onChange={(e) => onChange('loginPageBrandName', e.target.value)}
              placeholder="Trusify"
            />
          </label>

          <label className="brand-form-field">
            <span className="brand-form-label">Login Browser Tab Title</span>
            <input
              type="text"
              className="brand-form-input"
              value={values.loginBrowserTabTitle}
              onChange={(e) => onChange('loginBrowserTabTitle', e.target.value)}
              placeholder="Trusify — Sign In & Create Account"
            />
          </label>

          <label className="brand-form-field brand-form-field--full">
            <span className="brand-form-label">Login Hero Headline</span>
            <input
              type="text"
              className="brand-form-input"
              value={values.loginHeroHeadline}
              onChange={(e) => onChange('loginHeroHeadline', e.target.value)}
              placeholder="Seasonal Flagship Collection Sale"
            />
          </label>

          <label className="brand-form-field brand-form-field--full">
            <span className="brand-form-label">Login Hero Discount / Subtext</span>
            <textarea
              rows={2}
              className="brand-form-textarea"
              value={values.loginHeroSubtext}
              onChange={(e) => onChange('loginHeroSubtext', e.target.value)}
              placeholder="Discounts of up to 50% on AI-verified products across Trusify."
            />
          </label>

          <div className="brand-form-field brand-form-field--full">
            <span className="brand-form-label">Sign In Button Accent Color</span>
            <div className="cta-color-switch">
              <button
                type="button"
                className={`cta-color-pill ${
                  String(values.loginCtaColor || '#0F172A').toUpperCase() === '#0F172A'
                    ? 'is-selected'
                    : ''
                }`}
                onClick={() => onChange('loginCtaColor', '#0F172A')}
              >
                <span className="cta-color-swatch cta-color-swatch--slate" />
                <span>Deep Slate (#0F172A)</span>
              </button>
              <button
                type="button"
                className={`cta-color-pill ${
                  String(values.loginCtaColor || '').toUpperCase() === '#FF5A1F'
                    ? 'is-selected'
                    : ''
                }`}
                onClick={() => onChange('loginCtaColor', '#FF5A1F')}
              >
                <span className="cta-color-swatch cta-color-swatch--orange" />
                <span>Trusify Orange (#FF5A1F)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="brand-media-stack">
          <ImageUploadRow
            label="Login Page Logo"
            hint="Displayed above 'Welcome back to Brand' on right panel · PNG, JPG, SVG, WebP"
            value={values.loginLogoUrl}
            placeholder="https://example.com/login-logo.png"
            resetLabel="Remove Logo"
            maxDim={256}
            onChange={(val) => onChange('loginLogoUrl', val)}
            onErrorToast={onErrorToast}
          />

          <ImageUploadRow
            label="Login Left-Panel Hero Image"
            hint="Upload from device (PNG, JPG, WebP, SVG) or paste image URL below"
            value={values.loginHeroImageUrl}
            placeholder="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200"
            resetLabel="Remove Image"
            maxDim={960}
            onChange={(val) => onChange('loginHeroImageUrl', val)}
            onErrorToast={onErrorToast}
          />

          {availableProductImages.length > 0 && (
            <div className="product-quickpick-block">
              <span className="brand-form-label">
                Quick-Pick Hero Photo from MongoDB Products ({availableProductImages.length})
              </span>
              <div className="product-quickpick-strip">
                {availableProductImages.map((prod) => {
                  const isPicked =
                    String(values.loginHeroImageUrl || '').trim() ===
                    String(prod.imageUrl || '').trim();
                  return (
                    <button
                      key={prod._id}
                      type="button"
                      className={`product-quickpick-card ${isPicked ? 'is-selected' : ''}`}
                      onClick={() => onChange('loginHeroImageUrl', prod.imageUrl)}
                      title={`Use "${prod.title}" as Login Page Hero`}
                    >
                      <img
                        src={prod.imageUrl}
                        alt={prod.title}
                        className="product-quickpick-img"
                      />
                      <span className="product-quickpick-title">{prod.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
