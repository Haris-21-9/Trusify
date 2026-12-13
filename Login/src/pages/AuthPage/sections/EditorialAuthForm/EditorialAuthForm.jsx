import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  Lock,
  User,
  Eye,
  EyeOff,
  ShoppingBag,
  Store,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import axiosClient from '../../../../api/axiosConfig.js';
import { EmailOtpVerifyStep } from '../../../../components/EmailOtpVerifyStep/EmailOtpVerifyStep.jsx';
import './EditorialAuthForm.css';

export const EditorialAuthForm = ({
  authMode,
  initialRole = 'customer',
  onChangeMode,
  brandName = 'Trusify',
  brandLogoUrl = '',
  welcomeSubtitle,
  defaultAuthMethod = 'email',
  ctaColor = '#0F172A',
  onAuthSuccess,
}) => {
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  useEffect(() => {
    setLogoImgFailed(false);
  }, [brandLogoUrl]);

  const [authMethod, setAuthMethod] = useState(defaultAuthMethod);
  const [signupRole, setSignupRole] = useState(
    initialRole === 'seller' ? 'seller' : 'customer'
  );
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusBanner, setStatusBanner] = useState(null);
  const [pendingEmailOtp, setPendingEmailOtp] = useState(null);

  useEffect(() => {
    setAuthMethod(defaultAuthMethod === 'phone' ? 'phone' : 'email');
  }, [defaultAuthMethod]);

  const isSignup = authMode === 'signup';
  const isSellerSignup = isSignup && signupRole === 'seller';
  const showPhoneField = authMethod === 'phone' || isSellerSignup;
  const isOrangeCta = String(ctaColor).toUpperCase() === '#FF5A1F';

  const handleToggleMode = (nextMode) => {
    setFieldErrors({});
    setStatusBanner(null);
    setPendingEmailOtp(null);
    onChangeMode(nextMode);
  };

  const handleToggleMethod = (nextMethod) => {
    setFieldErrors({});
    setStatusBanner(null);
    setPendingEmailOtp(null);
    setAuthMethod(nextMethod);
  };

  const handleSelectRole = (nextRole) => {
    setSignupRole(nextRole);
    setFieldErrors((prev) => ({ ...prev, phone: '', storeName: '' }));
    setStatusBanner(null);
  };

  const validate = () => {
    const errors = {};
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (isSignup && fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name.';
    }

    if (isSignup || authMethod === 'email') {
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        errors.email = 'Please enter a valid email address.';
      }
    }

    if (authMethod === 'phone') {
      if (!cleanPhone || cleanPhone.replace(/[^\d+]/g, '').length < 7) {
        errors.phone = 'Please enter a valid phone number.';
      }
    } else if (isSellerSignup && cleanPhone && cleanPhone.replace(/\D/g, '').length < 7) {
      errors.phone = 'Please enter a valid phone number.';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusBanner(null);
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      if (isSignup) {
        const { data } = await axiosClient.post('/auth/signup/send-email-otp', {
          name: fullName.trim(),
          storeName: isSellerSignup ? storeName.trim() : '',
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
          role: signupRole,
        });

        if (data?.success && data?.tempUserId) {
          setPendingEmailOtp({
            tempUserId: data.tempUserId,
            email: data.email || email.trim().toLowerCase(),
            maskedEmail: data.maskedEmail || email.trim().toLowerCase(),
            role: data.role || signupRole,
            expiresInSeconds: data.expiresInSeconds || 600,
            cooldownSeconds: data.cooldownSeconds || 30,
            devOtpPreview: data.devOtpPreview || '',
          });
          setIsSubmitting(false);
          return;
        }

        setStatusBanner({
          type: 'error',
          text: data?.message || 'Could not send verification email.',
        });
        setIsSubmitting(false);
        return;
      }

      const loginPayload =
        authMethod === 'phone'
          ? { phone: phone.trim(), password }
          : { email: email.trim().toLowerCase(), password };

      const { data } = await axiosClient.post('/auth/login', loginPayload);

      if (data?.requiresEmailVerification && data?.tempUserId) {
        setPendingEmailOtp({
          tempUserId: data.tempUserId,
          email: data.email || email.trim().toLowerCase(),
          maskedEmail: data.maskedEmail || data.email,
          role: data.role || 'customer',
          expiresInSeconds: data.expiresInSeconds || 600,
          cooldownSeconds: data.cooldownSeconds || 30,
          devOtpPreview: data.devOtpPreview || '',
        });
        setIsSubmitting(false);
        return;
      }

      setStatusBanner({
        type: 'success',
        text: `Welcome back, ${data.user?.name || 'Member'}!`,
      });

      setTimeout(() => {
        setIsSubmitting(false);
        onAuthSuccess({
          token: data.token,
          user: data.user,
          routing: data.routing,
          rememberMe,
        });
      }, 350);
    } catch (error) {
      const serverMsg = error.response?.data?.message;
      setStatusBanner({
        type: 'error',
        text:
          serverMsg ||
          'Authentication failed. Ensure the Trusify backend server is running and try again.',
      });
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className="editorial-form-panel"
      aria-label="Trusify Authentication Form"
    >
      <div className="editorial-form-wrap">
        {/* Centered Brand Mark */}
        <div className="editorial-brand">
          <span className="editorial-brand__mark">
            {brandLogoUrl && !logoImgFailed ? (
              <img
                src={brandLogoUrl}
                alt={brandName}
                className="editorial-brand__logo-img"
                onError={() => setLogoImgFailed(true)}
              />
            ) : (
              String(brandName || 'T').charAt(0).toUpperCase()
            )}
          </span>
          <span className="editorial-brand__name">{brandName || 'Trusify'}</span>
        </div>

        {!pendingEmailOtp && (
          <header className="editorial-header">
            <p className="editorial-header__subtitle">
              {isSignup
                ? `Create your ${brandName || 'Trusify'} account to unlock verified sellers & tracking.`
                : welcomeSubtitle}
            </p>
          </header>
        )}

        {pendingEmailOtp ? (
          <>
            {statusBanner && (
              <div
                className={`editorial-banner editorial-banner--${statusBanner.type}`}
                role="status"
                aria-live="polite"
              >
                {statusBanner.type === 'error' ? (
                  <AlertCircle size={15} className="editorial-banner__icon" />
                ) : (
                  <CheckCircle2 size={15} className="editorial-banner__icon" />
                )}
                <span>{statusBanner.text}</span>
              </div>
            )}

            <EmailOtpVerifyStep
              tempUserId={pendingEmailOtp.tempUserId}
              email={pendingEmailOtp.email}
              maskedEmail={pendingEmailOtp.maskedEmail}
              initialExpirySeconds={pendingEmailOtp.expiresInSeconds}
              initialCooldownSeconds={pendingEmailOtp.cooldownSeconds}
              devOtpPreview={pendingEmailOtp.devOtpPreview}
              isOrangeCta={isOrangeCta}
              actionLabel={
                pendingEmailOtp.role === 'seller'
                  ? 'Verify & Go to Vendor Dashboard'
                  : 'Verify & Enter Trusify'
              }
              backLabel={isSignup ? 'Edit Details' : 'Back to Sign In'}
              onBack={() => {
                setPendingEmailOtp(null);
                setStatusBanner(null);
              }}
              onVerified={({ token, user, routing }) => {
                setPendingEmailOtp(null);
                setStatusBanner({
                  type: 'success',
                  text:
                    user?.role === 'seller'
                      ? 'Email verified! Redirecting to Vendor Dashboard...'
                      : 'Email verified! Redirecting to Trusify...',
                });
                setTimeout(() => {
                  onAuthSuccess({
                    token,
                    user,
                    routing,
                    rememberMe,
                  });
                }, 350);
              }}
            />
          </>
        ) : (
          <>
            {/* Segmented Login Method Switcher: Email | Phone number */}
            <div
              className={`editorial-method-switch ${
                authMethod === 'phone'
                  ? 'editorial-method-switch--phone'
                  : 'editorial-method-switch--email'
              }`}
              role="tablist"
              aria-label="Login method"
            >
              <span className="editorial-method-switch__glider" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'email'}
                className={`editorial-method-switch__btn ${
                  authMethod === 'email' ? 'is-active' : ''
                }`}
                onClick={() => handleToggleMethod('email')}
              >
                Email
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMethod === 'phone'}
                className={`editorial-method-switch__btn ${
                  authMethod === 'phone' ? 'is-active' : ''
                }`}
                onClick={() => handleToggleMethod('phone')}
              >
                Phone number
              </button>
            </div>

            {/* Sign-Up Role Pills: Customer | Seller */}
            {isSignup && (
              <div className="editorial-role-row" role="radiogroup" aria-label="Account role">
                <button
                  type="button"
                  role="radio"
                  aria-checked={signupRole === 'customer'}
                  className={`editorial-role-pill ${
                    signupRole === 'customer' ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectRole('customer')}
                >
                  <ShoppingBag size={14} />
                  <span>Customer</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={signupRole === 'seller'}
                  className={`editorial-role-pill ${
                    signupRole === 'seller' ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectRole('seller')}
                >
                  <Store size={14} />
                  <span>Seller</span>
                </button>
              </div>
            )}

            {statusBanner && (
              <div
                className={`editorial-banner editorial-banner--${statusBanner.type}`}
                role="status"
                aria-live="polite"
              >
                {statusBanner.type === 'error' ? (
                  <AlertCircle size={15} className="editorial-banner__icon" />
                ) : (
                  <CheckCircle2 size={15} className="editorial-banner__icon" />
                )}
                <span>{statusBanner.text}</span>
              </div>
            )}

            <form className="editorial-form" onSubmit={handleSubmit} noValidate>
              {isSignup && (
                <div className="editorial-field">
                  <label htmlFor="editorial-fullname" className="editorial-field__label">
                    Full Name
                  </label>
                  <div
                    className={`editorial-input ${
                      fieldErrors.fullName ? 'is-error' : ''
                    }`}
                  >
                    <User size={16} className="editorial-input__icon" />
                    <input
                      id="editorial-fullname"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) {
                          setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                        }
                      }}
                      autoComplete="name"
                    />
                  </div>
                  {fieldErrors.fullName && (
                    <span className="editorial-field__error">{fieldErrors.fullName}</span>
                  )}
                </div>
              )}

              {isSellerSignup && (
                <div className="editorial-field">
                  <label htmlFor="editorial-storename" className="editorial-field__label">
                    Store Name
                  </label>
                  <div className="editorial-input">
                    <Store size={16} className="editorial-input__icon" />
                    <input
                      id="editorial-storename"
                      type="text"
                      placeholder="e.g. AudioPeak Official"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      autoComplete="organization"
                    />
                  </div>
                </div>
              )}

              {(isSignup || authMethod === 'email') && (
                <div className="editorial-field">
                  <label htmlFor="editorial-email" className="editorial-field__label">
                    Email
                  </label>
                  <div
                    className={`editorial-input ${fieldErrors.email ? 'is-error' : ''}`}
                  >
                    <Mail size={16} className="editorial-input__icon" />
                    <input
                      id="editorial-email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: '' }));
                        }
                      }}
                      autoComplete="email"
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="editorial-field__error">{fieldErrors.email}</span>
                  )}
                </div>
              )}

              {showPhoneField && (
                <div className="editorial-field">
                  <label htmlFor="editorial-phone" className="editorial-field__label">
                    {isSellerSignup ? 'Phone No.' : 'Phone number'}
                  </label>
                  <div
                    className={`editorial-input ${fieldErrors.phone ? 'is-error' : ''}`}
                  >
                    <Phone size={16} className="editorial-input__icon" />
                    <input
                      id="editorial-phone"
                      type="tel"
                      placeholder="+92 301 9988776"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) {
                          setFieldErrors((prev) => ({ ...prev, phone: '' }));
                        }
                      }}
                      autoComplete="tel"
                    />
                  </div>
                  {fieldErrors.phone && (
                    <span className="editorial-field__error">{fieldErrors.phone}</span>
                  )}
                </div>
              )}

              <div className="editorial-field">
                <label htmlFor="editorial-password" className="editorial-field__label">
                  Password
                </label>
                <div
                  className={`editorial-input ${
                    fieldErrors.password ? 'is-error' : ''
                  }`}
                >
                  <Lock size={16} className="editorial-input__icon" />
                  <input
                    id="editorial-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={isSignup ? 'Create password (6+ chars)' : 'Enter your password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }
                    }}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="editorial-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <span className="editorial-field__error">{fieldErrors.password}</span>
                )}
              </div>

              <div className="editorial-action-row">
                <label className="editorial-remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span className="editorial-remember__box" aria-hidden="true" />
                  <span className="editorial-remember__text">Remember me</span>
                </label>

                <button
                  type="button"
                  className="editorial-forgot-btn"
                  onClick={() =>
                    setStatusBanner({
                      type: 'success',
                      text: 'Password reset instructions can be sent to your verified email.',
                    })
                  }
                >
                  Forget password?
                </button>
              </div>

              <button
                type="submit"
                className={`editorial-cta ${
                  isOrangeCta ? 'editorial-cta--orange' : 'editorial-cta--slate'
                }`}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={17} className="editorial-cta__spinner" />
                    <span>{isSignup ? 'Sending Verification OTP...' : 'Signing In...'}</span>
                  </>
                ) : (
                  <span>{isSignup ? 'Create Account' : 'Sign In'}</span>
                )}
              </button>
            </form>
          </>
        )}

        <footer className="editorial-footer">
          <p className="editorial-footer__switch">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              className="editorial-footer__link"
              onClick={() => handleToggleMode(isSignup ? 'login' : 'signup')}
            >
              {isSignup ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
          <p className="editorial-footer__legal">
            By continuing, you agree to Terms of Service and Privacy Policy.
          </p>
        </footer>
      </div>
    </section>
  );
};
