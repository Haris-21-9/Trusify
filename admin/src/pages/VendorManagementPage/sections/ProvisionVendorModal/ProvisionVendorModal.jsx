import { useState, useEffect } from 'react';
import {
  X,
  KeyRound,
  UserPlus,
  Eye,
  EyeOff,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import './ProvisionVendorModal.css';

const createRandomVendorId = () => `VND-${Math.floor(1000 + Math.random() * 9000)}`;

const createStrongPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
  let result = 'Trusify!';
  for (let i = 0; i < 6; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
};

const STORE_STATUS_OPTIONS = [
  { value: 'Active', label: 'Approved (Active)' },
  { value: 'Pending', label: 'Pending KYC Review' },
  { value: 'Flagged', label: 'Flagged for Quality' },
  { value: 'Suspended', label: 'Suspended' },
];

export default function ProvisionVendorModal({
  isOpen,
  editingVendor,
  saving,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(editingVendor?._id);

  const [formState, setFormState] = useState({
    vendorUserId: '',
    ownerName: '',
    storeName: '',
    email: '',
    password: '',
    phone: '',
    categoryFocus: 'Electronics',
    city: 'Lahore',
    storeStatus: 'Active',
  });
  const [showPassword, setShowPassword] = useState(true);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorText('');
    if (editingVendor) {
      setFormState({
        vendorUserId:
          editingVendor.vendorUserId ||
          `VND-${String(editingVendor._id).slice(-4).toUpperCase()}`,
        ownerName: editingVendor.ownerName || editingVendor.name || '',
        storeName: editingVendor.storeName || '',
        email: editingVendor.email || '',
        password: editingVendor.issuedPassword || '',
        phone: editingVendor.phone || '',
        categoryFocus: editingVendor.categoryFocus || editingVendor.category || 'General',
        city: editingVendor.city || 'Lahore',
        storeStatus: editingVendor.storeStatus || (editingVendor.status === 'Approved' ? 'Active' : editingVendor.status) || 'Active',
      });
    } else {
      setFormState({
        vendorUserId: createRandomVendorId(),
        ownerName: '',
        storeName: '',
        email: '',
        password: createStrongPassword(),
        phone: '',
        categoryFocus: 'Electronics',
        city: 'Lahore',
        storeStatus: 'Active',
      });
    }
  }, [isOpen, editingVendor]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (errorText) setErrorText('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanedEmail = formState.email.trim();
    const cleanedPassword = formState.password.trim();

    if (!formState.ownerName.trim() || !formState.storeName.trim() || !cleanedEmail) {
      setErrorText('Owner Name, Store Display Name, and Login Email are required.');
      return;
    }

    if (!isEditing && cleanedPassword.length < 6) {
      setErrorText('Initial password must be at least 6 characters.');
      return;
    }

    if (isEditing && cleanedPassword && cleanedPassword.length < 6) {
      setErrorText('Updated password must be at least 6 characters.');
      return;
    }

    const ok = await onSubmit(
      {
        vendorUserId: formState.vendorUserId.trim().toUpperCase(),
        ownerName: formState.ownerName.trim(),
        storeName: formState.storeName.trim(),
        email: cleanedEmail,
        ...(cleanedPassword ? { password: cleanedPassword } : {}),
        phone: formState.phone.trim(),
        categoryFocus: formState.categoryFocus.trim(),
        city: formState.city.trim(),
        storeStatus: formState.storeStatus,
      },
      editingVendor?._id || null
    );

    if (!ok) {
      setErrorText('Unable to save vendor credentials. Verify email & Vendor ID uniqueness.');
    }
  };

  return (
    <div
      className="provision-modal-backdrop"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="provision-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="provision-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="provision-modal-header">
          <div className="provision-modal-title-group">
            <span className="provision-modal-icon">
              {isEditing ? <KeyRound size={18} /> : <UserPlus size={18} />}
            </span>
            <div>
              <h3 id="provision-modal-title">
                {isEditing ? 'Set Vendor Credentials' : 'Provision New Vendor'}
              </h3>
              <p>
                {isEditing
                  ? 'Update store login credentials & sync encrypted + issued password to Seller Profile'
                  : 'Create a new Seller account with bcrypt authentication & synced portal credentials'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="provision-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form className="provision-modal-form" onSubmit={handleSubmit}>
          <div className="provision-form-grid">
            <label className="provision-field">
              <span className="provision-field__label">Vendor User ID</span>
              <div className="provision-field__inline">
                <input
                  type="text"
                  className="provision-field__input tabular-nums"
                  value={formState.vendorUserId}
                  onChange={(e) =>
                    handleChange('vendorUserId', e.target.value.toUpperCase())
                  }
                  placeholder="VND-4821"
                  required
                />
                <button
                  type="button"
                  className="provision-inline-btn"
                  onClick={() => handleChange('vendorUserId', createRandomVendorId())}
                  title="Generate new VND-XXXX ID"
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </label>

            <label className="provision-field">
              <span className="provision-field__label">Store Status</span>
              <select
                className="provision-field__input"
                value={formState.storeStatus}
                onChange={(e) => handleChange('storeStatus', e.target.value)}
              >
                {STORE_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="provision-field">
              <span className="provision-field__label">Owner Full Name</span>
              <input
                type="text"
                className="provision-field__input"
                value={formState.ownerName}
                onChange={(e) => handleChange('ownerName', e.target.value)}
                placeholder="Enter owner's full name"
                required
              />
            </label>

            <label className="provision-field">
              <span className="provision-field__label">Store Display Name</span>
              <input
                type="text"
                className="provision-field__input"
                value={formState.storeName}
                onChange={(e) => handleChange('storeName', e.target.value)}
                placeholder="e.g. Nova Tech Studio"
                required
              />
            </label>

            <label className="provision-field">
              <span className="provision-field__label">Login Email</span>
              <input
                type="email"
                className="provision-field__input"
                value={formState.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="vendor@store.pk"
                required
              />
            </label>

            <label className="provision-field">
              <span className="provision-field__label">
                {isEditing ? 'Password (leave or reset)' : 'Initial Password'}
              </span>
              <div className="provision-field__inline">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="provision-field__input"
                  value={formState.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="Minimum 6 characters"
                  required={!isEditing}
                />
                <button
                  type="button"
                  className="provision-inline-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  type="button"
                  className="provision-inline-btn"
                  onClick={() => handleChange('password', createStrongPassword())}
                  title="Generate strong password"
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </label>

            <label className="provision-field">
              <span className="provision-field__label">Category Focus</span>
              <input
                type="text"
                className="provision-field__input"
                value={formState.categoryFocus}
                onChange={(e) => handleChange('categoryFocus', e.target.value)}
                placeholder="Electronics"
              />
            </label>

            <label className="provision-field">
              <span className="provision-field__label">City</span>
              <input
                type="text"
                className="provision-field__input"
                value={formState.city}
                onChange={(e) => handleChange('city', e.target.value)}
                placeholder="Lahore"
              />
            </label>
          </div>

          <div className="provision-sync-notice">
            <ShieldCheck size={15} />
            <span>
              Saving hashes the password with bcrypt for Seller login and syncs the active credential to the vendor&apos;s Seller Profile.
            </span>
          </div>

          {errorText && <p className="provision-error-text">{errorText}</p>}

          <div className="provision-modal-footer">
            <button
              type="button"
              className="provision-btn provision-btn--ghost"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="provision-btn provision-btn--primary"
              disabled={saving}
            >
              <Save size={14} />
              <span>
                {saving
                  ? 'Syncing...'
                  : isEditing
                    ? 'Save Credentials & Notify Seller'
                    : 'Create Vendor & Issue Credentials'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
