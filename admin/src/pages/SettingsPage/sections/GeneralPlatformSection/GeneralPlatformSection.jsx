import { useRef, useState, useEffect } from 'react';
import {
  Globe,
  Mail,
  Coins,
  Wrench,
  ImagePlus,
  Link2,
  Trash2,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Layout,
} from 'lucide-react';
import { getDefaultTabTitle } from '../../../../utils/applyBrandIdentity';
import './GeneralPlatformSection.css';

const CURRENCIES = ['PKR', 'USD', 'AED'];

const readImageFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (
        file.type === 'image/svg+xml' ||
        rawDataUrl.length <= 180000
      ) {
        resolve(rawDataUrl);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        const maxDim = 256;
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

export default function GeneralPlatformSection({ values, onChange }) {
  const fileInputRef = useRef(null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const activeLogo = String(values.brandLogoUrl || '').trim();
  const brandName = String(values.platformName || 'Trusify').trim() || 'Trusify';
  const liveTabTitle =
    String(values.browserTabTitle || '').trim() || getDefaultTabTitle(brandName);

  useEffect(() => {
    setImageLoadError(false);
  }, [activeLogo]);

  const handleOpenFilePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, SVG, or WebP image file.');
      return;
    }

    setUploadError('');
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onChange('brandLogoUrl', dataUrl);
    } catch (err) {
      setUploadError(err.message || 'Could not load image from device.');
    }
  };

  const handleClearLogo = (event) => {
    event.stopPropagation();
    setUploadError('');
    setImageLoadError(false);
    onChange('brandLogoUrl', '');
  };

  const renderLogoVisual = (className) => {
    if (activeLogo && !imageLoadError) {
      return (
        <img
          src={activeLogo}
          alt={`${brandName} logo`}
          className={className}
          onError={() => setImageLoadError(true)}
        />
      );
    }
    return <span className="brand-fallback-letter">{brandName.charAt(0).toUpperCase()}</span>;
  };

  return (
    <>
      <section className="settings-section-card">
        <div className="settings-section-card__head">
          <div className="settings-section-card__title-row">
            <Globe size={17} className="settings-section-card__icon" />
            <h3>General &amp; Localization</h3>
          </div>
          <p>
            Marketplace identity, buyer support contact, default currency &amp; storefront availability
          </p>
        </div>

        <div className="general-settings-grid">
          <label className="settings-field">
            <span className="settings-field__label">Platform Name</span>
            <input
              type="text"
              className="settings-field__input"
              value={values.platformName}
              onChange={(e) => onChange('platformName', e.target.value)}
              placeholder="Trusify"
              required
            />
          </label>

          <label className="settings-field">
            <span className="settings-field__label">
              <Mail size={13} /> Support Email
            </span>
            <input
              type="email"
              className="settings-field__input"
              value={values.supportEmail}
              onChange={(e) => onChange('supportEmail', e.target.value)}
              placeholder="support@trusify.pk"
              required
            />
          </label>

          <label className="settings-field">
            <span className="settings-field__label">
              <Coins size={13} /> Settlement Currency
            </span>
            <select
              className="settings-field__select"
              value={values.currency}
              onChange={(e) => onChange('currency', e.target.value)}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>

          <div className="settings-toggle-box">
            <div className="settings-toggle-box__copy">
              <span className="settings-toggle-box__title">
                <Wrench size={14} /> Maintenance Mode
              </span>
              <small>
                Temporarily pause customer checkout while keeping Super Admin access online
              </small>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(values.maintenanceMode)}
              className={`settings-switch ${
                values.maintenanceMode ? 'is-on is-warning' : ''
              }`}
              onClick={() => onChange('maintenanceMode', !values.maintenanceMode)}
            >
              <span className="settings-switch__thumb" />
            </button>
          </div>
        </div>
      </section>

      <section
        className="settings-section-card brand-identity-card"
        aria-label="Brand Logo, Browser Favicon and Live Tab Preview"
      >
        <div className="settings-section-card__head">
          <div className="settings-section-card__title-row">
            <ImagePlus size={17} className="settings-section-card__icon" />
            <h3>Brand Logo, Browser Favicon &amp; Live Tab / Page Preview</h3>
          </div>
          <p>
            Click to choose an image from your device or paste an image URL — updates the browser tab icon, Sidebar brand mark, and live page preview immediately
          </p>
        </div>

        <div className="brand-identity-layout">
          {/* Left: Upload from Device + Paste Image URL + Tab Title */}
          <div className="brand-identity-controls">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="brand-file-input-hidden"
              onChange={handleFileChange}
              aria-label="Upload brand image from device"
            />

            <div
              role="button"
              tabIndex={0}
              className={`brand-upload-zone ${activeLogo && !imageLoadError ? 'has-image' : ''}`}
              onClick={handleOpenFilePicker}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenFilePicker();
                }
              }}
            >
              <div className="brand-upload-zone__preview">
                {activeLogo && !imageLoadError ? (
                  <img
                    src={activeLogo}
                    alt={`${brandName} uploaded brand logo`}
                    className="brand-upload-zone__img"
                    onError={() => setImageLoadError(true)}
                  />
                ) : (
                  <div className="brand-upload-zone__placeholder">
                    <ImagePlus size={24} />
                  </div>
                )}
              </div>

              <div className="brand-upload-zone__copy">
                <strong>
                  {activeLogo && !imageLoadError
                    ? 'Click to replace brand image from device'
                    : 'Click to upload brand image from device'}
                </strong>
                <span>
                  Supports PNG, JPG, SVG, or WebP. Applies to Browser Favicon &amp; Sidebar Brand.
                </span>
              </div>

              {activeLogo && (
                <button
                  type="button"
                  className="brand-clear-btn"
                  onClick={handleClearLogo}
                  title="Reset to default Trusify logo"
                >
                  <Trash2 size={14} />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {uploadError && (
              <p className="brand-upload-feedback is-error">{uploadError}</p>
            )}
            {imageLoadError && activeLogo && (
              <p className="brand-upload-feedback is-error">
                Unable to load image from this link. Check the URL or upload from device.
              </p>
            )}

            <label className="settings-field">
              <span className="settings-field__label">
                <Link2 size={13} /> Paste Image URL
              </span>
              <input
                type="url"
                className="settings-field__input"
                value={values.brandLogoUrl || ''}
                onChange={(e) => onChange('brandLogoUrl', e.target.value)}
                placeholder="https://example.com/brand-logo.png"
              />
            </label>

            <label className="settings-field">
              <span className="settings-field__label">
                <Monitor size={13} /> Live Browser Tab Title
              </span>
              <input
                type="text"
                className="settings-field__input"
                value={values.browserTabTitle || ''}
                onChange={(e) => onChange('browserTabTitle', e.target.value)}
                placeholder={getDefaultTabTitle(brandName)}
              />
            </label>
          </div>

          {/* Right: Live Tab & Live Page Preview Section */}
          <div className="brand-live-preview-panel">
            {/* Live Browser Tab Preview */}
            <div className="live-preview-group">
              <div className="live-preview-group__label">
                <span>Live Browser Tab</span>
                <span className="live-preview-pill">SYNCED LIVE</span>
              </div>

              <div className="live-browser-chrome">
                <div className="live-browser-tabs-bar">
                  <div className="live-browser-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="live-browser-tab">
                    <span className="live-browser-tab__favicon">
                      {renderLogoVisual('live-browser-tab__img')}
                    </span>
                    <span className="live-browser-tab__title">{liveTabTitle}</span>
                  </div>
                </div>
                <div className="live-browser-address">
                  <span>localhost:3001/settings-website</span>
                </div>
              </div>
            </div>

            {/* Live Sidebar Brand & Live Page Preview */}
            <div className="live-preview-group">
              <div className="live-preview-group__label">
                <span>Live Sidebar Brand &amp; Live Page Section</span>
                <Layout size={13} />
              </div>

              <div className="live-page-shell">
                <div className="live-mini-sidebar">
                  <div className="live-mini-sidebar__brand">
                    <span className="live-mini-sidebar__logo">
                      {renderLogoVisual('live-mini-sidebar__img')}
                    </span>
                    <strong>{brandName}</strong>
                  </div>
                  <div className="live-mini-sidebar__nav">
                    <span className="is-active">Overview</span>
                    <span>Website &amp; Brand</span>
                  </div>
                </div>

                <div className="live-mini-page">
                  <div className="live-mini-page__header">
                    <div className="live-mini-page__brand-badge">
                      <span className="live-mini-page__logo">
                        {renderLogoVisual('live-mini-page__img')}
                      </span>
                      <div>
                        <strong>{brandName} Marketplace</strong>
                        <small>{values.supportEmail || 'support@trusify.pk'}</small>
                      </div>
                    </div>

                    <span
                      className={`live-mini-page__status ${
                        values.maintenanceMode ? 'is-maintenance' : 'is-live'
                      }`}
                    >
                      {values.maintenanceMode ? (
                        <AlertTriangle size={11} />
                      ) : (
                        <CheckCircle2 size={11} />
                      )}
                      {values.maintenanceMode ? 'Maintenance' : 'Storefront Live'}
                    </span>
                  </div>

                  <div className="live-mini-page__meta">
                    <span>Currency: {values.currency || 'PKR'}</span>
                    <span>Favicon &amp; Sidebar Brand Active</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
