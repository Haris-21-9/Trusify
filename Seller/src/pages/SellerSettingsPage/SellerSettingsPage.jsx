import { useState, useEffect } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import SellerTerminalBranding from './sections/SellerTerminalBranding/SellerTerminalBranding';
import StoreProfileSection from './sections/StoreProfileSection/StoreProfileSection';
import TcsPickupCenterCard from './sections/TcsPickupCenterCard/TcsPickupCenterCard';
import InventoryRulesSection from './sections/InventoryRulesSection/InventoryRulesSection';
import SellerAlertPrefs from './sections/SellerAlertPrefs/SellerAlertPrefs';
import './SellerSettingsPage.css';

export default function SellerSettingsPage({
  initialSettings,
  storeName,
  vendorId,
  isSaving = false,
  onSaveSettings,
  onBrandingPreview,
  onTcsCostCenterRegistered,
  onShowToast,
}) {
  const buildDraft = (settings, name) => ({
    storeName: name || '',
    storeDescription: settings?.storeDescription || '',
    pickupAddress: settings?.pickupAddress || '',
    sellerSidebarBrandName:
      settings?.sellerSidebarBrandName || settings?.brandName || 'Trusify',
    sellerBrowserTabTitle: settings?.sellerBrowserTabTitle || '',
    sellerBrandLogoUrl:
      settings?.sellerBrandLogoUrl || settings?.brandLogo || '',
    isStoreOpen: settings?.isStoreOpen !== false,
    lowStockThreshold: Number(settings?.lowStockThreshold ?? 5),
    defaultCourier: settings?.defaultCourier || 'TCS Express',
    returnPolicyDays: Number(settings?.returnPolicyDays) === 7 ? 7 : 14,
    autoReplyEnabled: Boolean(settings?.autoReplyEnabled),
    alertPrefs: {
      newSubOrderAlerts: settings?.alertPrefs?.newSubOrderAlerts !== false,
      lowStockAlerts: settings?.alertPrefs?.lowStockAlerts !== false,
      negativeReviewAlerts: settings?.alertPrefs?.negativeReviewAlerts !== false,
    },
  });

  const [formState, setFormState] = useState(() =>
    buildDraft(initialSettings, storeName)
  );

  useEffect(() => {
    setFormState(buildDraft(initialSettings, storeName));
  }, [initialSettings, storeName]);

  const handleFieldChange = (field, value) => {
    setFormState((prev) => {
      const next = { ...prev, [field]: value };
      if (
        field === 'sellerSidebarBrandName' ||
        field === 'sellerBrowserTabTitle' ||
        field === 'sellerBrandLogoUrl'
      ) {
        onBrandingPreview?.({
          sellerSidebarBrandName: next.sellerSidebarBrandName,
          sellerBrowserTabTitle: next.sellerBrowserTabTitle,
          sellerBrandLogoUrl: next.sellerBrandLogoUrl,
        });
      }
      return next;
    });
  };

  const handleResetBranding = () => {
    setFormState((prev) => {
      const next = {
        ...prev,
        sellerSidebarBrandName: 'Trusify',
        sellerBrowserTabTitle: '',
        sellerBrandLogoUrl: '',
      };
      onBrandingPreview?.({
        sellerSidebarBrandName: 'Trusify',
        sellerBrowserTabTitle: '',
        sellerBrandLogoUrl: '',
      });
      return next;
    });
  };

  const handleTogglePref = (key, checked) => {
    setFormState((prev) => ({
      ...prev,
      alertPrefs: {
        ...prev.alertPrefs,
        [key]: checked,
      },
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSaveSettings(formState);
  };

  const handleReset = () => {
    const reset = buildDraft(initialSettings, storeName);
    setFormState(reset);
    onBrandingPreview?.({
      sellerSidebarBrandName: reset.sellerSidebarBrandName,
      sellerBrowserTabTitle: reset.sellerBrowserTabTitle,
      sellerBrandLogoUrl: reset.sellerBrandLogoUrl,
    });
  };

  return (
    <form className="seller-settings-page" onSubmit={handleSubmit}>
      <SellerTerminalBranding
        formState={formState}
        onChange={handleFieldChange}
        onResetBranding={handleResetBranding}
      />
      <StoreProfileSection formState={formState} onChange={handleFieldChange} />
      <TcsPickupCenterCard
        vendorId={vendorId}
        storeName={formState.storeName || storeName}
        initialPickupAddress={formState.pickupAddress}
        onRegistered={onTcsCostCenterRegistered}
        onShowToast={onShowToast}
      />
      <InventoryRulesSection formState={formState} onChange={handleFieldChange} />
      <SellerAlertPrefs
        alertPrefs={formState.alertPrefs}
        onTogglePref={handleTogglePref}
      />

      <div className="settings-save-bar stagger-4">
        <span className="settings-save-note">
          Changes apply directly to your Trusify seller store profile and alert rules.
        </span>
        <div className="settings-save-actions">
          <button
            type="button"
            className="settings-reset-btn"
            onClick={handleReset}
            disabled={isSaving}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            className="settings-submit-btn"
            disabled={isSaving}
          >
            <Save size={15} />
            <span>{isSaving ? 'Saving Settings...' : 'Save Store Settings'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
