import { Sparkles, Check } from 'lucide-react';
import {
  SELLER_THEME_PRESETS,
  resolveEffectiveThemeMode,
  generateHarmoniousSellerTheme,
} from '../../../../utils/applySellerTheme';
import './SellerThemeSimulator.css';

export default function SellerThemeSimulator({
  draftTheme,
  storeProfile,
  onApplyPreset,
  onChangeTheme,
}) {
  const effectiveMode = resolveEffectiveThemeMode(draftTheme.themeMode);
  const isDark = effectiveMode === 'dark';

  const simCanvasBg = isDark && ['#FFFFFF', '#F8FAFC', '#FFFDF8', '#FEFCE8', '#F4FBF8', '#F5F7FF', '#F4FBFB'].includes(String(draftTheme.canvasBg).toUpperCase())
    ? '#0B1120'
    : draftTheme.canvasBg;
  const simCardBg = isDark && ['#FFFFFF', '#FFFDF8'].includes(String(draftTheme.cardSurface).toUpperCase())
    ? '#111827'
    : draftTheme.cardSurface;
  const simCardBorder = isDark ? '#283548' : draftTheme.cardBorder;
  const simNavbarBg = isDark && ['#FFFFFF', '#F8FAFC', '#FFFDF8'].includes(String(draftTheme.navbarBg).toUpperCase())
    ? '#0F172A'
    : draftTheme.navbarBg;
  const simSidebarDark = isDark || draftTheme.sidebarStyleMode === 'dark';
  const simSidebarBg = isDark && ['#FFFFFF', '#FFFDF8'].includes(String(draftTheme.sidebarBg).toUpperCase())
    ? '#0F172A'
    : simSidebarDark && ['#FFFFFF', '#FFFDF8'].includes(String(draftTheme.sidebarBg).toUpperCase())
      ? '#0F172A'
      : draftTheme.sidebarBg;

  const handleAiScheme = () => {
    const generated = generateHarmoniousSellerTheme(draftTheme);
    onChangeTheme(generated);
  };

  return (
    <section className="page-theme-card stagger-1" aria-label="Theme Simulator and Curated Presets">
      <div className="theme-section-head">
        <div className="theme-section-head-copy">
          <h2>Workspace Simulator &amp; Curated Presets</h2>
          <p>
            Preview changes live before saving. Visual settings belong solely to{' '}
            <strong>{storeProfile?.storeName || 'your store'}</strong>.
          </p>
        </div>

        <button
          type="button"
          className="ai-harmonize-btn"
          onClick={handleAiScheme}
        >
          <Sparkles size={15} />
          <span>Generate AI Harmonious Scheme</span>
        </button>
      </div>

      {/* Live Mini Seller Portal Preview */}
      <div
        className={`simulator-window ${isDark ? 'is-dark' : ''}`}
        style={{
          backgroundColor: simCanvasBg,
          borderColor: simCardBorder,
          borderRadius: draftTheme.cornerRadius,
        }}
      >
        <div
          className={`simulator-sidebar ${simSidebarDark ? 'is-dark' : ''}`}
          style={{
            backgroundColor: simSidebarBg,
            borderColor: simSidebarDark ? '#1E293B' : draftTheme.sidebarBorder,
          }}
        >
          <div className="sim-brand">
            <span
              className="sim-brand-dot"
              style={{
                backgroundColor: draftTheme.sidebarAccentColor,
                borderRadius: draftTheme.cornerRadius,
              }}
            >
              T
            </span>
            <span className="sim-brand-title">{storeProfile?.storeName || 'My Store'}</span>
          </div>

          <div
            className="sim-nav-pill is-active"
            style={{
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : draftTheme.sidebarActiveSoft,
              color: draftTheme.sidebarAccentColor,
              borderRadius: draftTheme.cornerRadius,
            }}
          >
            <span
              className="sim-nav-dot"
              style={{ backgroundColor: draftTheme.sidebarAccentColor }}
            />
            <span>Overview</span>
          </div>

          <div className="sim-nav-pill">
            <span className="sim-nav-dot is-muted" />
            <span>Products</span>
          </div>
          <div className="sim-nav-pill">
            <span className="sim-nav-dot is-muted" />
            <span>Orders</span>
          </div>
        </div>

        <div className="simulator-main">
          <div
            className="sim-navbar"
            style={{
              backgroundColor: simNavbarBg,
              borderColor: simCardBorder,
            }}
          >
            <span className="sim-navbar-title">Vendor Workspace</span>
            <div className="sim-navbar-right">
              <span
                className="sim-search-chip"
                style={{ borderColor: simCardBorder, borderRadius: draftTheme.cornerRadius }}
              >
                Search...
              </span>
              <span
                className="sim-avatar-circle"
                style={{ backgroundColor: draftTheme.sidebarAccentColor }}
              >
                {storeProfile?.ownerInitials || 'NS'}
              </span>
            </div>
          </div>

          <div className="sim-canvas">
            <div className="sim-kpi-row">
              <div
                className="sim-kpi-box"
                style={{
                  backgroundColor: simCardBg,
                  borderColor: simCardBorder,
                  borderRadius: draftTheme.cornerRadius,
                }}
              >
                <span className="sim-kpi-label">Gross Sales</span>
                <strong className="sim-kpi-val">PKR 124,500</strong>
                <div className="sim-mini-bars">
                  <span style={{ height: '40%', backgroundColor: draftTheme.graphPrimary }} />
                  <span style={{ height: '65%', backgroundColor: draftTheme.graphPrimary }} />
                  <span style={{ height: '55%', backgroundColor: draftTheme.graphPrimary }} />
                  <span style={{ height: '85%', backgroundColor: draftTheme.graphPrimary }} />
                </div>
              </div>

              <div
                className="sim-kpi-box"
                style={{
                  backgroundColor: simCardBg,
                  borderColor: simCardBorder,
                  borderRadius: draftTheme.cornerRadius,
                }}
              >
                <span className="sim-kpi-label">Net Balance</span>
                <strong className="sim-kpi-val">PKR 112,050</strong>
                <div className="sim-mini-bars">
                  <span style={{ height: '35%', backgroundColor: draftTheme.graphSecondary }} />
                  <span style={{ height: '60%', backgroundColor: draftTheme.graphSecondary }} />
                  <span style={{ height: '75%', backgroundColor: draftTheme.graphSecondary }} />
                  <span style={{ height: '95%', backgroundColor: draftTheme.graphSecondary }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Curated Presets */}
      <div className="presets-grid">
        {SELLER_THEME_PRESETS.map((preset) => {
          const isSelected = draftTheme.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-option-card ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onApplyPreset(preset)}
            >
              <div className="preset-option-top">
                <div className="preset-swatch-row" aria-hidden="true">
                  <span style={{ backgroundColor: preset.theme.sidebarBg }} />
                  <span style={{ backgroundColor: preset.theme.sidebarAccentColor }} />
                  <span style={{ backgroundColor: preset.theme.graphSecondary }} />
                </div>
                <span className="preset-badge">{preset.badge}</span>
                {isSelected && (
                  <span className="preset-check" aria-label="Active preset">
                    <Check size={12} />
                  </span>
                )}
              </div>
              <strong className="preset-name">{preset.name}</strong>
              <span className="preset-desc">{preset.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
