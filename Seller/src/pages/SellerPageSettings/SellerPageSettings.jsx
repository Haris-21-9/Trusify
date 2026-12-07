import { useState, useEffect } from 'react';
import { ArrowRight, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import SellerThemeSimulator from './sections/SellerThemeSimulator/SellerThemeSimulator';
import SellerSurfaceControls from './sections/SellerSurfaceControls/SellerSurfaceControls';
import SellerLayoutGeometry from './sections/SellerLayoutGeometry/SellerLayoutGeometry';
import './SellerPageSettings.css';

export default function SellerPageSettings({
  savedTheme,
  storeProfile,
  isSaving = false,
  isResetting = false,
  onPreviewTheme,
  onSaveTheme,
  onResetDefaults,
  onNavigate,
}) {
  const [draftTheme, setDraftTheme] = useState(savedTheme);

  useEffect(() => {
    setDraftTheme(savedTheme);
  }, [savedTheme]);

  const handlePatchTheme = (patch) => {
    setDraftTheme((prev) => {
      const next = { ...prev, ...patch };
      onPreviewTheme?.(next);
      return next;
    });
  };

  const handleApplyPreset = (preset) => {
    const next = { ...preset.theme };
    setDraftTheme(next);
    onPreviewTheme?.(next);
  };

  const handleReplaceTheme = (nextTheme) => {
    setDraftTheme(nextTheme);
    onPreviewTheme?.(nextTheme);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSaveTheme?.(draftTheme);
  };

  return (
    <form className="seller-page-settings" onSubmit={handleSubmit}>
      {/* Breadcrumb & Quick Link */}
      <div className="page-settings-topbar stagger-1">
        <div className="page-settings-breadcrumb-col">
          <div className="page-settings-breadcrumb">
            <span>Settings</span>
            <span className="bc-sep">/</span>
            <strong>Page &amp; Theme Settings</strong>
          </div>
          <span className="page-settings-scope-badge">
            <ShieldCheck size={13} />
            <span>Isolated to {storeProfile?.storeName || 'Your Store'}</span>
          </span>
        </div>

        <button
          type="button"
          className="goto-store-settings-btn"
          onClick={() => onNavigate?.('store-settings')}
        >
          <span>Go to Store Settings</span>
          <ArrowRight size={15} />
        </button>
      </div>

      <SellerThemeSimulator
        draftTheme={draftTheme}
        storeProfile={storeProfile}
        onApplyPreset={handleApplyPreset}
        onChangeTheme={handleReplaceTheme}
      />

      <SellerSurfaceControls
        draftTheme={draftTheme}
        onPatchTheme={handlePatchTheme}
      />

      <SellerLayoutGeometry
        draftTheme={draftTheme}
        onPatchTheme={handlePatchTheme}
      />

      {/* Sticky Bottom Save / Reset Bar */}
      <div className="page-settings-action-bar stagger-4">
        <span className="page-settings-action-note">
          Theme changes apply exclusively to this Seller account and never alter other vendors, buyers, or Admin.
        </span>

        <div className="page-settings-action-btns">
          <button
            type="button"
            className="theme-reset-btn"
            onClick={onResetDefaults}
            disabled={isSaving || isResetting}
          >
            <RotateCcw size={15} />
            <span>{isResetting ? 'Resetting...' : 'Reset Defaults'}</span>
          </button>

          <button
            type="submit"
            className="theme-save-btn"
            disabled={isSaving || isResetting}
          >
            <Save size={15} />
            <span>{isSaving ? 'Saving...' : 'Save & Apply Changes'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
