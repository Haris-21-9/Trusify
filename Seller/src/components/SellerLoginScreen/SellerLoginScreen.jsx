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
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  loginSellerApi,
  verifySellerEmailOtpApi,
  resendSellerEmailOtpApi,
} from '../../api/sellerApi';
import './SellerLoginScreen.css';

const resolveTerminalOrigin = (envValue, localUrl, vercelUrl) => {
  const isLocalhost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
  const clean = String(envValue || '').trim().replace(/\/+$/, '');
  if (
    clean &&
    (isLocalhost || !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(clean))
  ) {
    return clean;
  }
  return isLocalhost ? localUrl : vercelUrl;
};

export default function SellerLoginScreen({
  brandName = 'Trusify',
  brandLogoUrl = '',
  initialError = '',
  onLoginSuccess,
}) {
  const [authMethod, setAuthMethod] = useState('email'); // 'email' | 'phone'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [pendingOtp, setPendingOtp] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpBanner, setOtpBanner] = useState('');

  const loginGatewayOrigin = resolveTerminalOrigin(
    import.meta.env?.VITE_LOGIN_URL,
    'http://localhost:3003',
    'https://trusify-r9cj.vercel.app'
  );
  const customerStoreOrigin = resolveTerminalOrigin(
    import.meta.env?.VITE_CUSTOMER_URL,
    'http://localhost:3000',
    'https://trusify-customer.vercel.app'
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMsg(
        authMethod === 'phone'
          ? 'Please enter your seller phone number.'
          : 'Please enter your seller email or Vendor ID (e.g. VND-1001).'
      );
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        authMethod === 'phone'
          ? { phone: cleanId, password, portal: 'seller' }
          : { email: cleanId, password, portal: 'seller' };

      const res = await loginSellerApi(payload);

      if (res?.requiresEmailVerification && res?.tempUserId) {
        setPendingOtp({
          tempUserId: res.tempUserId,
          maskedEmail: res.maskedEmail || res.email || cleanId,
          devOtpPreview: res.devOtpPreview || '',
        });
        setOtpBanner(`Enter the 6-digit verification code sent to ${res.maskedEmail || cleanId}.`);
        return;
      }

      const role = String(res?.user?.role || '').toLowerCase();
      if (!res?.success || !res?.token) {
        setErrorMsg(res?.message || 'Unable to sign in to Seller Portal.');
        return;
      }

      if (role === 'customer') {
        setErrorMsg(
          'Access denied: Buyer accounts are strictly blocked from the Seller Portal. Please use the Customer Storefront.'
        );
        return;
      }
      if (role !== 'seller' && role !== 'admin') {
        setErrorMsg('Access denied: Only Seller accounts can access this portal.');
        return;
      }

      onLoginSuccess({ token: res.token, user: res.user });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          'Sign in failed. Please check your Seller email/Vendor ID and password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    if (!pendingOtp?.tempUserId || otpCode.trim().length < 4) {
      setErrorMsg('Please enter the verification code sent to your email.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await verifySellerEmailOtpApi({
        tempUserId: pendingOtp.tempUserId,
        otp: otpCode.trim(),
      });
      const role = String(res?.user?.role || '').toLowerCase();
      if (role === 'customer') {
        setErrorMsg(
          'Access denied: Buyer accounts are strictly blocked from the Seller Portal.'
        );
        setPendingOtp(null);
        return;
      }
      if (res?.success && res?.token) {
        onLoginSuccess({ token: res.token, user: res.user });
      } else {
        setErrorMsg(res?.message || 'OTP verification failed.');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid or expired verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingOtp?.tempUserId) return;
    setErrorMsg('');
    try {
      const res = await resendSellerEmailOtpApi({ tempUserId: pendingOtp.tempUserId });
      setOtpBanner(res?.message || 'A fresh 6-digit code has been sent.');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not resend code right now.');
    }
  };

  return (
    <div className="seller-login-shell">
      <div className="seller-login-card" role="main" aria-label="Seller Terminal Sign In">
        <div className="seller-login-header">
          <div className="seller-login-brand">
            {brandLogoUrl ? (
              <img
                src={brandLogoUrl}
                alt={brandName}
                className="seller-login-brand__img"
              />
            ) : (
              <span className="seller-login-brand__mark">
                {String(brandName || 'T').charAt(0).toUpperCase()}
              </span>
            )}
            <div>
              <span className="seller-login-brand__name">{brandName || 'Trusify'}</span>
              <span className="seller-login-brand__badge">Seller Center</span>
            </div>
          </div>

          <h1 className="seller-login-title">
            {pendingOtp ? 'Verify Seller Email' : 'Seller Sign In'}
          </h1>
          <p className="seller-login-subtitle">
            {pendingOtp
              ? otpBanner
              : 'Sign in with your verified Seller account to manage products, inventory, and orders.'}
          </p>
        </div>

        <div className="seller-login-guard">
          <ShieldCheck size={16} />
          <span>
            Seller-only terminal: Buyer accounts are strictly blocked and must shop via the Customer Storefront.
          </span>
        </div>

        {errorMsg && (
          <div className="seller-login-error" role="alert">
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {pendingOtp ? (
          <form className="seller-login-form" onSubmit={handleVerifyOtp} noValidate>
            {pendingOtp.devOtpPreview && (
              <div className="seller-login-info">
                <CheckCircle2 size={15} />
                <span>Verification code preview: {pendingOtp.devOtpPreview}</span>
              </div>
            )}

            <div className="seller-login-field">
              <label htmlFor="seller-otp-code" className="seller-login-label">
                6-Digit Email Verification Code
              </label>
              <div className="seller-login-input-wrap">
                <Lock size={16} className="seller-login-input-icon" />
                <input
                  id="seller-otp-code"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <button type="submit" className="seller-login-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="seller-login-spinner" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Open Seller Dashboard</span>
                  <ArrowRight size={17} />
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
          <>
            <div className="seller-login-tabs" role="tablist" aria-label="Sign in method">
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'email'}
                className={authMethod === 'email' ? 'is-active' : ''}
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
                className={authMethod === 'phone' ? 'is-active' : ''}
                onClick={() => {
                  setAuthMethod('phone');
                  setErrorMsg('');
                }}
              >
                <Phone size={14} />
                <span>Phone Number</span>
              </button>
            </div>

            <form className="seller-login-form" onSubmit={handleSubmit} noValidate>
              <div className="seller-login-field">
                <label htmlFor="seller-login-id" className="seller-login-label">
                  {authMethod === 'phone' ? 'Seller Phone Number' : 'Seller Email or Vendor ID'}
                </label>
                <div className="seller-login-input-wrap">
                  {authMethod === 'phone' ? (
                    <Phone size={16} className="seller-login-input-icon" />
                  ) : (
                    <Store size={16} className="seller-login-input-icon" />
                  )}
                  <input
                    id="seller-login-id"
                    type={authMethod === 'phone' ? 'tel' : 'text'}
                    placeholder={
                      authMethod === 'phone'
                        ? '+92 300 1234567'
                        : 'seller@store.pk or VND-1001'
                    }
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoComplete="username"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="seller-login-field">
                <label htmlFor="seller-login-password" className="seller-login-label">
                  Password
                </label>
                <div className="seller-login-input-wrap">
                  <Lock size={16} className="seller-login-input-icon" />
                  <input
                    id="seller-login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your seller password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="seller-login-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="seller-login-submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={17} className="seller-login-spinner" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Seller Center</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
          </>
        )}

        <div className="seller-login-footer">
          <a
            href={`${loginGatewayOrigin}/?mode=signup&role=seller`}
            className="seller-login-link seller-login-link--primary"
          >
            New Seller? Register Your Store →
          </a>
          <a href={customerStoreOrigin} className="seller-login-link">
            <span>Looking to shop as a Buyer? Open Customer Storefront</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}
