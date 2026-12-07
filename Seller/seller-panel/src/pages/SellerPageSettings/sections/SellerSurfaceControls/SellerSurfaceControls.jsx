import { Paintbrush, LayoutPanelLeft, BarChart3, Check } from 'lucide-react';
import './SellerSurfaceControls.css';

const ACCENT_SWATCHES = [
  { label: 'Trusify Orange', color: '#FF5A1F', soft: '#FFF7ED' },
  { label: 'Emerald Merchant', color: '#10B981', soft: '#ECFDF5' },
  { label: 'Royal Indigo', color: '#6366F1', soft: '#EEF2FF' },
  { label: 'Ocean Teal', color: '#0D9488', soft: '#F0FDFA' },
  { label: 'Commerce Blue', color: '#2563EB', soft: '#EFF6FF' },
  { label: 'Sunset Gold', color: '#D97706', soft: '#FFFBEB' },
  { label: 'Crimson Rose', color: '#E11D48', soft: '#FFF1F2' },
];

const TOPBAR_PRESETS = [
  { id: 'white', label: 'Pure White', bg: '#FFFFFF', border: '#E2E8F0' },
  { id: 'frost', label: 'Soft Frost', bg: '#F8FAFC', border: '#E2E8F0' },
  { id: 'warm', label: 'Warm Cream', bg: '#FFFDF8', border: '#FDE68A' },
  { id: 'slate', label: 'Deep Slate', bg: '#0F172A', border: '#1E293B' },
];

const SURFACE_PRESETS = [
  { id: 'classic', label: 'Crisp White', card: '#FFFFFF', border: '#E2E8F0', canvas: '#F8FAFC' },
  { id: 'mint', label: 'Mint Frost', card: '#FFFFFF', border: '#D1FAE5', canvas: '#F4FBF8' },
  { id: 'ivory', label: 'Warm Ivory', card: '#FFFFFF', border: '#FDE68A', canvas: '#FEFCE8' },
  { id: 'obsidian', label: 'Dark Obsidian', card: '#111827', border: '#283548', canvas: '#0B1120' },
];

const GRAPH_PALETTES = [
  { id: 'trusify', label: 'Orange + Emerald', primary: '#FF5A1F', secondary: '#10B981' },
  { id: 'emerald-sky', label: 'Emerald + Sky', primary: '#059669', secondary: '#0EA5E9' },
  { id: 'cyan-mint', label: 'Cyan + Mint', primary: '#38BDF8', secondary: '#34D399' },
  { id: 'indigo-emerald', label: 'Indigo + Emerald', primary: '#6366F1', secondary: '#10B981' },
  { id: 'gold-forest', label: 'Gold + Forest', primary: '#D97706', secondary: '#059669' },
];

export default function SellerSurfaceControls({ draftTheme, onPatchTheme }) {
  const handleSidebarModeChange = (mode) => {
    onPatchTheme({
      presetId: 'custom',
      sidebarStyleMode: mode,
      sidebarBg: mode === 'dark' ? '#0F172A' : '#FFFFFF',
      sidebarBorder: mode === 'dark' ? '#1E293B' : '#E2E8F0',
    });
  };

  return (
    <section className="page-theme-card stagger-2" aria-label="Surface and Palette Controls">
      <div className="theme-section-head-copy">
        <h2>Sidebar, Topbar, Card Surface &amp; Chart Colors</h2>
        <p>Fine-tune individual Seller Portal surfaces, accents, and analytics palettes.</p>
      </div>

      <div className="surface-controls-grid">
        {/* Sidebar Style Mode */}
        <div className="surface-control-block">
          <div className="surface-control-label">
            <LayoutPanelLeft size={15} />
            <span>Sidebar Style Mode</span>
          </div>
          <div className="segmented-pair">
            <button
              type="button"
              className={`seg-btn ${draftTheme.sidebarStyleMode === 'light' ? 'is-active' : ''}`}
              onClick={() => handleSidebarModeChange('light')}
            >
              Light Sidebar
            </button>
            <button
              type="button"
              className={`seg-btn ${draftTheme.sidebarStyleMode === 'dark' ? 'is-active' : ''}`}
              onClick={() => handleSidebarModeChange('dark')}
            >
              Dark Sidebar
            </button>
          </div>
        </div>

        {/* Accent Swatches & Custom HEX */}
        <div className="surface-control-block">
          <div className="surface-control-label">
            <Paintbrush size={15} />
            <span>Sidebar &amp; Brand Accent</span>
          </div>
          <div className="swatch-picker-row">
            {ACCENT_SWATCHES.map((swatch) => {
              const active =
                String(draftTheme.sidebarAccentColor).toUpperCase() ===
                swatch.color.toUpperCase();
              return (
                <button
                  key={swatch.color}
                  type="button"
                  className={`color-swatch-dot ${active ? 'is-active' : ''}`}
                  style={{ backgroundColor: swatch.color }}
                  title={swatch.label}
                  aria-label={swatch.label}
                  onClick={() =>
                    onPatchTheme({
                      presetId: 'custom',
                      sidebarAccentColor: swatch.color,
                      sidebarActiveSoft: swatch.soft,
                      graphPrimary: swatch.color,
                    })
                  }
                >
                  {active && <Check size={12} />}
                </button>
              );
            })}

            <label className="hex-picker-wrap" title="Pick Custom HEX Color">
              <input
                type="color"
                value={
                  /^#[0-9A-Fa-f]{6}$/.test(draftTheme.sidebarAccentColor)
                    ? draftTheme.sidebarAccentColor
                    : '#FF5A1F'
                }
                onChange={(e) =>
                  onPatchTheme({
                    presetId: 'custom',
                    sidebarAccentColor: e.target.value.toUpperCase(),
                    sidebarActiveSoft: '',
                    graphPrimary: e.target.value.toUpperCase(),
                  })
                }
              />
              <span className="hex-code-text">{draftTheme.sidebarAccentColor}</span>
            </label>
          </div>
        </div>

        {/* Topbar Color Presets */}
        <div className="surface-control-block">
          <span className="surface-control-label">Topbar Color Presets</span>
          <div className="chip-preset-row">
            {TOPBAR_PRESETS.map((item) => {
              const active =
                String(draftTheme.navbarBg).toUpperCase() === item.bg.toUpperCase();
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`surface-chip-btn ${active ? 'is-active' : ''}`}
                  onClick={() =>
                    onPatchTheme({
                      presetId: 'custom',
                      navbarBg: item.bg,
                      navbarBorder: item.border,
                    })
                  }
                >
                  <span
                    className="chip-dot"
                    style={{ backgroundColor: item.bg, borderColor: item.border }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card & Canvas Surface Presets */}
        <div className="surface-control-block">
          <span className="surface-control-label">Card &amp; Canvas Surface Presets</span>
          <div className="chip-preset-row">
            {SURFACE_PRESETS.map((item) => {
              const active =
                String(draftTheme.cardSurface).toUpperCase() === item.card.toUpperCase() &&
                String(draftTheme.canvasBg).toUpperCase() === item.canvas.toUpperCase();
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`surface-chip-btn ${active ? 'is-active' : ''}`}
                  onClick={() =>
                    onPatchTheme({
                      presetId: 'custom',
                      cardSurface: item.card,
                      cardBorder: item.border,
                      canvasBg: item.canvas,
                      themeMode: item.id === 'obsidian' ? 'dark' : draftTheme.themeMode,
                    })
                  }
                >
                  <span
                    className="chip-dot"
                    style={{ backgroundColor: item.canvas, borderColor: item.border }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Graph Palette Presets */}
      <div className="surface-control-block">
        <div className="surface-control-label">
          <BarChart3 size={15} />
          <span>Analytics &amp; Graph Palette Presets</span>
        </div>
        <div className="chip-preset-row">
          {GRAPH_PALETTES.map((pal) => {
            const active =
              String(draftTheme.graphPrimary).toUpperCase() === pal.primary.toUpperCase() &&
              String(draftTheme.graphSecondary).toUpperCase() === pal.secondary.toUpperCase();
            return (
              <button
                key={pal.id}
                type="button"
                className={`surface-chip-btn ${active ? 'is-active' : ''}`}
                onClick={() =>
                  onPatchTheme({
                    presetId: 'custom',
                    graphPrimary: pal.primary,
                    graphSecondary: pal.secondary,
                  })
                }
              >
                <span className="chip-pair" aria-hidden="true">
                  <span style={{ backgroundColor: pal.primary }} />
                  <span style={{ backgroundColor: pal.secondary }} />
                </span>
                <span>{pal.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
