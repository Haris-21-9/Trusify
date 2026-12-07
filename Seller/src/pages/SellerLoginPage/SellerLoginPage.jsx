import { useState } from 'react';
import {
  Store,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import {
  loginSellerApi,
  verifySellerEmailOtpApi,
  resendSellerEmailOtpApi,
} from '../../api/sellerApi';
import './SellerLoginPage.css';

export default function SellerLoginPage({ branding, onLoginSuccess }) {
  const [authMethod, setAuthMethod] = useState('email');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingOtp, setPendingOtp] = useState(null);
  const [otpCode, setOtpCode] = useState('');

  const brandName = branding?.sellerSidebarBrandName || 'Trusify';
  const brandLogoUrl = String(branding?.sellerBrandLogoUrl || '').trim();
  const loginGatewayUrl = String(import.meta.env?.VITE_LOGIN_URL || '').trim();

  const finishSellerLogin = (data) => {
    const role = String(data?.user?.role || '').toLowerCase();
    if (role !== 'seller' && role !== 'admin') {
      setErrorMsg(
        'Access denied: this portal is for verified Trusify Sellers. Customers should sign in on the Customer Storefront.'
      );
      setSubmitting(false);
      return;
    }
    onLoginSuccess({ token: data.token, user: data.user });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanId = identifier.trim();
    const cleanPhone = phone.trim();

    if (authMethod === 'email' && !cleanId) {
      setErrorMsg('Please enter your seller email or Vendor ID (e.g. VND-1001).');
      return;
    }
    if (authMethod === 'phone' && cleanPhone.replace(/[^\d+]/g, '').length < 7) {
      setErrorMsg('Please enter a valid seller phone number.');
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

      const data = await loginSellerApi(payload);

      if (data?.requiresEmailVerification && data?.tempUserId) {
        setPendingOtp({
          tempUserId: data.tempUserId,
          maskedEmail: data.maskedEmail || data.email || cleanId,
        });
        setSubmitting(false);
        return;
      }

      if (!data?.success || !data?.token) {
        setErrorMsg(data?.message || 'Unable to sign in.');
        setSubmitting(false);
        return;
      }

      finishSellerLogin(data);
    } catch (err) {
      setErrorMsg(
        err?.message || 'Sign in failed. Verify your seller credentials and backend connection.'
      );
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpCode.trim().length !== 6) {
      setErrorMsg('Enter the 6-digit verification code sent to your email.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await verifySellerEmailOtpApi({
        tempUserId: pendingOtp.tempUserId,
        otp: otpCode.trim(),
      });
      if (!data?.success || !data?.token) {
        setErrorMsg(data?.message || 'Verification failed.');
        setSubmitting(false);
        return;
      }
      finishSellerLogin(data);
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid or expired verification code.');
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingOtp?.tempUserId) return;
    setErrorMsg('');
    try {
      await resendSellerEmailOtpApi({ tempUserId: pendingOtp.tempUserId });
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to resend verification email.');
    }
  };

  return (
    <div className="seller-login-shell">
      <div className="seller-login-card">
        <div className="seller-login-brand">
          {brandLogoUrl ? (
            <img src={brandLogoUrl} alt={brandName} className="seller-login-logo-img" />
          ) : (
            <span className="seller-login-logo-mark">
              {String(brandName || 'T').charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <span className="seller-login-eyebrow">
              <Store size={13} />
              Trusify Seller Portal
            </span>
            <h1 className="seller-login-title">
              {pendingOtp ? 'Verify Seller Email' : `${brandName} Seller Sign In`}
            </h1>
          </div>
        </div>

        <p className="seller-login-subtitle">
          {pendingOtp
            ? `Enter the 6-digit verification code sent to ${pendingOtp.maskedEmail} to open your store dashboard.`
            : 'Sign in with your store credentials to manage your products, incoming orders, payouts, and AI demand insights.'}
        </p>

        {!pendingOtp && (
          <div className="seller-login-tabs" role="tablist" aria-label="Seller sign-in method">
            <button
              type="button"
              role="tab"
              aria-selected={authMethod === 'email'}
              className={`seller-login-tab ${authMethod === 'email' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMethod('email');
                setErrorMsg('');
              }}
            >
              <Mail size={14} />
              <span>Email / Vendor ID</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMethod === 'phone'}
              className={`seller-login-tab ${authMethod === 'phone' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMethod('phone');
                setErrorMsg('');
              }}
            >
              <Phone size={14} />
              <span>Phone Number</span>
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="seller-login-alert" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {pendingOtp ? (
          <form className="seller-login-form" onSubmit={handleVerifyOtp}>
            <label className="seller-login-field">
              <span>6-Digit Email Code</span>
              <div className="seller-login-input-wrap">
                <KeyRound size={16} className="seller-login-input-icon" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  disabled={submitting}
                />
              </div>
            </label>

            <button type="submit" className="seller-login-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="seller-login-spinner" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Open Store Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="seller-login-otp-actions">
              <button type="button" onClick={handleResendOtp} disabled={submitting}>
                Resend Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingOtp(null);
                  setOtpCode('');
                  setErrorMsg('');
                }}
                disabled={submitting}
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : (
          <form className="seller-login-form" onSubmit={handleSubmit}>
            {authMethod === 'email' ? (
              <label className="seller-login-field">
                <span>Seller Email or Vendor ID</span>
                <div className="seller-login-input-wrap">
                  <Mail size={16} className="seller-login-input-icon" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="seller@store.pk or VND-1001"
                    autoComplete="username"
                    disabled={submitting}
                  />
                </div>
              </label>
            ) : (
              <label className="seller-login-field">
                <span>Phone Number</span>
                <div className="seller-login-input-wrap">
                  <Phone size={16} className="seller-login-input-icon" />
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

            <label className="seller-login-field">
              <span>Password</span>
              <div className="seller-login-input-wrap">
                <Lock size={16} className="seller-login-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your store password"
                  autoComplete="current-password"
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="seller-login-eye"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button type="submit" className="seller-login-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="seller-login-spinner" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Seller Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}

        {loginGatewayUrl && (
          <div className="seller-login-footer">
            <span>New seller or need sign-up?</span>
            <a href={`${loginGatewayUrl.replace(/\/+$/, '')}/?mode=signup`} target="_blank" rel="noreferrer">
              Create Seller Account →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
