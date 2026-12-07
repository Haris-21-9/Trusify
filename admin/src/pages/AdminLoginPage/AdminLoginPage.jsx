import { useState } from 'react';
import { ShieldCheck, Mail, Phone, Lock, Eye, EyeOff, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { loginAdminApi } from '../../api/adminApi';
import './AdminLoginPage.css';

export default function AdminLoginPage({ brandIdentity, onLoginSuccess }) {
  const [authMethod, setAuthMethod] = useState('email');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const brandName = brandIdentity?.platformName || 'Trusify';
  const brandLogoUrl = String(brandIdentity?.brandLogoUrl || '').trim();
  const loginGatewayUrl = String(import.meta.env?.VITE_LOGIN_URL || '').trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanId = identifier.trim();
    const cleanPhone = phone.trim();

    if (authMethod === 'email' && !cleanId) {
      setErrorMsg('Please enter your admin email or Admin ID (e.g. ADM-1001).');
      return;
    }
    if (authMethod === 'phone' && cleanPhone.replace(/[^\d+]/g, '').length < 7) {
      setErrorMsg('Please enter a valid admin phone number.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        authMethod === 'phone'
          ? { phone: cleanPhone, password }
          : { email: cleanId, password };

      const data = await loginAdminApi(payload);
      if (!data?.success || !data?.token) {
        setErrorMsg(data?.message || 'Unable to sign in.');
        setSubmitting(false);
        return;
      }

      if (String(data.user?.role || '').toLowerCase() !== 'admin') {
        setErrorMsg(
          'Access denied: this portal is restricted to Trusify Super Admins. Sellers and buyers must sign in on their respective panels.'
        );
        setSubmitting(false);
        return;
      }

      onLoginSuccess({ token: data.token, user: data.user });
    } catch (err) {
      setErrorMsg(
        err?.message || 'Sign in failed. Verify your credentials and backend connection.'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          {brandLogoUrl ? (
            <img src={brandLogoUrl} alt={brandName} className="admin-login-logo-img" />
          ) : (
            <span className="admin-login-logo-mark">
              {String(brandName || 'T').charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <span className="admin-login-eyebrow">
              <ShieldCheck size={13} />
              Super Admin Command Center
            </span>
            <h1 className="admin-login-title">{brandName} Admin Sign In</h1>
          </div>
        </div>

        <p className="admin-login-subtitle">
          Sign in with your Super Admin credentials to monitor all sellers, orders, platform commissions, and AI sentiment alerts.
        </p>

        <div className="admin-login-tabs" role="tablist" aria-label="Admin sign-in method">
          <button
            type="button"
            role="tab"
            aria-selected={authMethod === 'email'}
            className={`admin-login-tab ${authMethod === 'email' ? 'is-active' : ''}`}
            onClick={() => {
              setAuthMethod('email');
              setErrorMsg('');
            }}
          >
            <Mail size={14} />
            <span>Email / Admin ID</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMethod === 'phone'}
            className={`admin-login-tab ${authMethod === 'phone' ? 'is-active' : ''}`}
            onClick={() => {
              setAuthMethod('phone');
              setErrorMsg('');
            }}
          >
            <Phone size={14} />
            <span>Phone Number</span>
          </button>
        </div>

        {errorMsg && (
          <div className="admin-login-alert" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form className="admin-login-form" onSubmit={handleSubmit}>
          {authMethod === 'email' ? (
            <label className="admin-login-field">
              <span>Admin Email or ID</span>
              <div className="admin-login-input-wrap">
                <Mail size={16} className="admin-login-input-icon" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@trusify.pk or ADM-1001"
                  autoComplete="username"
                  disabled={submitting}
                />
              </div>
            </label>
          ) : (
            <label className="admin-login-field">
              <span>Phone Number</span>
              <div className="admin-login-input-wrap">
                <Phone size={16} className="admin-login-input-icon" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  autoComplete="tel"
                  disabled={submitting}
                />
              </div>
            </label>
          )}

          <label className="admin-login-field">
            <span>Password</span>
            <div className="admin-login-input-wrap">
              <Lock size={16} className="admin-login-input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                disabled={submitting}
              />
              <button
                type="button"
                className="admin-login-eye"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button type="submit" className="admin-login-submit" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={16} className="admin-login-spinner" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In to Admin Console</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {loginGatewayUrl && (
          <div className="admin-login-footer">
            <span>Prefer the unified gateway?</span>
            <a href={loginGatewayUrl} target="_blank" rel="noreferrer">
              Open Login Gateway →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
