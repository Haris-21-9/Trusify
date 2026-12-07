import { PanelLeft, PanelTop, Check } from 'lucide-react';
import { SIDEBAR_SWATCHES, isValidHex } from '../../../../utils/applyAdminTheme';
import './SidebarAndNavbarTheme.css';

const SIDEBAR_STYLE_MODES = [
  {
    id: 'light',
    label: 'Light Slate',
    hint: 'Clean crisp white sidebar',
    previewBg: '#FFFFFF',
    previewBorder: '#E2E8F0',
  },
  {
    id: 'dark-obsidian',
    label: 'Dark Obsidian',
    hint: 'Deep slate high contrast',
    previewBg: '#0F172A',
    previewBorder: '#1E293B',
  },
  {
    id: 'accent-gradient',
    label: 'Accent Gradient',
    hint: 'Tinted executive gradient',
    previewBg: 'linear-gradient(165deg, #FF5A1F 0%, #0F172A 100%)',
    previewBorder: '#FF5A1F',
  },
];

const NAVBAR_PRESETS = [
  {
    id: 'white-clean',
    label: 'Trusify Pure White',
    navbarBg: '#FFFFFF',
    navbarBorder: '#E2E8F0',
  },
  {
    id: 'cool-frost',
    label: 'Cool Frost Tint',
    navbarBg: '#F8FAFC',
    navbarBorder: '#CBD5E1',
  },
  {
    id: 'warm-ivory',
    label: 'Warm Ivory Shell',
    navbarBg: '#FFFDF9',
    navbarBorder: '#FED7AA',
  },
  {
    id: 'obsidian-night',
    label: 'Obsidian Dark Top',
    navbarBg: '#0F172A',
    navbarBorder: '#1E293B',
  },
];

export default function SidebarAndNavbarTheme({ theme, onChangeTheme }) {
  const updateField = (patch) => {
    onChangeTheme({
      ...theme,
      ...patch,
      activeSchemeId: 'custom',
    });
  };

  return (
    <section
      className="theme-two-col-grid"
      aria-label="Sidebar and Navbar Color Settings"
    >
      {/* Left: Side Bar Color & Style */}
      <div className="studio-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <PanelLeft size={17} className="studio-card__icon" />
              <h3>Side Bar Color &amp; Style</h3>
            </div>
            <p>Choose sidebar surface mode, accent pill highlight &amp; custom brand HEX</p>
          </div>
        </div>

        <div className="theme-block">
          <span className="theme-block__label">Sidebar Style Mode</span>
          <div className="sidebar-mode-grid">
            {SIDEBAR_STYLE_MODES.map((mode) => {
              const active = theme.sidebarStyleMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  className={`sidebar-mode-card ${active ? 'is-selected' : ''}`}
                  onClick={() => updateField({ sidebarStyleMode: mode.id })}
                >
                  <span
                    className="sidebar-mode-card__swatch"
                    style={{
                      background:
                        mode.id === 'accent-gradient'
                          ? `linear-gradient(165deg, ${theme.sidebarAccentColor} 0%, #0F172A 100%)`
                          : mode.previewBg,
                      borderColor: mode.previewBorder,
                    }}
                  />
                  <strong>{mode.label}</strong>
                  <small>{mode.hint}</small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="theme-block">
          <span className="theme-block__label">Sidebar Accent Color (12 Swatches)</span>
          <div className="accent-swatch-grid">
            {SIDEBAR_SWATCHES.map((hex) => {
              const active =
                String(theme.sidebarAccentColor).toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={hex}
                  type="button"
                  className={`accent-swatch-btn ${active ? 'is-selected' : ''}`}
                  style={{ backgroundColor: hex }}
                  onClick={() => updateField({ sidebarAccentColor: hex })}
                  aria-label={`Select accent color ${hex}`}
                  title={hex}
                >
                  {active && <Check size={14} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hex-input-row">
          <label className="hex-field">
            <span className="hex-field__label">Custom Accent HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick custom sidebar accent color"
                value={
                  isValidHex(theme.sidebarAccentColor)
                    ? theme.sidebarAccentColor
                    : '#FF5A1F'
                }
                onChange={(e) =>
                  updateField({ sidebarAccentColor: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.sidebarAccentColor}
                onChange={(e) =>
                  updateField({ sidebarAccentColor: e.target.value.toUpperCase() })
                }
                placeholder="#FF5A1F"
              />
            </div>
          </label>
        </div>
      </div>

      {/* Right: Navbar Color */}
      <div className="studio-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <PanelTop size={17} className="studio-card__icon" />
              <h3>Navbar Color</h3>
            </div>
            <p>Customize sticky Admin header bar surface &amp; hairline border</p>
          </div>
        </div>

        <div className="theme-block">
          <span className="theme-block__label">Navbar Preset Themes</span>
          <div className="preset-pill-grid">
            {NAVBAR_PRESETS.map((preset) => {
              const active =
                String(theme.navbarBg).toUpperCase() === preset.navbarBg &&
                String(theme.navbarBorder).toUpperCase() === preset.navbarBorder;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`surface-preset-card ${active ? 'is-selected' : ''}`}
                  onClick={() =>
                    updateField({
                      navbarBg: preset.navbarBg,
                      navbarBorder: preset.navbarBorder,
                    })
                  }
                >
                  <span
                    className="surface-preset-card__dot"
                    style={{
                      backgroundColor: preset.navbarBg,
                      borderColor: preset.navbarBorder,
                    }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hex-input-grid">
          <label className="hex-field">
            <span className="hex-field__label">Navbar Surface HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick navbar surface color"
                value={isValidHex(theme.navbarBg) ? theme.navbarBg : '#FFFFFF'}
                onChange={(e) =>
                  updateField({ navbarBg: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.navbarBg}
                onChange={(e) =>
                  updateField({ navbarBg: e.target.value.toUpperCase() })
                }
                placeholder="#FFFFFF"
              />
            </div>
          </label>

          <label className="hex-field">
            <span className="hex-field__label">Navbar Border HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick navbar border color"
                value={
                  isValidHex(theme.navbarBorder) ? theme.navbarBorder : '#E2E8F0'
                }
                onChange={(e) =>
                  updateField({ navbarBorder: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.navbarBorder}
                onChange={(e) =>
                  updateField({ navbarBorder: e.target.value.toUpperCase() })
                }
                placeholder="#E2E8F0"
              />
            </div>
          </label>
        </div>
      </div>
    </section>
  );
}
