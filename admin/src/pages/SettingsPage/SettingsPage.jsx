import { useState, useEffect } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  Settings,
  Globe,
  Store,
  ShieldCheck,
  Palette,
  ArrowRight,
} from 'lucide-react';
import GeneralPlatformSection from './sections/GeneralPlatformSection/GeneralPlatformSection';
import AiAndCommissionRules from './sections/AiAndCommissionRules/AiAndCommissionRules';
import TcsMasterConfigCard from '../SellerKycPage/sections/TcsMasterConfigCard/TcsMasterConfigCard';
import LogisticsAndSecurity from './sections/LogisticsAndSecurity/LogisticsAndSecurity';
import CustomerSecurityPage from '../CustomerSecurityPage/CustomerSecurityPage';
import './SettingsPage.css';

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'Trusify',
  brandLogoUrl: '',
  browserTabTitle: 'Trusify — Super Admin Command Center',
  supportEmail: 'support@trusify.pk',
  currency: 'PKR',
  storefrontStatus: 'Live',
  maintenanceMode: false,
  defaultCommissionRate: 10,
  minPayoutThreshold: 5000,
  monthlyPayoutDay: 1,
  aiAutoFlagEnabled: true,
  aiSentimentThreshold: 65,
  activeCouriers: ['TCS', 'Leopards', 'PostEx'],
  codEnabled: true,
  onlinePaymentEnabled: true,
  enforceBuyerWhatsapp2FA: true,
  enforceSellerWhatsapp2FA: true,
  sessionTimeoutMinutes: 120,
};

const SECTION_META = {
  website: {
    title: 'Website & Brand Settings',
    subtitle: 'Configure marketplace branding, buyer support identity, currency & storefront availability',
    icon: Globe,
  },
  seller: {
    title: 'Seller & KYC Governance Rules',
    subtitle: 'Configure default commission deductions, vendor payout thresholds & AI sentiment auto-flagging',
    icon: Store,
  },
  customer: {
    title: 'Customer, Payments & Security',
    subtitle: 'Manage active courier integrations, payment gateways & Super Admin 2FA / password security',
    icon: ShieldCheck,
  },
  all: {
    title: 'Global Platform Configuration',
    subtitle: 'Configure marketplace branding, commission & AI guardrails, courier partners, and admin security policies',
    icon: Settings,
  },
};

export default function SettingsPage({
  settings,
  focusSection = 'all',
  loading,
  saving,
  onPreviewBrand,
  onSaveSettings,
  onNavigate,
  onDatabaseWiped,
  onShowToast,
}) {
  const [formState, setFormState] = useState({
    ...DEFAULT_PLATFORM_SETTINGS,
    ...(settings || {}),
  });
  const [passwordDraft, setPasswordDraft] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setFormState({
      ...DEFAULT_PLATFORM_SETTINGS,
      ...settings,
    });
    setIsDirty(false);
  }, [settings]);

  const handleFieldChange = (field, value) => {
    setFormState((prev) => {
      const next = {
        ...prev,
        [field]: value,
        ...(field === 'maintenanceMode'
          ? { storefrontStatus: value ? 'Maintenance' : 'Live' }
          : {}),
      };
      if (
        onPreviewBrand &&
        (field === 'platformName' ||
          field === 'brandLogoUrl' ||
          field === 'browserTabTitle')
      ) {
        onPreviewBrand({
          platformName: next.platformName,
          brandLogoUrl: next.brandLogoUrl,
          browserTabTitle: next.browserTabTitle,
        });
      }
      return next;
    });
    setIsDirty(true);
  };

  const handlePasswordChange = (field, value) => {
    setPasswordDraft((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleReset = () => {
    const restored = {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...(settings || {}),
    };
    setFormState(restored);
    setPasswordDraft({ currentPassword: '', newPassword: '' });
    setIsDirty(false);
    if (onPreviewBrand) {
      onPreviewBrand({
        platformName: restored.platformName,
        brandLogoUrl: restored.brandLogoUrl,
        browserTabTitle: restored.browserTabTitle,
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = {
      ...formState,
      ...(passwordDraft.newPassword
        ? {
            currentPassword: passwordDraft.currentPassword,
            newPassword: passwordDraft.newPassword,
          }
        : {}),
    };
    const ok = await onSaveSettings(payload);
    if (ok) {
      setPasswordDraft({ currentPassword: '', newPassword: '' });
      setIsDirty(false);
    }
  };

  const activeMeta = SECTION_META[focusSection] || SECTION_META.all;
  const HeaderIcon = activeMeta.icon;
  const showWebsite = focusSection === 'all' || focusSection === 'website';
  const showSeller = focusSection === 'all' || focusSection === 'seller';
  const showCustomer = focusSection === 'all' || focusSection === 'customer';

  return (
    <form className="settings-page" onSubmit={handleSubmit}>
      <div className="settings-page__banner">
        <div className="settings-page__banner-copy">
          <div className="settings-page__title-row">
            <HeaderIcon size={18} className="settings-page__icon" />
            <h2>{activeMeta.title}</h2>
            <span
              className={`settings-page__status-pill ${
                formState.maintenanceMode ? 'is-maintenance' : 'is-live'
              }`}
            >
              <CheckCircle2 size={12} />
              {formState.maintenanceMode ? 'Maintenance Mode' : 'Storefront Live'}
            </span>
          </div>
          <p>{activeMeta.subtitle}</p>
        </div>

        {onNavigate && (
          <div className="settings-page__banner-actions">
            <button
              type="button"
              className="settings-page__btn settings-page__btn--studio"
              onClick={() => onNavigate('settings-theme')}
            >
              <Palette size={14} />
              <span>Theme &amp; AI Studio</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>

      {showWebsite && (
        <GeneralPlatformSection
          values={formState}
          onChange={handleFieldChange}
        />
      )}

      {showSeller && (
        <>
          <AiAndCommissionRules
            values={formState}
            onChange={handleFieldChange}
          />
          <TcsMasterConfigCard onShowToast={onShowToast} />
        </>
      )}

      {showCustomer && (
        <>
          <LogisticsAndSecurity
            values={formState}
            passwordDraft={passwordDraft}
            onChange={handleFieldChange}
            onPasswordChange={handlePasswordChange}
          />
          <CustomerSecurityPage
            onDatabaseWiped={onDatabaseWiped}
            onShowToast={onShowToast}
          />
        </>
      )}

      <footer className="settings-page__footer">
        <span className="settings-page__footer-status">
          {isDirty
            ? 'Unsaved changes ready — save to apply across marketplace'
            : 'Configuration synchronized with MongoDB'}
        </span>

        <div className="settings-page__footer-actions">
          <button
            type="button"
            className="settings-page__btn settings-page__btn--ghost"
            onClick={handleReset}
            disabled={!isDirty || saving}
          >
            <RotateCcw size={14} />
            Discard
          </button>
          <button
            type="submit"
            className="settings-page__btn settings-page__btn--primary"
            disabled={loading || saving}
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </footer>
    </form>
  );
}
