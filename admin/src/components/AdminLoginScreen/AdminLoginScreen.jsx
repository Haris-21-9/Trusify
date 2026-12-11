import { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { loginAdminApi } from '../../api/adminApi';
import './AdminLoginScreen.css';

const resolveCustomerPortalUrl = () => {
  const isLocalhost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  const envUrl = String(import.meta.env?.VITE_CUSTOMER_URL || '').trim();
  if (
    envUrl &&
    (isLocalhost || !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envUrl))
  ) {
    return envUrl.replace(/\/+$/, '');
  }
  return isLocalhost ? 'http://localhost:3000' : 'https://trusify-customer.vercel.app';
};

export default function AdminLoginScreen({
  brandName = 'Trusify',
  brandLogoUrl = '',
  initialError = '',
  onLoginSuccess,
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMsg('Please enter your Admin email or Admin ID (e.g. ADM-1001).');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your Admin password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdminApi({
        identifier: cleanId,
        email: cleanId,
        password,
        portal: 'admin',
      });

      const role = String(res?.user?.role || '').toLowerCase();
      if (!res?.success || !res?.token) {
        setErrorMsg(res?.message || 'Unable to authenticate Administrator.');
        return;
      }

      if (role !== 'admin') {
        setErrorMsg(
          role === 'customer'
            ? 'Access denied: Buyer accounts are strictly blocked from the Admin portal.'
            : 'Access denied: Only authorized Super Administrators can sign in here.'
        );
        return;
      }

      onLoginSuccess({ token: res.token, user: res.user });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          'Invalid Admin credentials. Verify ADMIN_EMAIL / ADMIN_PASSWORD or check backend connection.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card" role="main" aria-label="Super Admin Sign In">
        <div className="admin-login-header">
          <div className="admin-login-brand">
            {brandLogoUrl ? (
              <img
                src={brandLogoUrl}
                alt={brandName}
                className="admin-login-brand__img"
              />
            ) : (
              <span className="admin-login-brand__mark">
                {String(brandName || 'T').charAt(0).toUpperCase()}
              </span>
            )}
            <div>
              <span className="admin-login-brand__name">{brandName || 'Trusify'}</span>
              <span className="admin-login-brand__badge">Super Admin Command Center</span>
            </div>
          </div>

          <h1 className="admin-login-title">Administrator Sign In</h1>
          <p className="admin-login-subtitle">
            Authenticate with your Admin Email or Admin ID configured for this platform.
          </p>
        </div>

        <div className="admin-login-guard-note">
          <ShieldCheck size={16} />
          <span>
            Strict role isolation active: Buyers and Sellers are blocked from Admin access.
          </span>
        </div>

        {errorMsg && (
          <div className="admin-login-error" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit} noValidate>
          <div className="admin-login-field">
            <label htmlFor="admin-login-id" className="admin-login-label">
              Admin Email or Admin ID
            </label>
            <div className="admin-login-input-wrap">
              <Mail size={16} className="admin-login-input-icon" />
              <input
                id="admin-login-id"
                type="text"
                placeholder="admin@admin.com or ADM-1001"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                disabled={submitting}
              />
            </div>
          </div>

          <div className="admin-login-field">
            <label htmlFor="admin-login-password" className="admin-login-label">
              Admin Password
            </label>
            <div className="admin-login-input-wrap">
              <Lock size={16} className="admin-login-input-icon" />
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={submitting}
              />
              <button
                type="button"
                className="admin-login-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="admin-login-submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={17} className="admin-login-spinner" />
                <span>Verifying Admin Credentials...</span>
              </>
            ) : (
              <>
                <span>Sign In to Admin Console</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div className="admin-login-footer">
          <a
            href={resolveCustomerPortalUrl()}
            className="admin-login-store-link"
          >
            <span>Shopping as a Buyer? Go to Customer Storefront</span>
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
