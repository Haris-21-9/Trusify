import { useState, useEffect } from 'react';
import {
  Globe,
  Palette,
  ArrowRight,
  RotateCcw,
  Save,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  LogIn,
} from 'lucide-react';
import {
  fetchBrandConfigApi,
  updateBrandConfigApi,
  getAuthToken,
} from '../../api/adminApi';
import BrandIdentityForm from './sections/BrandIdentityForm/BrandIdentityForm';
import LiveTerminalPreview from './sections/LiveTerminalPreview/LiveTerminalPreview';
import './WebsiteSettingsPage.css';

export const BRAND_UNAUTH_DRAFT_KEY = 'trusify_admin_brand_unauth_draft';

export const readLocalUnauthBrandDraft = () => {
  try {
    const raw = localStorage.getItem(BRAND_UNAUTH_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeLocalUnauthBrandDraft = (draft) => {
  try {
    localStorage.setItem(BRAND_UNAUTH_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
};

const clearLocalUnauthBrandDraft = () => {
  try {
    localStorage.removeItem(BRAND_UNAUTH_DRAFT_KEY);
  } catch {
    // Ignore storage access errors
  }
};

export const DEFAULT_BRAND_CONFIG = {
  mainBrandName: 'Trusify',
  adminTerminalName: 'Trusify — Super Admin Command Center',
  customerTerminalName: 'Trusify — Online AI Marketplace',
  sellerTerminalName: 'Trusify Seller Portal — Vendor Workspace',
  mobileTerminalName: 'Trusify',
  loginPageBrandName: 'Trusify',
  loginBrowserTabTitle: 'Trusify — Sign In & Create Account',
  loginHeroHeadline: 'Seasonal Flagship Collection Sale',
  loginHeroSubtext:
    'Discounts of up to 50% on AI-verified products across Trusify.',
  loginHeroImageUrl: '',
  loginLogoUrl: '',
  loginCtaColor: '#0F172A',
  brandLogoUrl: '',
  mobileLogoUrl: '',
  supportEmail: 'support@trusify.pk',
  currencySymbol: 'PKR',
  salesTaxRate: 5.0,
  maintenanceMode: false,
};

export default function WebsiteSettingsPage({
  initialSettings,
  onPreviewBrand,
  onSyncedPlatformSettings,
  onNavigate,
  onShowToast,
}) {
  const hasAdminToken = Boolean(getAuthToken());

  const [draft, setDraft] = useState(() => {
    const localUnauth = !getAuthToken() ? readLocalUnauthBrandDraft() : null;
    return {
      ...DEFAULT_BRAND_CONFIG,
      ...(initialSettings
        ? {
            mainBrandName: initialSettings.platformName || 'Trusify',
            brandLogoUrl: initialSettings.brandLogoUrl || '',
            adminTerminalName:
              initialSettings.browserTabTitle ||
              DEFAULT_BRAND_CONFIG.adminTerminalName,
            supportEmail:
              initialSettings.supportEmail || DEFAULT_BRAND_CONFIG.supportEmail,
            currencySymbol:
              initialSettings.currency || DEFAULT_BRAND_CONFIG.currencySymbol,
            maintenanceMode: Boolean(initialSettings.maintenanceMode),
          }
        : {}),
      ...(localUnauth || {}),
    };
  });
  const [savedSnapshot, setSavedSnapshot] = useState(draft);
  const [featuredProduct, setFeaturedProduct] = useState(null);
  const [availableProductImages, setAvailableProductImages] = useState([]);
  const [connectedTerminals, setConnectedTerminals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const pushLivePreview = (nextDraft) => {
    if (onPreviewBrand) {
      onPreviewBrand({
        platformName: nextDraft.mainBrandName || 'Trusify',
        brandLogoUrl: nextDraft.brandLogoUrl || '',
        browserTabTitle:
          nextDraft.adminTerminalName ||
          `${nextDraft.mainBrandName || 'Trusify'} — Super Admin Command Center`,
      });
    }
  };

  useEffect(() => {
    let active = true;

    const loadBrandConfig = async () => {
      setLoading(true);
      try {
        const res = await fetchBrandConfigApi();
        if (!active) return;

        if (res?.config) {
          const localUnauth = !getAuthToken() ? readLocalUnauthBrandDraft() : null;
          const merged = {
            ...DEFAULT_BRAND_CONFIG,
            ...res.config,
            ...(localUnauth || {}),
          };
          setDraft(merged);
          setSavedSnapshot(merged);
          if (localUnauth) {
            pushLivePreview(merged);
          }
          setFeaturedProduct(res.featuredProduct || null);
          setAvailableProductImages(
            Array.isArray(res.availableProductImages)
              ? res.availableProductImages
              : []
          );
          setConnectedTerminals(
            Array.isArray(res.connectedTerminals) ? res.connectedTerminals : []
          );
          setIsDirty(false);
        }
      } catch {
        // Keep current/initial state if offline
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBrandConfig();
    return () => {
      active = false;
    };
  }, []);

  const handleFieldChange = (field, value) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      if (
        field === 'mainBrandName' ||
        field === 'brandLogoUrl' ||
        field === 'adminTerminalName'
      ) {
        pushLivePreview(next);
      }
      return next;
    });
    setIsDirty(true);
  };

  const handleDiscard = () => {
    setDraft(savedSnapshot);
    setIsDirty(false);
    pushLivePreview(savedSnapshot);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (getAuthToken()) {
        const res = await updateBrandConfigApi(draft);
        const saved = {
          ...DEFAULT_BRAND_CONFIG,
          ...(res?.config || draft),
        };
        clearLocalUnauthBrandDraft();
        setDraft(saved);
        setSavedSnapshot(saved);
        if (res?.featuredProduct) setFeaturedProduct(res.featuredProduct);
        if (onSyncedPlatformSettings) {
          onSyncedPlatformSettings({
            platformName: saved.mainBrandName,
            brandLogoUrl: saved.brandLogoUrl,
            browserTabTitle: saved.adminTerminalName,
            supportEmail: saved.supportEmail,
            currency: saved.currencySymbol,
            maintenanceMode: saved.maintenanceMode,
          });
        }
        pushLivePreview(saved);
        setIsDirty(false);
        onShowToast?.(
          res?.message || 'Website, Brand & Login Gateway settings saved.',
          'success'
        );
      } else {
        writeLocalUnauthBrandDraft(draft);
        setSavedSnapshot(draft);
        if (onSyncedPlatformSettings) {
          onSyncedPlatformSettings({
            platformName: draft.mainBrandName,
            brandLogoUrl: draft.brandLogoUrl,
            browserTabTitle: draft.adminTerminalName,
            supportEmail: draft.supportEmail,
            currency: draft.currencySymbol,
            maintenanceMode: draft.maintenanceMode,
          });
        }
        pushLivePreview(draft);
        setIsDirty(false);
        onShowToast?.(
          'Saved locally in this browser. Sign in as Admin to sync Customer, Seller & Login tabs via MongoDB.',
          'warning'
        );
      }
    } catch (err) {
      onShowToast?.(err.message || 'Failed to save brand configuration.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="website-settings-page" onSubmit={handleSave}>
      {/* Top Banner */}
      <header className="website-settings-banner">
        <div className="website-settings-banner__copy">
          <nav className="website-settings-breadcrumb" aria-label="Breadcrumb">
            <span>System</span>
            <ChevronRight size={13} />
            <span>Settings</span>
            <ChevronRight size={13} />
            <strong>Website &amp; Brand</strong>
          </nav>

          <div className="website-settings-title-row">
            <Globe size={19} className="website-settings-title-icon" />
            <h2>Website &amp; Brand Settings</h2>
            <span
              className={`website-settings-pill ${
                draft.maintenanceMode ? 'is-maintenance' : 'is-live'
              }`}
            >
              <CheckCircle2 size={12} />
              {draft.maintenanceMode
                ? 'Maintenance Mode'
                : `${connectedTerminals.length || 5} Terminals Synced`}
            </span>
          </div>

          <p>
            Manage unified brand identity, terminal tab titles, browser favicons, Mobile App branding, and Editorial 50/50 Login Page branding from one place
          </p>
        </div>

        <button
          type="button"
          className="website-settings-studio-btn"
          onClick={() => onNavigate?.('settings-theme')}
        >
          <Palette size={14} />
          <span>Admin Theme &amp; AI</span>
          <ArrowRight size={13} />
        </button>
      </header>

      {!hasAdminToken ? (
        <div className="website-settings-auth-alert" role="status">
          <div className="website-settings-auth-alert__copy">
            <AlertTriangle size={17} className="website-settings-auth-alert__icon" />
            <div>
              <strong>Admin session not signed in on localhost:3001</strong>
              <p>
                Saves stay in this browser locally, but Customer (3000), Seller (3002), and Login (3003) tabs only update after signing in as Super Admin to save into MongoDB.
              </p>
            </div>
          </div>
          <a
            className="website-settings-auth-alert__cta"
            href={`${(
              import.meta.env?.VITE_LOGIN_URL ||
              (['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
                ? 'http://localhost:3003'
                : 'https://trusify-login-chi.vercel.app')
            ).replace(/\/+$/, '')}/?mode=login`}
            target="_blank"
            rel="noreferrer"
          >
            <LogIn size={14} />
            <span>Sign In as Admin</span>
          </a>
        </div>
      ) : null}

      {/* Main Split Workspace: Left Identity Form + Right Live Terminal & Login Preview */}
      <div className="website-settings-workspace">
        <BrandIdentityForm
          values={draft}
          availableProductImages={availableProductImages}
          onChange={handleFieldChange}
          onErrorToast={onShowToast}
        />

        <div className="website-settings-preview-col">
          <LiveTerminalPreview
            values={draft}
            featuredProduct={featuredProduct}
            connectedTerminals={connectedTerminals}
          />
        </div>
      </div>

      {/* Bottom Footer Save Bar */}
      <footer className="website-settings-footer">
        <span className="website-settings-footer__status">
          {loading
            ? 'Loading unified brand config...'
            : isDirty
              ? `Live preview active — save to sync across all ${connectedTerminals.length || 5} terminals`
              : 'Brand, Mobile App & Login Gateway synced with MongoDB'}
        </span>

        <div className="website-settings-footer__actions">
          <button
            type="button"
            className="website-settings-btn website-settings-btn--ghost"
            onClick={handleDiscard}
            disabled={!isDirty || saving}
          >
            <RotateCcw size={14} />
            <span>Discard</span>
          </button>
          <button
            type="submit"
            className="website-settings-btn website-settings-btn--primary"
            disabled={loading || saving}
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save & Apply Brand Settings'}</span>
          </button>
        </div>
      </footer>
    </form>
  );
}
