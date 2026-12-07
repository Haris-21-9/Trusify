import { Sun, Moon, Monitor, Shapes, Zap } from 'lucide-react';
import './SellerLayoutGeometry.css';

const RADIUS_OPTIONS = [
  { value: '4px', label: 'Sharp', hint: '4px' },
  { value: '8px', label: 'Compact', hint: '8px' },
  { value: '12px', label: 'Balanced', hint: '12px' },
  { value: '16px', label: 'Rounded', hint: '16px' },
  { value: '20px', label: 'Ultra Pill', hint: '20px' },
];

const WORKSPACE_MODES = [
  { id: 'light', label: 'Light Mode', desc: 'Clean bright workspace', icon: Sun },
  { id: 'dark', label: 'Dark Mode', desc: 'Low-glare dark surfaces', icon: Moon },
  { id: 'system', label: 'System Sync', desc: 'Matches OS appearance', icon: Monitor },
];

export default function SellerLayoutGeometry({ draftTheme, onPatchTheme }) {
  return (
    <section className="page-theme-card stagger-3" aria-label="Layout Geometry and Mode Controls">
      <div className="theme-section-head-copy">
        <h2>Corner Geometry, Workspace Mode &amp; Motion</h2>
        <p>Configure card roundness, workspace light/dark preference, and page transitions.</p>
      </div>

      {/* Component Corner Radius */}
      <div className="geometry-block">
        <div className="surface-control-label">
          <Shapes size={15} />
          <span>Component Corner Radius</span>
        </div>
        <div className="radius-grid">
          {RADIUS_OPTIONS.map((opt) => {
            const active = draftTheme.cornerRadius === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`radius-option-btn ${active ? 'is-active' : ''}`}
                onClick={() => onPatchTheme({ cornerRadius: opt.value })}
              >
                <span
                  className="radius-preview-box"
                  style={{ borderRadius: opt.value }}
                  aria-hidden="true"
                />
                <strong>{opt.label}</strong>
                <span>{opt.hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Light / Dark / System Mode */}
      <div className="geometry-block">
        <span className="surface-control-label">Workspace Appearance Mode</span>
        <div className="mode-grid">
          {WORKSPACE_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = draftTheme.themeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                className={`mode-option-card ${active ? 'is-active' : ''}`}
                onClick={() =>
                  onPatchTheme({
                    presetId: draftTheme.presetId === 'trusify-classic' && mode.id === 'light'
                      ? 'trusify-classic'
                      : 'custom',
                    themeMode: mode.id,
                  })
                }
              >
                <span className="mode-icon-wrap">
                  <Icon size={17} />
                </span>
                <span className="mode-text">
                  <strong>{mode.label}</strong>
                  <span>{mode.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth Page Transitions Toggle */}
      <div className="motion-toggle-row">
        <div className="motion-toggle-copy">
          <div className="surface-control-label">
            <Zap size={15} />
            <span>Smooth Page Transitions &amp; Hover Motion</span>
          </div>
          <p>Disable if you prefer instant snappy tab switches with zero motion effects.</p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={Boolean(draftTheme.smoothAnimations)}
          aria-label="Toggle Smooth Page Transitions"
          className={`theme-switch ${draftTheme.smoothAnimations ? 'is-on' : ''}`}
          onClick={() => onPatchTheme({ smoothAnimations: !draftTheme.smoothAnimations })}
        >
          <span className="theme-switch-thumb" />
        </button>
      </div>
    </section>
  );
}
