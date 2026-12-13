import { useState, useEffect } from 'react';
import {
  Monitor,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import './LiveTerminalPreview.css';

const FILTER_PILLS = [
  { id: 'all', label: 'All' },
  { id: 'customer', label: 'Customer' },
  { id: 'seller', label: 'Seller' },
  { id: 'admin', label: 'Admin' },
  { id: 'login', label: 'Login' },
  { id: 'mobile', label: 'Mobile' },
];

const DEFAULT_HERO_FALLBACK =
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&auto=format&fit=crop&q=85';

export default function LiveTerminalPreview({
  values,
  featuredProduct,
  connectedTerminals = [],
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const brandName = String(values.mainBrandName || 'Trusify').trim() || 'Trusify';
  const brandLogo = String(values.brandLogoUrl || '').trim();
  const mobileBrandName =
    String(values.mobileTerminalName || brandName).trim() || brandName;
  const mobileLogo =
    String(values.mobileLogoUrl || '').trim() || brandLogo;
  const loginBrandName =
    String(values.loginPageBrandName || brandName).trim() || brandName;
  const loginLogo =
    String(values.loginLogoUrl || '').trim() || brandLogo;
  const loginTabTitle =
    String(values.loginBrowserTabTitle || '').trim() ||
    `${loginBrandName} — Sign In & Create Account`;
  const heroHeadline =
    String(values.loginHeroHeadline || '').trim() ||
    'Seasonal Flagship Collection Sale';
  const heroSubtext =
    String(values.loginHeroSubtext || '').trim() ||
    'Discounts of up to 50% on AI-verified products across Trusify.';
  const heroImageUrl =
    String(values.loginHeroImageUrl || '').trim() ||
    featuredProduct?.imageUrl ||
    DEFAULT_HERO_FALLBACK;

  useEffect(() => {
    setHeroImgFailed(false);
  }, [heroImageUrl]);

  const showCard = (key) => activeFilter === 'all' || activeFilter === key;

  const renderFavicon = (logoSrc, letter) => {
    if (logoSrc) {
      return <img src={logoSrc} alt={letter} className="preview-favicon-img" />;
    }
    return <span className="preview-favicon-letter">{letter}</span>;
  };

  const terminalTabSpecs = [
    {
      id: 'customer',
      label: 'Customer Storefront',
      url: 'localhost:3000',
      title: values.customerTerminalName || `${brandName} — Online AI Marketplace`,
      logo: brandLogo,
      status: values.maintenanceMode ? 'Maintenance Mode' : 'Storefront Live',
    },
    {
      id: 'seller',
      label: 'Seller Portal',
      url: 'localhost:3002',
      title: values.sellerTerminalName || `${brandName} Seller Portal — Vendor Workspace`,
      logo: brandLogo,
      status: 'Vendor Workspace Live',
    },
    {
      id: 'admin',
      label: 'Admin Command Center',
      url: 'localhost:3001',
      title: values.adminTerminalName || `${brandName} — Super Admin Command Center`,
      logo: brandLogo,
      status: 'Command Console Live',
    },
  ];

  return (
    <section className="live-terminal-preview" aria-label="Live Terminal and Browser Tab Previews">
      <div className="preview-panel-header">
        <div>
          <div className="preview-panel-title-row">
            <Monitor size={17} className="preview-panel-icon" />
            <h3>Live Browser Tabs &amp; Terminal Preview</h3>
          </div>
          <p>
            Real-time sync across {connectedTerminals.length || 5} terminals ({brandName})
          </p>
        </div>

        <div className="preview-filter-pills" role="tablist" aria-label="Filter terminal preview">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === pill.id}
              className={`preview-filter-pill ${
                activeFilter === pill.id ? 'is-active' : ''
              }`}
              onClick={() => setActiveFilter(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Connected Browser Tab Previews for Customer, Seller, Admin */}
      <div className="preview-tabs-stack">
        {terminalTabSpecs
          .filter((spec) => showCard(spec.id))
          .map((spec) => (
            <div key={spec.id} className="preview-chrome-card">
              <div className="preview-chrome-bar">
                <div className="preview-chrome-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="preview-chrome-tab">
                  <span className="preview-favicon-box">
                    {renderFavicon(spec.logo, brandName.charAt(0).toUpperCase())}
                  </span>
                  <span className="preview-tab-text">{spec.title}</span>
                </div>
                <span className="preview-chrome-url">{spec.url}</span>
              </div>

              <div className="preview-terminal-mini-body">
                <div className="preview-terminal-mini-brand">
                  <span className="preview-mini-logo">
                    {renderFavicon(spec.logo, brandName.charAt(0).toUpperCase())}
                  </span>
                  <div>
                    <strong>{brandName}</strong>
                    <small>{spec.label}</small>
                  </div>
                </div>
                <span
                  className={`preview-status-chip ${
                    spec.id === 'customer' && values.maintenanceMode
                      ? 'is-warning'
                      : 'is-live'
                  }`}
                >
                  {spec.id === 'customer' && values.maintenanceMode ? (
                    <AlertTriangle size={11} />
                  ) : (
                    <CheckCircle2 size={11} />
                  )}
                  <span>{spec.status}</span>
                </span>
              </div>
            </div>
          ))}
      </div>

      {/* Live Mobile App Terminal Preview */}
      {showCard('mobile') && (
        <div className="preview-chrome-card">
          <div className="preview-chrome-bar">
            <div className="preview-chrome-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="preview-chrome-tab">
              <span className="preview-favicon-box">
                <Smartphone size={11} />
              </span>
              <span className="preview-tab-text">{mobileBrandName} Mobile App</span>
            </div>
            <span className="preview-chrome-url">com.trusify.marketplace</span>
          </div>

          <div className="preview-terminal-mini-body">
            <div className="preview-terminal-mini-brand">
              <span className="preview-mobile-launcher-icon">
                {renderFavicon(mobileLogo, mobileBrandName.charAt(0).toUpperCase())}
              </span>
              <div>
                <strong>{mobileBrandName}</strong>
                <small>Android &amp; iOS Mobile App</small>
              </div>
            </div>
            <span
              className={`preview-status-chip ${
                values.maintenanceMode ? 'is-warning' : 'is-live'
              }`}
            >
              {values.maintenanceMode ? (
                <AlertTriangle size={11} />
              ) : (
                <CheckCircle2 size={11} />
              )}
              <span>{values.maintenanceMode ? 'Maintenance Mode' : 'Mobile App Live'}</span>
            </span>
          </div>
        </div>
      )}

      {/* Live Login Gateway Browser Tab + 50/50 Editorial Split Card Preview */}
      {showCard('login') && (
        <div className="preview-login-block">
          <div className="preview-chrome-card">
            <div className="preview-chrome-bar">
              <div className="preview-chrome-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-chrome-tab">
                <span className="preview-favicon-box">
                  {renderFavicon(loginLogo, loginBrandName.charAt(0).toUpperCase())}
                </span>
                <span className="preview-tab-text">{loginTabTitle}</span>
              </div>
              <span className="preview-chrome-url">localhost:3003</span>
            </div>

            {/* Live 50/50 Split Login Card Preview */}
            <div className="preview-split-login-card">
              {/* Left 50% Editorial Hero Preview */}
              <div className="preview-split-left">
                {!heroImgFailed && heroImageUrl ? (
                  <img
                    src={heroImageUrl}
                    alt={heroHeadline}
                    className="preview-split-hero-img"
                    onError={() => setHeroImgFailed(true)}
                  />
                ) : (
                  <div className="preview-split-hero-fallback" />
                )}
                <div className="preview-split-scrim" aria-hidden="true" />

                <div className="preview-split-bottom">
                  <h4>{heroHeadline}</h4>
                  <p>{heroSubtext}</p>
                </div>
              </div>

              {/* Right 50% Editorial Form Preview */}
              <div className="preview-split-right">
                <div className="preview-login-brand-row">
                  <span className="preview-login-logo-box">
                    {renderFavicon(loginLogo, loginBrandName.charAt(0).toUpperCase())}
                  </span>
                  <strong>{loginBrandName}</strong>
                </div>

                <div className="preview-login-switch">
                  <span className="is-active">Email</span>
                  <span>Phone number</span>
                </div>

                <div className="preview-login-inputs">
                  <div className="preview-fake-input">
                    {values.supportEmail || 'member@trusify.pk'}
                  </div>
                  <div className="preview-fake-input">••••••••••••</div>
                </div>

                <div
                  className={`preview-login-cta ${
                    String(values.loginCtaColor || '').toUpperCase() === '#FF5A1F'
                      ? 'is-orange'
                      : ''
                  }`}
                >
                  Sign In
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
