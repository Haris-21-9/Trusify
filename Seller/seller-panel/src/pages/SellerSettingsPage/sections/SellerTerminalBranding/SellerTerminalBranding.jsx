import { useRef, useState } from 'react';
import {
  Globe,
  ImagePlus,
  Link2,
  PanelLeft,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import './SellerTerminalBranding.css';

const compressBrandLogoFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read logo file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml' && result.length < 120000) {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        const scale = Math.min(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

export default function SellerTerminalBranding({
  formState,
  onChange,
  onResetBranding,
}) {
  const fileInputRef = useRef(null);
  const [logoError, setLogoError] = useState(false);

  const sidebarBrandName =
    String(formState.sellerSidebarBrandName || '').trim() || 'Trusify';
  const browserTabTitle =
    String(formState.sellerBrowserTabTitle || '').trim() ||
    `${sidebarBrandName} Seller Portal — Vendor CRM & Operations`;
  const logoUrl = String(formState.sellerBrandLogoUrl || '').trim();
  const brandMonogram = sidebarBrandName.charAt(0).toUpperCase() || 'T';
  const hasValidLogo = Boolean(logoUrl) && !logoError;

  const handleOpenPicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLogoError(false);
    try {
      const dataUrl = await compressBrandLogoFile(file);
      onChange('sellerBrandLogoUrl', dataUrl);
    } catch {
      // Ignore unreadable file errors
    } finally {
      event.target.value = '';
    }
  };

  const handleLogoUrlChange = (value) => {
    setLogoError(false);
    onChange('sellerBrandLogoUrl', value);
  };

  return (
    <section
      className="settings-card terminal-branding-card stagger-1"
      aria-label="Seller Terminal Branding and Live Browser Preview"
    >
      <div className="branding-card-header">
        <div className="settings-card-header-left">
          <div className="settings-card-icon">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="settings-card-title">
              Seller Terminal Branding &amp; Browser Tab Identity
            </h2>
            <p className="settings-card-subtitle">
              Customize your private Seller Sidebar name, logo emblem, browser tab title &amp; favicon
            </p>
          </div>
        </div>

        <span className="branding-active-pill">
          <span className="branding-active-dot" aria-hidden="true" />
          <span>Active</span>
        </span>
      </div>

      <div className="terminal-branding-split">
        {/* Left Column: Inputs */}
        <div className="branding-inputs-pane">
          <div className="settings-field">
            <label htmlFor="seller-sidebar-brand-name">Sidebar Brand Name</label>
            <input
              id="seller-sidebar-brand-name"
              type="text"
              placeholder="Trusify"
              value={formState.sellerSidebarBrandName}
              onChange={(e) => onChange('sellerSidebarBrandName', e.target.value)}
            />
          </div>

          <div className="settings-field">
            <label htmlFor="seller-browser-tab-title">Browser Tab Title</label>
            <input
              id="seller-browser-tab-title"
              type="text"
              placeholder="Trusify Seller Portal — Vendor CRM & Operations"
              value={formState.sellerBrowserTabTitle}
              onChange={(e) => onChange('sellerBrowserTabTitle', e.target.value)}
            />
          </div>

          <div className="branding-uploader-group">
            <span className="branding-field-label">
              Brand Logo &amp; Browser Favicon (PNG, JPG, SVG, WebP)
            </span>

            <div className="branding-uploader-row">
              <button
                type="button"
                className="branding-logo-tile"
                onClick={handleOpenPicker}
                title="Click to upload logo from device"
                aria-label="Upload brand logo from device"
              >
                {hasValidLogo ? (
                  <img
                    src={logoUrl}
                    alt={sidebarBrandName}
                    className="branding-logo-img"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <span className="branding-logo-monogram">{brandMonogram}</span>
                )}
                <span className="branding-logo-hover">
                  <ImagePlus size={14} />
                </span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
                className="branding-hidden-input"
                onChange={handleFileChange}
              />

              <div className="branding-upload-actions">
                <div className="branding-btn-strip">
                  <button
                    type="button"
                    className="branding-upload-btn"
                    onClick={handleOpenPicker}
                  >
                    <ImagePlus size={14} />
                    <span>Upload from Device</span>
                  </button>

                  <button
                    type="button"
                    className="branding-reset-inline-btn"
                    onClick={() => {
                      setLogoError(false);
                      onResetBranding?.();
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>Default Trusify</span>
                  </button>
                </div>

                <span className="branding-upload-hint">
                  Applies immediately to live preview and updates your browser favicon on save.
                </span>
              </div>
            </div>
          </div>

          <div className="settings-field">
            <label htmlFor="seller-brand-logo-url">Brand Logo Image URL</label>
            <div className="branding-url-wrap">
              <Link2 size={15} className="branding-url-icon" />
              <input
                id="seller-brand-logo-url"
                type="url"
                placeholder="https://example.com/your-brand-logo.png"
                value={formState.sellerBrandLogoUrl}
                onChange={(e) => handleLogoUrlChange(e.target.value)}
              />
              {formState.sellerBrandLogoUrl && (
                <button
                  type="button"
                  className="branding-clear-url-btn"
                  onClick={() => handleLogoUrlChange('')}
                  title="Clear logo URL"
                  aria-label="Clear brand logo URL"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            {logoError && (
              <span className="branding-url-error">
                Could not load that image URL. Try another direct image link or upload from device.
              </span>
            )}
          </div>
        </div>

        {/* Right Column: Live Browser Tab & Sidebar Header Preview */}
        <div className="branding-preview-pane">
          <div className="preview-pane-header">
            <span className="preview-pane-title">Live Terminal Preview</span>
            <span className="preview-pane-scope">Per-Seller Isolated</span>
          </div>

          {/* Live Browser Chrome Tab Mockup */}
          <div className="browser-mockup-box">
            <div className="browser-mockup-label">
              <Globe size={13} />
              <span>Browser Tab &amp; Favicon</span>
            </div>

            <div className="browser-chrome-frame">
              <div className="browser-chrome-top">
                <div className="browser-traffic-dots" aria-hidden="true">
                  <span className="dot-close" />
                  <span className="dot-min" />
                  <span className="dot-max" />
                </div>

                <div className="browser-active-tab">
                  {hasValidLogo ? (
                    <img
                      src={logoUrl}
                      alt=""
                      className="browser-tab-favicon-img"
                      onError={() => setLogoError(true)}
                    />
                  ) : (
                    <span className="browser-tab-favicon-emblem">{brandMonogram}</span>
                  )}
                  <span className="browser-tab-title-text">{browserTabTitle}</span>
                  <span className="browser-tab-x" aria-hidden="true">×</span>
                </div>
              </div>

              <div className="browser-address-bar">
                <span className="browser-lock-dot" aria-hidden="true" />
                <span>localhost:3002 — Seller Portal</span>
              </div>
            </div>
          </div>

          {/* Live Sidebar Header Preview */}
          <div className="sidebar-mockup-box">
            <div className="browser-mockup-label">
              <PanelLeft size={13} />
              <span>Sidebar Top Header</span>
            </div>

            <div className="sidebar-mockup-surface">
              <div className="sidebar-mockup-brand">
                <div className="sidebar-mockup-logo">
                  {hasValidLogo ? (
                    <img
                      src={logoUrl}
                      alt={sidebarBrandName}
                      className="sidebar-mockup-logo-img"
                      onError={() => setLogoError(true)}
                    />
                  ) : (
                    <span>{brandMonogram}</span>
                  )}
                </div>
                <span className="sidebar-mockup-wordmark">{sidebarBrandName}</span>
              </div>

              <span className="sidebar-mockup-chevron" aria-hidden="true">
                ‹
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
