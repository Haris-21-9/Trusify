import { useState, useEffect } from 'react';
import {
  Palette,
  ArrowRight,
  RotateCcw,
  Save,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { DEFAULT_ADMIN_THEME } from '../../utils/applyAdminTheme';
import AiColorSimulator from './sections/AiColorSimulator/AiColorSimulator';
import SidebarAndNavbarTheme from './sections/SidebarAndNavbarTheme/SidebarAndNavbarTheme';
import CardsAndGraphTheme from './sections/CardsAndGraphTheme/CardsAndGraphTheme';
import LayoutAndGeometry from './sections/LayoutAndGeometry/LayoutAndGeometry';
import './AdminThemeSettingsPage.css';

export default function AdminThemeSettingsPage({
  adminTheme,
  saving,
  onPreviewTheme,
  onSaveTheme,
  onResetDefaults,
  onNavigate,
}) {
  const [draft, setDraft] = useState({
    ...DEFAULT_ADMIN_THEME,
    ...(adminTheme || {}),
  });
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setDraft({
      ...DEFAULT_ADMIN_THEME,
      ...(adminTheme || {}),
    });
  }, [adminTheme]);

  const handleChangeTheme = (nextTheme) => {
    setDraft(nextTheme);
    setIsDirty(true);
    if (onPreviewTheme) {
      onPreviewTheme(nextTheme);
    }
  };

  const handleSave = async () => {
    const ok = await onSaveTheme(draft);
    if (ok) {
      setIsDirty(false);
    }
  };

  const handleReset = async () => {
    const resetResult = await onResetDefaults();
    if (resetResult) {
      setDraft({ ...DEFAULT_ADMIN_THEME, ...resetResult });
      setIsDirty(false);
    }
  };

  return (
    <div className="theme-studio-page">
      {/* Header Banner */}
      <header className="theme-studio-banner">
        <div className="theme-studio-banner__copy">
          <nav className="theme-studio-breadcrumb" aria-label="Breadcrumb">
            <span>System</span>
            <ChevronRight size={13} />
            <span>Settings</span>
            <ChevronRight size={13} />
            <strong>Admin Theme &amp; AI</strong>
          </nav>

          <div className="theme-studio-title-row">
            <Palette size={20} className="theme-studio-title-icon" />
            <h2>Theme &amp; AI Studio</h2>
            <span className="theme-studio-scope-pill">
              <ShieldCheck size={12} />
              Admin Scope Only
            </span>
          </div>

          <p>
            Customize your Super Admin Console palette, typography surfaces, graph telemetry &amp; layout geometry. Customer and Seller portals remain untouched.
          </p>
        </div>

        <button
          type="button"
          className="theme-studio-jump-btn"
          onClick={() => onNavigate('settings-website')}
        >
          <span>Go to Website Settings</span>
          <ArrowRight size={15} />
        </button>
      </header>

      {/* Studio Sections */}
      <AiColorSimulator theme={draft} onChangeTheme={handleChangeTheme} />

      <SidebarAndNavbarTheme theme={draft} onChangeTheme={handleChangeTheme} />

      <CardsAndGraphTheme theme={draft} onChangeTheme={handleChangeTheme} />

      <LayoutAndGeometry theme={draft} onChangeTheme={handleChangeTheme} />

      {/* Footer Save / Reset Action Bar */}
      <footer className="theme-studio-footer">
        <div className="theme-studio-footer__status">
          <span
            className={`theme-studio-dot ${isDirty ? 'is-dirty' : 'is-synced'}`}
          />
          <span>
            {isDirty
              ? 'Live preview active — save to persist across sessions'
              : 'Admin theme synchronized with MongoDB'}
          </span>
        </div>

        <div className="theme-studio-footer__actions">
          <button
            type="button"
            className="theme-studio-btn theme-studio-btn--ghost"
            onClick={handleReset}
            disabled={saving}
          >
            <RotateCcw size={15} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            className="theme-studio-btn theme-studio-btn--primary"
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save & Apply Changes'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
