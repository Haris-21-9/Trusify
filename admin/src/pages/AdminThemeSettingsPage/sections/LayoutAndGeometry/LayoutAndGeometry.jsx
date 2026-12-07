import { SlidersHorizontal, Sun, Moon, Monitor, Image, Zap } from 'lucide-react';
import './LayoutAndGeometry.css';

const CORNER_RADII = [
  { value: '4px', label: 'Sharp', hint: '4px' },
  { value: '8px', label: 'Compact', hint: '8px' },
  { value: '12px', label: 'Balanced', hint: '12px' },
  { value: '16px', label: 'Rounded', hint: '16px' },
  { value: '20px', label: 'Ultra Pill', hint: '20px' },
];

const THEME_MODES = [
  { id: 'light', label: 'Light Mode', hint: 'Crisp daytime UI', icon: Sun },
  { id: 'dark', label: 'Dark Mode', hint: 'Low-glare command', icon: Moon },
  { id: 'system', label: 'System Sync', hint: 'Matches OS theme', icon: Monitor },
];

export default function LayoutAndGeometry({ theme, onChangeTheme }) {
  const updateField = (patch) => {
    onChangeTheme({
      ...theme,
      ...patch,
    });
  };

  return (
    <section
      className="studio-card layout-geometry-card"
      aria-label="Page Setting of Admin Dashboard and Components"
    >
      <div className="studio-card__head">
        <div>
          <div className="studio-card__title-row">
            <SlidersHorizontal size={17} className="studio-card__icon" />
            <h3>Page Setting of Admin Dashboard &amp; Components</h3>
          </div>
          <p>
            Configure component corner geometry, global light/dark mode, ambient backdrop &amp; transitions
          </p>
        </div>
      </div>

      <div className="layout-geometry-grid">
        {/* Component Corner Radius */}
        <div className="theme-block">
          <span className="theme-block__label">Component Corner Radius</span>
          <div className="radius-selector-grid">
            {CORNER_RADII.map((item) => {
              const active = theme.cornerRadius === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`radius-option-btn ${active ? 'is-selected' : ''}`}
                  onClick={() => updateField({ cornerRadius: item.value })}
                >
                  <span
                    className="radius-option-btn__box"
                    style={{ borderRadius: item.value }}
                    aria-hidden="true"
                  />
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dashboard Theme Mode */}
        <div className="theme-block">
          <span className="theme-block__label">Dashboard Theme Mode</span>
          <div className="theme-mode-grid">
            {THEME_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = theme.themeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  className={`theme-mode-btn ${active ? 'is-selected' : ''}`}
                  onClick={() => updateField({ themeMode: mode.id })}
                >
                  <span className="theme-mode-btn__icon">
                    <Icon size={16} />
                  </span>
                  <div className="theme-mode-btn__copy">
                    <strong>{mode.label}</strong>
                    <small>{mode.hint}</small>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="layout-toggles-grid">
        <div className="studio-toggle-box">
          <div className="studio-toggle-box__copy">
            <span className="studio-toggle-box__title">
              <Image size={15} /> Landmark Background Wallpaper
            </span>
            <small>
              Render a subtle geometric Trusify grid accent behind Admin workspace cards
            </small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={theme.landmarkWallpaper !== false}
            className={`studio-switch ${
              theme.landmarkWallpaper !== false ? 'is-on' : ''
            }`}
            onClick={() =>
              updateField({ landmarkWallpaper: theme.landmarkWallpaper === false })
            }
          >
            <span className="studio-switch__thumb" />
          </button>
        </div>

        <div className="studio-toggle-box">
          <div className="studio-toggle-box__copy">
            <span className="studio-toggle-box__title">
              <Zap size={15} /> Smooth Page Transitions &amp; Micro-Animations
            </span>
            <small>
              Animate card hover lifts, drawer slides, and chart transitions across Admin pages
            </small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={theme.smoothAnimations !== false}
            className={`studio-switch ${
              theme.smoothAnimations !== false ? 'is-on' : ''
            }`}
            onClick={() =>
              updateField({ smoothAnimations: theme.smoothAnimations === false })
            }
          >
            <span className="studio-switch__thumb" />
          </button>
        </div>
      </div>
    </section>
  );
}
