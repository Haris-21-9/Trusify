import { LayoutGrid, LineChart } from 'lucide-react';
import { isValidHex } from '../../../../utils/applyAdminTheme';
import './CardsAndGraphTheme.css';

const CARD_SURFACE_PRESETS = [
  {
    id: 'pure-paper',
    label: 'Trusify Pure White',
    cardSurface: '#FFFFFF',
    cardBorder: '#E2E8F0',
    canvasBg: '#F8FAFC',
  },
  {
    id: 'cool-slate-tint',
    label: 'Cool Slate Canvas',
    cardSurface: '#FFFFFF',
    cardBorder: '#CBD5E1',
    canvasBg: '#F1F5F9',
  },
  {
    id: 'warm-alabaster',
    label: 'Warm Alabaster',
    cardSurface: '#FFFDF9',
    cardBorder: '#FDE68A',
    canvasBg: '#FAF8F4',
  },
  {
    id: 'obsidian-cards',
    label: 'Obsidian Night Deck',
    cardSurface: '#111827',
    cardBorder: '#1F2937',
    canvasBg: '#0B1120',
  },
];

const GRAPH_PALETTE_PRESETS = [
  {
    id: 'trusify-orange-emerald',
    label: 'Trusify Orange & Emerald',
    graphPrimary: '#FF5A1F',
    graphSecondary: '#10B981',
  },
  {
    id: 'indigo-cyan',
    label: 'Cyber Indigo & Cyan',
    graphPrimary: '#6366F1',
    graphSecondary: '#06B6D4',
  },
  {
    id: 'emerald-sky',
    label: 'Emerald & Azure',
    graphPrimary: '#10B981',
    graphSecondary: '#0EA5E9',
  },
  {
    id: 'violet-rose',
    label: 'Amethyst & Rose',
    graphPrimary: '#8B5CF6',
    graphSecondary: '#EC4899',
  },
  {
    id: 'amber-crimson',
    label: 'Amber & Crimson',
    graphPrimary: '#F59E0B',
    graphSecondary: '#E11D48',
  },
];

export default function CardsAndGraphTheme({ theme, onChangeTheme }) {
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
      aria-label="Cards and Graph Analytics Color Settings"
    >
      {/* Left: Cards Color */}
      <div className="studio-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <LayoutGrid size={17} className="studio-card__icon" />
              <h3>Cards Color</h3>
            </div>
            <p>Control Admin KPI card surfaces, borders &amp; page canvas backdrop</p>
          </div>
        </div>

        <div className="theme-block">
          <span className="theme-block__label">Card Surface Presets</span>
          <div className="preset-pill-grid">
            {CARD_SURFACE_PRESETS.map((preset) => {
              const active =
                String(theme.cardSurface).toUpperCase() === preset.cardSurface &&
                String(theme.cardBorder).toUpperCase() === preset.cardBorder &&
                String(theme.canvasBg).toUpperCase() === preset.canvasBg;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`surface-preset-card ${active ? 'is-selected' : ''}`}
                  onClick={() =>
                    updateField({
                      cardSurface: preset.cardSurface,
                      cardBorder: preset.cardBorder,
                      canvasBg: preset.canvasBg,
                    })
                  }
                >
                  <span
                    className="surface-preset-card__dot"
                    style={{
                      backgroundColor: preset.cardSurface,
                      borderColor: preset.cardBorder,
                    }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hex-input-grid hex-input-grid--three">
          <label className="hex-field">
            <span className="hex-field__label">Card Surface HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick card surface color"
                value={
                  isValidHex(theme.cardSurface) ? theme.cardSurface : '#FFFFFF'
                }
                onChange={(e) =>
                  updateField({ cardSurface: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.cardSurface}
                onChange={(e) =>
                  updateField({ cardSurface: e.target.value.toUpperCase() })
                }
                placeholder="#FFFFFF"
              />
            </div>
          </label>

          <label className="hex-field">
            <span className="hex-field__label">Card Border HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick card border color"
                value={
                  isValidHex(theme.cardBorder) ? theme.cardBorder : '#E2E8F0'
                }
                onChange={(e) =>
                  updateField({ cardBorder: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.cardBorder}
                onChange={(e) =>
                  updateField({ cardBorder: e.target.value.toUpperCase() })
                }
                placeholder="#E2E8F0"
              />
            </div>
          </label>

          <label className="hex-field">
            <span className="hex-field__label">Canvas Backdrop HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick canvas background color"
                value={isValidHex(theme.canvasBg) ? theme.canvasBg : '#F8FAFC'}
                onChange={(e) =>
                  updateField({ canvasBg: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.canvasBg}
                onChange={(e) =>
                  updateField({ canvasBg: e.target.value.toUpperCase() })
                }
                placeholder="#F8FAFC"
              />
            </div>
          </label>
        </div>
      </div>

      {/* Right: Graph & Analytics Color */}
      <div className="studio-card">
        <div className="studio-card__head">
          <div>
            <div className="studio-card__title-row">
              <LineChart size={17} className="studio-card__icon" />
              <h3>Graph &amp; Analytics Color</h3>
            </div>
            <p>Set primary &amp; secondary SVG chart strokes for revenue &amp; sparklines</p>
          </div>
        </div>

        <div className="theme-block">
          <span className="theme-block__label">Chart Palette Presets</span>
          <div className="preset-pill-grid">
            {GRAPH_PALETTE_PRESETS.map((preset) => {
              const active =
                String(theme.graphPrimary).toUpperCase() === preset.graphPrimary &&
                String(theme.graphSecondary).toUpperCase() === preset.graphSecondary;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`surface-preset-card ${active ? 'is-selected' : ''}`}
                  onClick={() =>
                    updateField({
                      graphPrimary: preset.graphPrimary,
                      graphSecondary: preset.graphSecondary,
                    })
                  }
                >
                  <span className="graph-preset-dots" aria-hidden="true">
                    <i style={{ backgroundColor: preset.graphPrimary }} />
                    <i style={{ backgroundColor: preset.graphSecondary }} />
                  </span>
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hex-input-grid">
          <label className="hex-field">
            <span className="hex-field__label">Primary Stroke HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick primary graph color"
                value={
                  isValidHex(theme.graphPrimary) ? theme.graphPrimary : '#FF5A1F'
                }
                onChange={(e) =>
                  updateField({ graphPrimary: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.graphPrimary}
                onChange={(e) =>
                  updateField({ graphPrimary: e.target.value.toUpperCase() })
                }
                placeholder="#FF5A1F"
              />
            </div>
          </label>

          <label className="hex-field">
            <span className="hex-field__label">Secondary Stroke HEX</span>
            <div className="hex-field__control">
              <input
                type="color"
                aria-label="Pick secondary graph color"
                value={
                  isValidHex(theme.graphSecondary)
                    ? theme.graphSecondary
                    : '#10B981'
                }
                onChange={(e) =>
                  updateField({ graphSecondary: e.target.value.toUpperCase() })
                }
              />
              <input
                type="text"
                maxLength={7}
                value={theme.graphSecondary}
                onChange={(e) =>
                  updateField({ graphSecondary: e.target.value.toUpperCase() })
                }
                placeholder="#10B981"
              />
            </div>
          </label>
        </div>

        <div className="graph-mini-preview" aria-hidden="true">
          <svg viewBox="0 0 280 42" className="graph-mini-preview__svg">
            <path
              d="M 6 32 L 54 22 L 104 28 L 156 12 L 210 18 L 274 6"
              fill="none"
              stroke={theme.graphPrimary}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 6 36 L 54 30 L 104 34 L 156 22 L 210 26 L 274 14"
              fill="none"
              stroke={theme.graphSecondary}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="4 3"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
