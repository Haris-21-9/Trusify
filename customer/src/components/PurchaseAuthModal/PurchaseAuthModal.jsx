import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  ShoppingBag,
  Mail,
  Lock,
  User,
  MessageCircle,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  Zap,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig.js';
import { EmailOtpVerifyStep } from '../EmailOtpVerifyStep/EmailOtpVerifyStep.jsx';
import { formatPKR } from '../../utils/formatters.js';
import './PurchaseAuthModal.css';

const MODE_LABELS = {
  buy_now: 'Buy Now',
  add_to_cart: 'Add to Cart',
  checkout: 'Checkout',
  review: 'Write Review',
  auth_login: 'Buyer Sign In',
  auth_signup: 'Buyer Sign Up',
  account_login: 'My Account',
  buyer_hub: 'Buyer Hub',
};

export const PurchaseAuthModal = ({
  isOpen,
  initialTab = 'login',
  pendingAction = null,
  onClose,
  onAuthSuccess,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [showPassword, setShowPassword] = useState(false);

  // Sign In state
  const [loginIdentity, setLoginIdentity] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign Up + WhatsApp 2FA state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // OTP handoff state
  const [otpSession, setOtpSession] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setStep('credentials');
    setErrorMsg('');
    setOtpSession(null);
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actionMode = pendingAction?.mode || 'auth_login';
  const actionBadgeText = MODE_LABELS[actionMode] || 'Continue';
  const pendingProduct = pendingAction?.product || null;
  const pendingQty = pendingAction?.quantity || 1;
  const otpActionLabel =
    actionMode === 'buy_now' || actionMode === 'checkout'
      ? 'Continue to Checkout'
      : actionMode === 'review'
        ? 'Continue to Product Review'
        : actionMode === 'add_to_cart'
          ? 'Add Item to Cart'
          : 'Verify & Continue Shopping';

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    setStep('credentials');
    setErrorMsg('');
  };

  const handleSignInSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const cleanId = loginIdentity.trim();
    if (!cleanId) {
      setErrorMsg('Please enter your email address or WhatsApp number.');
      return;
    }
    if (!loginPassword || loginPassword.length < 5) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const looksLikeEmail = cleanId.includes('@');
      const payload = looksLikeEmail
        ? { email: cleanId.toLowerCase(), password: loginPassword }
        : { phone: cleanId, password: loginPassword };

      const { data } = await axiosClient.post('/auth/login', payload);
      if (data?.requiresEmailVerification && data?.tempUserId) {
        setOtpSession({
          tempUserId: data.tempUserId,
          email: data.email || cleanId.toLowerCase(),
          maskedEmail: data.maskedEmail || data.email,
          expiresInSeconds: data.expiresInSeconds || 600,
          cooldownSeconds: data.cooldownSeconds || 30,
          devOtpPreview: data.devOtpPreview || '',
        });
        setStep('otp');
        return;
      }

      if (data?.success && data?.token) {
        onAuthSuccess({
          token: data.token,
          user: data.user,
          routing: data.routing,
        });
      } else {
        setErrorMsg(data?.message || 'Unable to sign in.');
      }
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
          error.message ||
          'Invalid credentials. Please check and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUpEmailSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!signupPassword || signupPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data } = await axiosClient.post('/auth/signup/send-email-otp', {
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: whatsappNumber.trim(),
        password: signupPassword,
        role: 'customer',
      });

      if (data?.success && data?.tempUserId) {
        setOtpSession({
          tempUserId: data.tempUserId,
          email: data.email || email.trim().toLowerCase(),
          maskedEmail: data.maskedEmail || email.trim().toLowerCase(),
          expiresInSeconds: data.expiresInSeconds || 600,
          cooldownSeconds: data.cooldownSeconds || 30,
          devOtpPreview: data.devOtpPreview || '',
        });
        setStep('otp');
      } else {
        setErrorMsg(data?.message || 'Failed to send verification email.');
      }
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
          error.message ||
          'Registration failed. Please verify your details.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="purchase-auth-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-auth-heading"
    >
      <div className="purchase-auth-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="purchase-auth-modal__close"
          onClick={onClose}
          aria-label="Close sign in popup"
        >
          <X size={18} />
        </button>

        <div className="purchase-auth-modal__header">
          <div className="purchase-auth-modal__brand-row">
            <span className="purchase-auth-modal__logo-mark">T</span>
            <span className="purchase-auth-modal__brand-name">Trusify Buyer Gate</span>
            <span className="purchase-auth-modal__escrow-pill">
              <ShieldCheck size={13} />
              <span>Email Verified</span>
            </span>
          </div>

          <h2 id="purchase-auth-heading" className="purchase-auth-modal__title">
            {step === 'otp'
              ? 'Verify Email to Unlock Order'
              : activeTab === 'signup'
              ? 'Create Verified Buyer Account'
              : 'Sign In to Complete Purchase'}
          </h2>
          <p className="purchase-auth-modal__subtitle">
            {step === 'otp'
              ? 'Your item is reserved — enter the 6-digit email OTP to continue right where you left off.'
              : 'Guest browsing is always open. One-time email verification keeps every Trusify order protected.'}
          </p>
        </div>

        {pendingProduct && (
          <div className="purchase-auth-pending">
            <div className="purchase-auth-pending__thumb-wrap">
              {pendingProduct.image ? (
                <img
                  src={pendingProduct.image}
                  alt={pendingProduct.title}
                  className="purchase-auth-pending__thumb"
                />
              ) : (
                <ShoppingBag size={18} className="purchase-auth-pending__icon" />
              )}
            </div>
            <div className="purchase-auth-pending__info">
              <span className="purchase-auth-pending__action-pill">
                <Zap size={11} />
                <span>
                  {actionBadgeText} · Qty {pendingQty}
                </span>
              </span>
              <strong className="purchase-auth-pending__title">
                {pendingProduct.title}
              </strong>
            </div>
            <span className="purchase-auth-pending__price">
              {formatPKR(Number(pendingProduct.price || 0) * pendingQty)}
            </span>
          </div>
        )}

        {step === 'credentials' && (
          <div className="purchase-auth-tabs" role="tablist" aria-label="Buyer authentication">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'login'}
              className={`purchase-auth-tab ${
                activeTab === 'login' ? 'purchase-auth-tab--active' : ''
              }`}
              onClick={() => handleSwitchTab('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'signup'}
              className={`purchase-auth-tab ${
                activeTab === 'signup' ? 'purchase-auth-tab--active' : ''
              }`}
              onClick={() => handleSwitchTab('signup')}
            >
              Sign Up (Email OTP)
            </button>
          </div>
        )}

        {step === 'otp' && otpSession ? (
          <EmailOtpVerifyStep
            tempUserId={otpSession.tempUserId || ''}
            email={otpSession.email || ''}
            maskedEmail={otpSession.maskedEmail || ''}
            initialExpirySeconds={otpSession.expiresInSeconds}
            initialCooldownSeconds={otpSession.cooldownSeconds}
            devOtpPreview={otpSession.devOtpPreview || ''}
            actionLabel={otpActionLabel}
            backLabel="Edit Details"
            onBack={() => {
              setStep('credentials');
              setErrorMsg('');
            }}
            onVerified={onAuthSuccess}
          />
        ) : activeTab === 'login' ? (
          <form className="purchase-auth-form" onSubmit={handleSignInSubmit} noValidate>
            <label className="purchase-auth-field">
              <span>Email or Phone Number</span>
              <div className="purchase-auth-input-wrap">
                <Mail size={16} className="purchase-auth-input-icon" />
                <input
                  type="text"
                  placeholder="buyer@example.com or +92 300 1234567"
                  value={loginIdentity}
                  onChange={(e) => setLoginIdentity(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="purchase-auth-field">
              <span>Password</span>
              <div className="purchase-auth-input-wrap">
                <Lock size={16} className="purchase-auth-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="purchase-auth-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            {errorMsg && (
              <div className="purchase-auth-error" role="alert">
                <AlertCircle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="purchase-auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="purchase-auth-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In &amp; {actionBadgeText}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form className="purchase-auth-form" onSubmit={handleSignUpEmailSubmit} noValidate>
            <label className="purchase-auth-field">
              <span>Full Name</span>
              <div className="purchase-auth-input-wrap">
                <User size={16} className="purchase-auth-input-icon" />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            </label>

            <label className="purchase-auth-field">
              <span>Email Address</span>
              <div className="purchase-auth-input-wrap">
                <Mail size={16} className="purchase-auth-input-icon" />
                <input
                  type="email"
                  placeholder="ayesha@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="purchase-auth-field">
              <span>Phone Number (optional)</span>
              <div className="purchase-auth-input-wrap">
                <MessageCircle size={16} className="purchase-auth-input-icon purchase-auth-input-icon--wa" />
                <input
                  type="tel"
                  placeholder="+92 300 1234567"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  autoComplete="tel"
                />
              </div>
            </label>

            <label className="purchase-auth-field">
              <span>Create Password</span>
              <div className="purchase-auth-input-wrap">
                <Lock size={16} className="purchase-auth-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="purchase-auth-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            {errorMsg && (
              <div className="purchase-auth-error" role="alert">
                <AlertCircle size={15} />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="purchase-auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="purchase-auth-spin" />
                  <span>Sending Email OTP...</span>
                </>
              ) : (
                <>
                  <Mail size={16} />
                  <span>Send Email Verification OTP</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
