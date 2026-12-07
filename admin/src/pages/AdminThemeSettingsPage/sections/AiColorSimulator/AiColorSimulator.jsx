import { Sparkles, Check, Wand2, Activity } from 'lucide-react';
import {
  CURATED_AI_SCHEMES,
  generateAiHarmoniousScheme,
  resolveEffectiveDark,
} from '../../../../utils/applyAdminTheme';
import './AiColorSimulator.css';

export default function AiColorSimulator({ theme, onChangeTheme }) {
  const isDarkPreview = resolveEffectiveDark(theme.themeMode);
  const previewRadius = theme.cornerRadius || '12px';

  const getSidebarPreviewBg = () => {
    if (theme.sidebarStyleMode === 'dark-obsidian') return '#0F172A';
    if (theme.sidebarStyleMode === 'accent-gradient') {
      return `linear-gradient(165deg, ${theme.sidebarAccentColor} 0%, #0F172A 100%)`;
    }
    return isDarkPreview ? '#111827' : '#FFFFFF';
  };

  const sidebarDarkText =
    theme.sidebarStyleMode === 'light' && !isDarkPreview;

  const handleApplyScheme = (scheme) => {
    onChangeTheme({
      ...theme,
      ...scheme.config,
      activeSchemeId: scheme.id,
    });
  };

  const handleGenerateAi = () => {
    const generated = generateAiHarmoniousScheme(theme);
    onChangeTheme(generated);
  };

  return (
    <section className="ai-simulator-grid" aria-label="AI Color Scheme & Live Preview">
      {/* Left: Live Mini Dashboard Simulator */}
      <div className="studio-card ai-preview-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <Activity size={17} className="studio-card__icon" />
              <h3>AI Color Scheme &amp; Live Preview Card</h3>
            </div>
            <p>
              Real-time simulator reflecting your sidebar, navbar, cards, radius &amp; dual graph strokes
            </p>
          </div>
          <span className="ai-preview-badge">LIVE ADMIN SCOPE</span>
        </div>

        <div
          className="ai-preview-stage"
          style={{
            backgroundColor: theme.canvasBg,
            borderRadius: previewRadius,
          }}
        >
          <div className="ai-sim-shell">
            {/* Simulated Sidebar */}
            <div
              className="ai-sim-sidebar"
              style={{
                background: getSidebarPreviewBg(),
                borderRight: `1px solid ${
                  sidebarDarkText ? '#E2E8F0' : 'rgba(255,255,255,0.12)'
                }`,
              }}
            >
              <div className="ai-sim-brand">
                <span
                  className="ai-sim-logo"
                  style={{ backgroundColor: theme.sidebarAccentColor }}
                >
                  T
                </span>
                <span
                  className="ai-sim-brand-name"
                  style={{ color: sidebarDarkText ? '#0F172A' : '#FFFFFF' }}
                >
                  Trusify
                </span>
              </div>

              <div className="ai-sim-nav-list">
                <div
                  className="ai-sim-nav-pill is-active"
                  style={{
                    backgroundColor:
                      theme.sidebarStyleMode === 'light' && !isDarkPreview
                        ? `${theme.sidebarAccentColor}1A`
                        : `${theme.sidebarAccentColor}33`,
                    color:
                      theme.sidebarStyleMode === 'light' && !isDarkPreview
                        ? theme.sidebarAccentColor
                        : '#FFFFFF',
                    borderRadius: previewRadius,
                  }}
                >
                  <span
                    className="ai-sim-dot"
                    style={{ backgroundColor: theme.sidebarAccentColor }}
                  />
                  <span>Overview</span>
                </div>
                <div
                  className="ai-sim-nav-pill"
                  style={{ color: sidebarDarkText ? '#64748B' : '#94A3B8' }}
                >
                  <span className="ai-sim-dot is-muted" />
                  <span>Vendors</span>
                </div>
                <div
                  className="ai-sim-nav-pill"
                  style={{ color: sidebarDarkText ? '#64748B' : '#94A3B8' }}
                >
                  <span className="ai-sim-dot is-muted" />
                  <span>Theme &amp; AI</span>
                </div>
              </div>
            </div>

            {/* Simulated Main Frame */}
            <div className="ai-sim-main">
              <div
                className="ai-sim-navbar"
                style={{
                  backgroundColor: theme.navbarBg,
                  borderBottom: `1px solid ${theme.navbarBorder}`,
                }}
              >
                <span
                  className="ai-sim-nav-bar-title"
                  style={{ color: isDarkPreview ? '#F8FAFC' : '#0F172A' }}
                >
                  Welcome! admin
                </span>
                <div className="ai-sim-nav-pills">
                  <span
                    className="ai-sim-avatar"
                    style={{ backgroundColor: theme.sidebarAccentColor }}
                  >
                    AD
                  </span>
                </div>
              </div>

              <div className="ai-sim-body">
                <div className="ai-sim-kpi-row">
                  <div
                    className="ai-sim-kpi"
                    style={{
                      backgroundColor: theme.cardSurface,
                      borderColor: theme.cardBorder,
                      borderRadius: previewRadius,
                    }}
                  >
                    <small style={{ color: isDarkPreview ? '#94A3B8' : '#64748B' }}>
                      GMV Velocity
                    </small>
                    <strong style={{ color: isDarkPreview ? '#F8FAFC' : '#0F172A' }}>
                      PKR 4.82M
                    </strong>
                    <span
                      className="ai-sim-kpi-bar"
                      style={{ backgroundColor: theme.graphPrimary }}
                    />
                  </div>

                  <div
                    className="ai-sim-kpi"
                    style={{
                      backgroundColor: theme.cardSurface,
                      borderColor: theme.cardBorder,
                      borderRadius: previewRadius,
                    }}
                  >
                    <small style={{ color: isDarkPreview ? '#94A3B8' : '#64748B' }}>
                      Sentiment Health
                    </small>
                    <strong style={{ color: isDarkPreview ? '#F8FAFC' : '#0F172A' }}>
                      94.6%
                    </strong>
                    <span
                      className="ai-sim-kpi-bar"
                      style={{ backgroundColor: theme.graphSecondary }}
                    />
                  </div>
                </div>

                {/* Simulated SVG Wave Graph */}
                <div
                  className="ai-sim-chart-card"
                  style={{
                    backgroundColor: theme.cardSurface,
                    borderColor: theme.cardBorder,
                    borderRadius: previewRadius,
                  }}
                >
                  <div className="ai-sim-chart-legend">
                    <span>
                      <i style={{ backgroundColor: theme.graphPrimary }} /> Primary
                    </span>
                    <span>
                      <i style={{ backgroundColor: theme.graphSecondary }} /> Secondary
                    </span>
                  </div>
                  <svg viewBox="0 0 260 76" className="ai-sim-svg" aria-hidden="true">
                    <path
                      d="M 8 56 C 42 46, 62 20, 96 34 C 130 48, 154 14, 194 24 C 222 31, 240 12, 252 10 L 252 72 L 8 72 Z"
                      fill={theme.graphPrimary}
                      fillOpacity="0.14"
                    />
                    <path
                      d="M 8 56 C 42 46, 62 20, 96 34 C 130 48, 154 14, 194 24 C 222 31, 240 12, 252 10"
                      fill="none"
                      stroke={theme.graphPrimary}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 8 64 C 44 60, 74 44, 108 48 C 142 52, 174 30, 208 38 C 228 42, 242 28, 252 24"
                      fill="none"
                      stroke={theme.graphSecondary}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray="4 3"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="ai-preview-tokens">
          <span className="ai-token-chip">
            <i style={{ backgroundColor: theme.sidebarAccentColor }} />
            Accent {theme.sidebarAccentColor}
          </span>
          <span className="ai-token-chip">
            <i style={{ backgroundColor: theme.graphPrimary }} />
            Chart 1 {theme.graphPrimary}
          </span>
          <span className="ai-token-chip">
            <i style={{ backgroundColor: theme.graphSecondary }} />
            Chart 2 {theme.graphSecondary}
          </span>
          <span className="ai-token-chip">Radius {previewRadius}</span>
        </div>
      </div>

      {/* Right: Curated AI Color Schemes */}
      <div className="studio-card ai-schemes-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <Sparkles size={17} className="studio-card__icon" />
              <h3>Curated AI Color Schemes</h3>
            </div>
            <p>One-click harmonized palettes scoped exclusively to Admin Console</p>
          </div>

          <button
            type="button"
            className="ai-generate-btn"
            onClick={handleGenerateAi}
          >
            <Wand2 size={14} />
            <span>Generate AI Harmonious Scheme</span>
          </button>
        </div>

        <div className="ai-schemes-grid">
          {CURATED_AI_SCHEMES.map((scheme) => {
            const isSelected = theme.activeSchemeId === scheme.id;
            const dots = [
              scheme.config.sidebarStyleMode === 'dark-obsidian'
                ? '#0F172A'
                : scheme.config.canvasBg,
              scheme.config.sidebarAccentColor,
              scheme.config.graphPrimary,
              scheme.config.graphSecondary,
            ];

            return (
              <button
                key={scheme.id}
                type="button"
                className={`ai-scheme-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => handleApplyScheme(scheme)}
              >
                <div className="ai-scheme-item__top">
                  <div className="ai-scheme-dots" aria-hidden="true">
                    {dots.map((color, idx) => (
                      <span key={idx} style={{ backgroundColor: color }} />
                    ))}
                  </div>
                  <span className="ai-scheme-badge">{scheme.badge}</span>
                </div>

                <div className="ai-scheme-item__body">
                  <strong>{scheme.name}</strong>
                  <p>{scheme.description}</p>
                </div>

                {isSelected && (
                  <span className="ai-scheme-check" aria-hidden="true">
                    <Check size={13} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
