import { useState, useEffect, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  Briefcase,
  Lock,
  ShieldCheck,
  Save,
  RotateCcw,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  RefreshCw,
  ImagePlus,
  Link2,
  Trash2,
} from 'lucide-react';
import { getInitials } from '../../utils/formatters';
import './EditProfilePage.css';

const createRandomAdminId = () => `ADM-${Math.floor(1000 + Math.random() * 9000)}`;

const readAvatarFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (file.type === 'image/svg+xml' || rawDataUrl.length <= 160000) {
        resolve(rawDataUrl);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });

const formatResetDate = (isoDate) => {
  if (!isoDate) return 'Synced with MongoDB';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'Synced with MongoDB';
  return dt.toLocaleString('en-PK', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function EditProfilePage({
  adminProfile,
  saving,
  onSaveProfile,
}) {
  const fileInputRef = useRef(null);

  const [formState, setFormState] = useState({
    name: adminProfile?.name || 'Admin',
    adminUserId: adminProfile?.adminUserId || 'ADM-1001',
    tagline: adminProfile?.tagline || adminProfile?.role || 'Platform Administrator',
    email: adminProfile?.email || '',
    phone: adminProfile?.phone || '',
    avatarUrl: adminProfile?.avatarUrl || '',
  });
  const [passwordDraft, setPasswordDraft] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showActivePassword, setShowActivePassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [avatarError, setAvatarError] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState({ type: '', text: '' });
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    setFormState({
      name: adminProfile?.name || 'Admin',
      adminUserId: adminProfile?.adminUserId || 'ADM-1001',
      tagline: adminProfile?.tagline || adminProfile?.role || 'Platform Administrator',
      email: adminProfile?.email || '',
      phone: adminProfile?.phone || '',
      avatarUrl: adminProfile?.avatarUrl || '',
    });
    setAvatarError(false);
    setIsDirty(false);
  }, [adminProfile]);

  const handleFieldChange = (field, value) => {
    if (field === 'avatarUrl') setAvatarError(false);
    setFormState((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handlePasswordChange = (field, value) => {
    setPasswordFeedback({ type: '', text: '' });
    setPasswordDraft((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleCopy = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      setTimeout(() => {
        setCopiedField((cur) => (cur === key ? '' : cur));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleUploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const dataUrl = await readAvatarFileAsDataUrl(file);
      handleFieldChange('avatarUrl', dataUrl);
    } catch {
      // Ignore file read errors
    }
  };

  const handleReset = () => {
    setFormState({
      name: adminProfile?.name || 'Admin',
      adminUserId: adminProfile?.adminUserId || 'ADM-1001',
      tagline: adminProfile?.tagline || adminProfile?.role || 'Platform Administrator',
      email: adminProfile?.email || '',
      phone: adminProfile?.phone || '',
      avatarUrl: adminProfile?.avatarUrl || '',
    });
    setPasswordDraft({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setPasswordFeedback({ type: '', text: '' });
    setAvatarError(false);
    setIsDirty(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newPass = passwordDraft.newPassword.trim();
    const confirmPass = passwordDraft.confirmPassword.trim();

    if (newPass && newPass.length < 5) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password must be at least 5 characters long.',
      });
      return;
    }

    if (newPass && confirmPass !== newPass) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password and confirmation password do not match.',
      });
      return;
    }

    const payload = {
      name: formState.name.trim(),
      adminUserId: formState.adminUserId.trim().toUpperCase(),
      tagline: formState.tagline.trim(),
      email: formState.email.trim(),
      phone: formState.phone.trim(),
      avatarUrl: String(formState.avatarUrl || '').trim(),
      ...(newPass
        ? {
            currentPassword: passwordDraft.currentPassword.trim(),
            newPassword: newPass,
            confirmPassword: confirmPass,
          }
        : {}),
    };

    const ok = await onSaveProfile(payload);
    if (ok) {
      if (newPass) {
        setPasswordFeedback({
          type: 'success',
          text: 'Admin password updated and synced to your credentials.',
        });
        setShowActivePassword(true);
      }
      setPasswordDraft({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsDirty(false);
    }
  };

  const handleQuickResetPassword = async () => {
    const newPass = passwordDraft.newPassword.trim();
    const confirmPass = passwordDraft.confirmPassword.trim();

    if (newPass.length < 5) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password must be at least 5 characters.',
      });
      return;
    }
    if (confirmPass !== newPass) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password and confirmation password do not match.',
      });
      return;
    }

    const ok = await onSaveProfile({
      name: formState.name.trim(),
      adminUserId: formState.adminUserId.trim().toUpperCase(),
      tagline: formState.tagline.trim(),
      email: formState.email.trim(),
      phone: formState.phone.trim(),
      avatarUrl: String(formState.avatarUrl || '').trim(),
      currentPassword: passwordDraft.currentPassword.trim(),
      newPassword: newPass,
      confirmPassword: confirmPass,
    });

    if (ok) {
      setPasswordDraft({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowActivePassword(true);
      setPasswordFeedback({
        type: 'success',
        text: 'Admin password reset and synced cleanly.',
      });
      setIsDirty(false);
    }
  };

  const activePass = adminProfile?.issuedPassword || '';
  const hasAvatarImg = Boolean(String(formState.avatarUrl || '').trim()) && !avatarError;

  return (
    <form className="edit-profile-page" onSubmit={handleSubmit}>
      {/* Top Identity Header */}
      <section className="edit-profile-page__header-card">
        <div className="edit-profile-page__identity">
          <div className="edit-profile-page__avatar">
            {hasAvatarImg ? (
              <img
                src={formState.avatarUrl}
                alt={formState.name || 'Admin'}
                className="edit-profile-page__avatar-img"
                onError={() => setAvatarError(true)}
              />
            ) : (
              getInitials(formState.name, 'AD')
            )}
          </div>
          <div>
            <div className="edit-profile-page__name-row">
              <h2>{formState.name || 'Admin'}</h2>
              <span className="edit-profile-page__id-pill tabular-nums">
                {formState.adminUserId || 'ADM-1001'}
              </span>
              <span className="edit-profile-page__role-pill">
                <ShieldCheck size={12} />
                {adminProfile?.role || 'Super Admin'}
              </span>
            </div>
            <p>
              {formState.email || 'Update your Super Admin avatar, User ID, contact details & password'}
            </p>
          </div>
        </div>

        <div className="edit-profile-page__actions">
          <button
            type="button"
            className="edit-profile-page__btn edit-profile-page__btn--ghost"
            onClick={handleReset}
            disabled={!isDirty || saving}
          >
            <RotateCcw size={14} />
            Discard
          </button>
          <button
            type="submit"
            className="edit-profile-page__btn edit-profile-page__btn--primary"
            disabled={saving}
          >
            <Save size={15} />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </section>

      {/* Profile Image Upload & URL Section */}
      <section className="edit-profile-page__section-card">
        <div className="edit-profile-page__section-head">
          <div className="edit-profile-page__title-row">
            <ImagePlus size={17} className="edit-profile-page__icon" />
            <h3>Profile Image &amp; Avatar</h3>
          </div>
          <p>
            Upload a profile picture from your device or paste an image URL — updates Sidebar, Navbar circle, and Profile page immediately
          </p>
        </div>

        <div className="admin-avatar-uploader-grid">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="admin-avatar-file-hidden"
            onChange={handleUploadAvatar}
            aria-label="Upload admin profile image"
          />

          <div
            role="button"
            tabIndex={0}
            className="admin-avatar-dropzone"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <div className="admin-avatar-dropzone__thumb">
              {hasAvatarImg ? (
                <img
                  src={formState.avatarUrl}
                  alt="Admin profile preview"
                  className="edit-profile-page__avatar-img"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <ImagePlus size={22} className="edit-profile-page__icon" />
              )}
            </div>
            <div className="admin-avatar-dropzone__copy">
              <strong>
                {hasAvatarImg
                  ? 'Click to change profile photo from device'
                  : 'Click to upload profile photo from device'}
              </strong>
              <span>Supports PNG, JPG, SVG, or WebP</span>
            </div>
            {formState.avatarUrl && (
              <button
                type="button"
                className="admin-avatar-remove-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFieldChange('avatarUrl', '');
                }}
              >
                <Trash2 size={13} />
                <span>Remove</span>
              </button>
            )}
          </div>

          <label className="edit-profile-field">
            <span className="edit-profile-field__label">
              <Link2 size={13} /> Or Paste Profile Image URL
            </span>
            <input
              type="url"
              className="edit-profile-field__input"
              value={formState.avatarUrl}
              onChange={(e) => handleFieldChange('avatarUrl', e.target.value)}
              placeholder="https://example.com/admin-avatar.png"
            />
          </label>
        </div>
      </section>

      {/* Two-Column Admin User ID & Password Reset Section */}
      <div className="admin-credentials-two-col">
        {/* Left: Saved Admin Credentials */}
        <section className="edit-profile-page__section-card">
          <div className="edit-profile-page__section-head">
            <div className="edit-profile-page__title-row">
              <KeyRound size={17} className="edit-profile-page__icon" />
              <h3>Admin User ID &amp; Active Credentials</h3>
            </div>
            <p>Your unique Super Admin User ID, login email, and saved password</p>
          </div>

          <div className="admin-cred-list">
            <div className="admin-cred-row">
              <span className="admin-cred-label">Admin User ID</span>
              <div className="admin-cred-right">
                <span className="edit-profile-page__id-pill tabular-nums">
                  {formState.adminUserId || 'ADM-1001'}
                </span>
                <button
                  type="button"
                  className="admin-cred-icon-btn"
                  onClick={() => handleCopy(formState.adminUserId, 'adminUserId')}
                  title="Copy Admin User ID"
                >
                  {copiedField === 'adminUserId' ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
            </div>

            <div className="admin-cred-row">
              <span className="admin-cred-label">Login Email</span>
              <div className="admin-cred-right">
                <strong className="admin-cred-val">{formState.email || 'Not set'}</strong>
                {formState.email && (
                  <button
                    type="button"
                    className="admin-cred-icon-btn"
                    onClick={() => handleCopy(formState.email, 'email')}
                    title="Copy email"
                  >
                    {copiedField === 'email' ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                )}
              </div>
            </div>

            <div className="admin-cred-row">
              <span className="admin-cred-label">Active Password</span>
              <div className="admin-cred-right">
                <code className="admin-cred-code">
                  {activePass
                    ? showActivePassword
                      ? activePass
                      : '••••••••••'
                    : 'Use Reset form →'}
                </code>
                {activePass && (
                  <>
                    <button
                      type="button"
                      className="admin-cred-icon-btn"
                      onClick={() => setShowActivePassword((prev) => !prev)}
                      title={showActivePassword ? 'Hide password' : 'Show password'}
                    >
                      {showActivePassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      className="admin-cred-icon-btn"
                      onClick={() => handleCopy(activePass, 'password')}
                      title="Copy active password"
                    >
                      {copiedField === 'password' ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="admin-cred-footer">
            <span>Last Password Reset:</span>
            <small className="tabular-nums">
              {formatResetDate(adminProfile?.passwordLastResetAt)}
            </small>
          </div>
        </section>

        {/* Right: Reset Password */}
        <section className="edit-profile-page__section-card">
          <div className="edit-profile-page__section-head">
            <div className="edit-profile-page__title-row">
              <Lock size={17} className="edit-profile-page__icon" />
              <h3>Reset Admin Password</h3>
            </div>
            <p>Set a new password (hashes for login and updates your active record)</p>
          </div>

          <div className="admin-reset-stack">
            <label className="edit-profile-field">
              <span className="edit-profile-field__label">
                <Lock size={13} /> Current Password (optional)
              </span>
              <input
                type="password"
                autoComplete="current-password"
                className="edit-profile-field__input"
                value={passwordDraft.currentPassword}
                onChange={(e) =>
                  handlePasswordChange('currentPassword', e.target.value)
                }
                placeholder="Enter current password if verifying"
              />
            </label>

            <label className="edit-profile-field">
              <span className="edit-profile-field__label">
                <Lock size={13} /> New Password
              </span>
              <div className="admin-pass-input-wrap">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="edit-profile-field__input"
                  value={passwordDraft.newPassword}
                  onChange={(e) =>
                    handlePasswordChange('newPassword', e.target.value)
                  }
                  placeholder="Minimum 5 characters"
                />
                <button
                  type="button"
                  className="admin-pass-eye-btn"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                >
                  {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </label>

            <label className="edit-profile-field">
              <span className="edit-profile-field__label">
                <Lock size={13} /> Confirm New Password
              </span>
              <div className="admin-pass-input-wrap">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="edit-profile-field__input"
                  value={passwordDraft.confirmPassword}
                  onChange={(e) =>
                    handlePasswordChange('confirmPassword', e.target.value)
                  }
                  placeholder="Re-enter new password"
                />
                <button
                  type="button"
                  className="admin-pass-eye-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </label>

            {passwordFeedback.text && (
              <p className={`admin-pass-feedback is-${passwordFeedback.type}`}>
                {passwordFeedback.text}
              </p>
            )}

            <button
              type="button"
              className="edit-profile-page__btn edit-profile-page__btn--primary admin-reset-btn-full"
              onClick={handleQuickResetPassword}
              disabled={saving || !passwordDraft.newPassword.trim()}
            >
              <RefreshCw size={14} />
              <span>{saving ? 'Resetting...' : 'Reset Admin Password'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Account Details */}
      <section className="edit-profile-page__section-card">
        <div className="edit-profile-page__section-head">
          <div className="edit-profile-page__title-row">
            <User size={17} className="edit-profile-page__icon" />
            <h3>Account Details</h3>
          </div>
          <p>Manage your display name, Admin User ID, login email, contact number, and tagline</p>
        </div>

        <div className="edit-profile-page__grid">
          <label className="edit-profile-field">
            <span className="edit-profile-field__label">
              <User size={13} /> Full Name
            </span>
            <input
              type="text"
              className="edit-profile-field__input"
              value={formState.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="Admin name"
              required
            />
          </label>

          <label className="edit-profile-field">
            <span className="edit-profile-field__label">
              <KeyRound size={13} /> Admin User ID
            </span>
            <div className="admin-pass-input-wrap">
              <input
                type="text"
                className="edit-profile-field__input tabular-nums"
                value={formState.adminUserId}
                onChange={(e) =>
                  handleFieldChange('adminUserId', e.target.value.toUpperCase())
                }
                placeholder="ADM-1001"
              />
              <button
                type="button"
                className="admin-pass-eye-btn"
                onClick={() => handleFieldChange('adminUserId', createRandomAdminId())}
                title="Generate new ADM-XXXX ID"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </label>

          <label className="edit-profile-field">
            <span className="edit-profile-field__label">
              <Mail size={13} /> Email Address
            </span>
            <input
              type="email"
              className="edit-profile-field__input"
              value={formState.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              placeholder="admin@trusify.pk"
            />
          </label>

          <label className="edit-profile-field">
            <span className="edit-profile-field__label">
              <Phone size={13} /> Phone Number
            </span>
            <input
              type="tel"
              className="edit-profile-field__input"
              value={formState.phone}
              onChange={(e) => handleFieldChange('phone', e.target.value)}
              placeholder="+92 300 0000000"
            />
          </label>

          <label className="edit-profile-field edit-profile-field--full">
            <span className="edit-profile-field__label">
              <Briefcase size={13} /> Role / Tagline
            </span>
            <input
              type="text"
              className="edit-profile-field__input"
              value={formState.tagline}
              onChange={(e) => handleFieldChange('tagline', e.target.value)}
              placeholder="Platform Administrator"
            />
          </label>
        </div>
      </section>
    </form>
  );
}
