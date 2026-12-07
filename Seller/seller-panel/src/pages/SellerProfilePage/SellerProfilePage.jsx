import { useState, useEffect } from 'react';
import {
  User,
  Save,
  RotateCcw,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Lock,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import './SellerProfilePage.css';

const formatSyncDate = (isoDate) => {
  if (!isoDate) return 'Synced from Admin Console';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'Synced from Admin Console';
  return dt.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function SellerProfilePage({
  storeProfile,
  isSaving = false,
  isResettingPassword = false,
  onSaveProfile,
  onResetPassword,
}) {
  const buildDraft = (profile) => ({
    name: profile?.ownerName || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    whatsappNumber: profile?.whatsappNumber || profile?.phone || '',
    storeName: profile?.storeName || '',
    categoryFocus: profile?.categoryFocus || '',
    payoutMethod: profile?.payoutMethod || 'Bank Transfer (IBFT)',
    city: profile?.address?.city || '',
    country: profile?.address?.country || 'Pakistan',
  });

  const [formState, setFormState] = useState(() => buildDraft(storeProfile));
  const [showActivePassword, setShowActivePassword] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    setFormState(buildDraft(storeProfile));
  }, [storeProfile]);

  const handleChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const handleCopy = async (value, fieldKey) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      setTimeout(() => {
        setCopiedField((current) => (current === fieldKey ? '' : current));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmitProfile = (event) => {
    event.preventDefault();
    onSaveProfile({
      name: formState.name.trim(),
      phone: formState.phone.trim(),
      whatsappNumber: formState.whatsappNumber.trim(),
      storeName: formState.storeName.trim(),
      categoryFocus: formState.categoryFocus.trim(),
      payoutMethod: formState.payoutMethod.trim(),
      address: {
        city: formState.city.trim(),
        country: formState.country.trim(),
      },
    });
  };

  const handleSubmitPasswordReset = async (event) => {
    event.preventDefault();
    const nextPass = passwordForm.newPassword.trim();
    const confirmPass = passwordForm.confirmPassword.trim();

    if (nextPass.length < 6) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password must be at least 6 characters long.',
      });
      return;
    }

    if (nextPass !== confirmPass) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password and confirmation password do not match.',
      });
      return;
    }

    setPasswordFeedback({ type: '', text: '' });
    if (!onResetPassword) return;

    const result = await onResetPassword({
      newPassword: nextPass,
      confirmPassword: confirmPass,
    });

    if (result?.success) {
      setPasswordForm({ newPassword: '', confirmPassword: '' });
      setShowActivePassword(true);
      setPasswordFeedback({
        type: 'success',
        text: 'Password updated and auto-synced with the Trusify Admin Console.',
      });
    } else if (result?.error) {
      setPasswordFeedback({
        type: 'error',
        text: result.error,
      });
    }
  };

  const vendorUserId = storeProfile.vendorUserId || 'VND-NEW';
  const activePassword = storeProfile.issuedPassword || '';
  const resetSourceLabel =
    storeProfile.passwordResetBy === 'seller'
      ? 'Reset by Seller'
      : storeProfile.passwordResetBy === 'admin'
        ? 'Provisioned by Admin'
        : 'Synced Account';

  return (
    <div className="seller-profile-page">
      {/* Top Profile Identity Hero */}
      <section className="profile-hero-card stagger-1">
        <div className="profile-hero-left">
          <div className="profile-hero-avatar" aria-hidden="true">
            {storeProfile.ownerInitials}
          </div>
          <div>
            <h2 className="profile-hero-name">{storeProfile.ownerName}</h2>
            <p className="profile-hero-meta">
              {storeProfile.storeName} ·{' '}
              <span className="profile-vnd-pill tabular-nums">{vendorUserId}</span> ·{' '}
              <span className="tabular-nums">{storeProfile.storeCode}</span>
            </p>
            <span className="profile-hero-badge">
              <ShieldCheck size={13} />
              <span>
                {String(storeProfile.storeStatus || '').toLowerCase() === 'active'
                  ? 'Verified Seller'
                  : storeProfile.storeStatus || 'New Seller'}
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Two-Column Saved Credentials & Self-Service Password Sync */}
      <section className="profile-credentials-grid stagger-2" aria-label="Account Credentials and Password Sync">
        {/* Left Column: Saved MongoDB Credentials */}
        <div className="profile-cred-card">
          <div className="profile-form-header">
            <div className="profile-form-icon">
              <KeyRound size={18} />
            </div>
            <div>
              <h3 className="profile-form-title">Saved Portal Credentials</h3>
              <p className="profile-form-subtitle">
                Live synced credentials issued from MongoDB ({resetSourceLabel})
              </p>
            </div>
          </div>

          <div className="profile-cred-rows">
            <div className="profile-cred-row">
              <span className="profile-cred-label">Vendor User ID</span>
              <div className="profile-cred-value-wrap">
                <span className="profile-vnd-pill tabular-nums">{vendorUserId}</span>
                <button
                  type="button"
                  className="profile-cred-icon-btn"
                  onClick={() => handleCopy(vendorUserId, 'vendorUserId')}
                  title="Copy Vendor User ID"
                  aria-label="Copy Vendor User ID"
                >
                  {copiedField === 'vendorUserId' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="profile-cred-row">
              <span className="profile-cred-label">Store Name</span>
              <div className="profile-cred-value-wrap">
                <strong className="profile-cred-text">{storeProfile.storeName}</strong>
              </div>
            </div>

            <div className="profile-cred-row">
              <span className="profile-cred-label">Login Email</span>
              <div className="profile-cred-value-wrap">
                <span className="profile-cred-text">{storeProfile.email || 'Not set'}</span>
                {storeProfile.email && (
                  <button
                    type="button"
                    className="profile-cred-icon-btn"
                    onClick={() => handleCopy(storeProfile.email, 'email')}
                    title="Copy login email"
                    aria-label="Copy login email"
                  >
                    {copiedField === 'email' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
            </div>

            <div className="profile-cred-row">
              <span className="profile-cred-label">Active Password</span>
              <div className="profile-cred-value-wrap">
                <code className="profile-cred-password">
                  {activePassword
                    ? showActivePassword
                      ? activePassword
                      : '••••••••••'
                    : 'Not issued yet'}
                </code>
                {activePassword && (
                  <>
                    <button
                      type="button"
                      className="profile-cred-icon-btn"
                      onClick={() => setShowActivePassword((prev) => !prev)}
                      title={showActivePassword ? 'Hide active password' : 'Show active password'}
                      aria-label={showActivePassword ? 'Hide active password' : 'Show active password'}
                    >
                      {showActivePassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      className="profile-cred-icon-btn"
                      onClick={() => handleCopy(activePassword, 'password')}
                      title="Copy active password"
                      aria-label="Copy active password"
                    >
                      {copiedField === 'password' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="profile-cred-row">
              <span className="profile-cred-label">WhatsApp 2FA</span>
              <div className="profile-cred-value-wrap">
                <span
                  className={`profile-wa-pill ${
                    storeProfile.isWhatsAppVerified ? 'is-verified' : 'is-pending'
                  }`}
                >
                  <MessageCircle size={12} />
                  <span>
                    {storeProfile.isWhatsAppVerified ? '✓ WhatsApp 2FA' : '2FA Ready'}
                  </span>
                </span>
                <span className="profile-cred-text tabular-nums">
                  {storeProfile.whatsappNumber || storeProfile.phone || 'Not set'}
                </span>
                {(storeProfile.whatsappNumber || storeProfile.phone) && (
                  <button
                    type="button"
                    className="profile-cred-icon-btn"
                    onClick={() =>
                      handleCopy(
                        storeProfile.whatsappNumber || storeProfile.phone,
                        'whatsappNumber'
                      )
                    }
                    title="Copy WhatsApp 2FA number"
                    aria-label="Copy WhatsApp 2FA number"
                  >
                    {copiedField === 'whatsappNumber' ? (
                      <Check size={14} />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="profile-cred-audit-bar">
            <span
              className={`profile-sync-pill ${
                storeProfile.passwordResetBy === 'seller' ? 'is-seller' : 'is-admin'
              }`}
            >
              <RefreshCw size={11} />
              <span>{resetSourceLabel}</span>
            </span>
            <small className="profile-sync-date tabular-nums">
              {formatSyncDate(storeProfile.passwordLastResetAt)}
            </small>
          </div>
        </div>

        {/* Right Column: Self-Service Password Reset */}
        <form className="profile-cred-card" onSubmit={handleSubmitPasswordReset}>
          <div className="profile-form-header">
            <div className="profile-form-icon">
              <Lock size={18} />
            </div>
            <div>
              <h3 className="profile-form-title">Reset Password &amp; Sync to Admin</h3>
              <p className="profile-form-subtitle">
                Updates your Seller login password and notifies Admin Vendor Management immediately
              </p>
            </div>
          </div>

          <div className="profile-reset-fields">
            <div className="profile-field">
              <label htmlFor="seller-new-password">New Password</label>
              <div className="profile-password-input-wrap">
                <input
                  id="seller-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter new password (min 6 chars)"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                  }
                  required
                />
                <button
                  type="button"
                  className="profile-password-eye-btn"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="seller-confirm-password">Confirm New Password</label>
              <div className="profile-password-input-wrap">
                <input
                  id="seller-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      confirmPassword: e.target.value,
                    }))
                  }
                  required
                />
                <button
                  type="button"
                  className="profile-password-eye-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          </div>

          {passwordFeedback.text && (
            <p className={`profile-password-feedback is-${passwordFeedback.type}`}>
              {passwordFeedback.text}
            </p>
          )}

          <div className="profile-reset-footer">
            <button
              type="submit"
              className="profile-submit-btn profile-submit-btn--full"
              disabled={isResettingPassword}
            >
              <RefreshCw size={15} className={isResettingPassword ? 'is-spinning' : ''} />
              <span>
                {isResettingPassword
                  ? 'Updating & Syncing...'
                  : 'Update Password & Sync to Admin'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Owner & Store Identity Form */}
      <form onSubmit={handleSubmitProfile} className="seller-profile-identity-form">
        <section className="profile-form-card stagger-3" aria-label="Seller Account Details">
          <div className="profile-form-header">
            <div className="profile-form-icon">
              <User size={18} />
            </div>
            <div>
              <h3 className="profile-form-title">Owner &amp; Store Identity</h3>
              <p className="profile-form-subtitle">
                Keep your contact, store display, and payout details up to date
              </p>
            </div>
          </div>

          <div className="profile-form-grid">
            <div className="profile-field">
              <label htmlFor="profile-owner-name">Full Name</label>
              <input
                id="profile-owner-name"
                type="text"
                placeholder="Enter your full name"
                value={formState.name}
                onChange={(e) => handleChange('name', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-email">Account Email</label>
              <input
                id="profile-email"
                type="email"
                value={formState.email}
                disabled
                placeholder="Signed-in account email"
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-phone">Phone Number</label>
              <input
                id="profile-phone"
                type="tel"
                placeholder="e.g. +92 300 1234567"
                value={formState.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-whatsapp-2fa">WhatsApp 2FA Number</label>
              <input
                id="profile-whatsapp-2fa"
                type="tel"
                placeholder="e.g. +92 300 1234567"
                value={formState.whatsappNumber}
                onChange={(e) => handleChange('whatsappNumber', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-store-name">Store Display Name</label>
              <input
                id="profile-store-name"
                type="text"
                placeholder="Enter your store name"
                value={formState.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-category-focus">Category Focus</label>
              <input
                id="profile-category-focus"
                type="text"
                placeholder="e.g. Electronics, Leather Goods"
                value={formState.categoryFocus}
                onChange={(e) => handleChange('categoryFocus', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-payout-method">Payout Method</label>
              <input
                id="profile-payout-method"
                type="text"
                placeholder="e.g. Bank Transfer (IBFT)"
                value={formState.payoutMethod}
                onChange={(e) => handleChange('payoutMethod', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-city">City</label>
              <input
                id="profile-city"
                type="text"
                placeholder="e.g. Lahore"
                value={formState.city}
                onChange={(e) => handleChange('city', e.target.value)}
              />
            </div>

            <div className="profile-field">
              <label htmlFor="profile-country">Country</label>
              <input
                id="profile-country"
                type="text"
                placeholder="e.g. Pakistan"
                value={formState.country}
                onChange={(e) => handleChange('country', e.target.value)}
              />
            </div>
          </div>
        </section>

        <div className="profile-save-bar stagger-3">
          <span className="profile-save-note">
            Updates reflect immediately across your Trusify Seller Workspace.
          </span>
          <div className="profile-save-actions">
            <button
              type="button"
              className="profile-reset-btn"
              onClick={() => setFormState(buildDraft(storeProfile))}
              disabled={isSaving}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
            <button
              type="submit"
              className="profile-submit-btn"
              disabled={isSaving}
            >
              <Save size={15} />
              <span>{isSaving ? 'Saving Profile...' : 'Save Profile'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
