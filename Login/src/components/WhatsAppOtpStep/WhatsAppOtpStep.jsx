import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageCircle,
  ShieldCheck,
  Clock,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig.js';
import './WhatsAppOtpStep.css';

const OTP_LENGTH = 6;

const formatMmSs = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const WhatsAppOtpStep = ({
  mode = 'buyer-signup', // 'buyer-signup' | 'login-2fa'
  tempUserId = '',
  tempSessionToken = '',
  maskedPhone = '',
  initialExpirySeconds = 300,
  initialCooldownSeconds = mode === 'login-2fa' ? 30 : 45,
  devOtpPreview = '',
  actionLabel = 'Continue',
  backLabel = mode === 'login-2fa' ? 'Back to Sign In' : 'Edit Number',
  onBack,
  onVerified,
}) => {
  const isLogin2FA = mode === 'login-2fa';
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [expiryLeft, setExpiryLeft] = useState(initialExpirySeconds);
  const [resendCooldown, setResendCooldown] = useState(initialCooldownSeconds);
  const [liveDevPreview, setLiveDevPreview] = useState(devOtpPreview);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const inputRefs = useRef([]);

  useEffect(() => {
    setExpiryLeft(initialExpirySeconds);
    setResendCooldown(initialCooldownSeconds);
    setLiveDevPreview(devOtpPreview);
    setDigits(Array(OTP_LENGTH).fill(''));
    setErrorMessage('');
    setInfoMessage('');
  }, [tempUserId, tempSessionToken, initialExpirySeconds, initialCooldownSeconds, devOtpPreview]);

  useEffect(() => {
    const firstInput = inputRefs.current[0];
    if (firstInput) {
      firstInput.focus();
    }
  }, [tempUserId, tempSessionToken]);

  useEffect(() => {
    const timer = setInterval(() => {
      setExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const focusBox = (index) => {
    const target = inputRefs.current[index];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const submitOtpCode = useCallback(
    async (codeToVerify) => {
      if (codeToVerify.length !== OTP_LENGTH || isVerifying) return;
      if (expiryLeft === 0) {
        setErrorMessage(
          isLogin2FA
            ? 'This WhatsApp code has expired. Please tap "Resend WhatsApp Code".'
            : 'This OTP has expired. Please tap "Resend OTP on WhatsApp".'
        );
        return;
      }

      setIsVerifying(true);
      setErrorMessage('');
      setInfoMessage('');

      try {
        const endpoint = isLogin2FA
          ? '/auth/login/verify-2fa'
          : '/auth/buyer/verify-whatsapp-otp';
        const payload = isLogin2FA
          ? { tempSessionToken, otpCode: codeToVerify }
          : { tempUserId, otpCode: codeToVerify };

        const { data } = await axiosClient.post(endpoint, payload);

        if (data?.success && data?.token) {
          onVerified({
            token: data.token,
            user: data.user,
            routing: data.routing,
          });
        } else {
          setErrorMessage(data?.message || 'Verification failed. Please try again.');
          setIsVerifying(false);
        }
      } catch (error) {
        const msg =
          error.response?.data?.message ||
          error.message ||
          'Invalid 6-digit OTP code. Please try again.';
        setErrorMessage(msg);
        setIsVerifying(false);
      }
    },
    [expiryLeft, isLogin2FA, isVerifying, onVerified, tempSessionToken, tempUserId]
  );

  const handleDigitChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '');
    setErrorMessage('');

    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (clean.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      const pasted = clean.slice(0, OTP_LENGTH).split('');
      pasted.forEach((char, idx) => {
        next[idx] = char;
      });
      setDigits(next);
      if (pasted.length === OTP_LENGTH) {
        focusBox(OTP_LENGTH - 1);
        submitOtpCode(pasted.join(''));
      } else {
        focusBox(Math.min(OTP_LENGTH - 1, pasted.length));
      }
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        event.preventDefault();
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = '';
          return next;
        });
        focusBox(index - 1);
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (event) => {
    const pastedText = event.clipboardData?.getData('text') || '';
    const cleaned = pastedText.replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!cleaned) return;
    event.preventDefault();

    const next = Array(OTP_LENGTH).fill('');
    cleaned.split('').forEach((char, idx) => {
      next[idx] = char;
    });
    setDigits(next);
    setErrorMessage('');

    if (cleaned.length === OTP_LENGTH) {
      focusBox(OTP_LENGTH - 1);
      submitOtpCode(cleaned);
    } else {
      focusBox(Math.min(OTP_LENGTH - 1, cleaned.length));
    }
  };

  const otpString = digits.join('');
  const isOtpComplete = otpString.length === OTP_LENGTH;

  const handleVerifySubmit = async (event) => {
    event.preventDefault();
    await submitOtpCode(otpString);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setErrorMessage('');
    setInfoMessage('');

    try {
      const endpoint = isLogin2FA
        ? '/auth/login/resend-2fa'
        : '/auth/buyer/resend-whatsapp-otp';
      const payload = isLogin2FA ? { tempSessionToken } : { tempUserId };
      const { data } = await axiosClient.post(endpoint, payload);

      setExpiryLeft(data?.expiresInSeconds || 300);
      setResendCooldown(data?.cooldownSeconds || (isLogin2FA ? 30 : 45));
      if (data?.devOtpPreview) {
        setLiveDevPreview(data.devOtpPreview);
      }
      setDigits(Array(OTP_LENGTH).fill(''));
      setInfoMessage(data?.message || `Fresh OTP sent to ${maskedPhone}.`);
      focusBox(0);
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfterSeconds;
      if (retryAfter) {
        setResendCooldown(Number(retryAfter));
      }
      setErrorMessage(
        error.response?.data?.message || 'Unable to resend WhatsApp OTP right now.'
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleFillDevOtp = () => {
    if (!liveDevPreview || !/^\d{6}$/.test(liveDevPreview)) return;
    setDigits(liveDevPreview.split(''));
    setErrorMessage('');
    focusBox(OTP_LENGTH - 1);
  };

  return (
    <div className="wa-otp">
      <div className="wa-otp__badge-row">
        <span className="wa-otp__emerald-pill">
          <span className="wa-otp__live-dot" aria-hidden="true" />
          <MessageCircle size={14} />
          <span>
            {isLogin2FA ? 'WhatsApp 2FA Security Check' : 'WhatsApp 2FA Verification'}
          </span>
        </span>

        {onBack && (
          <button
            type="button"
            className="wa-otp__back-btn"
            onClick={onBack}
            disabled={isVerifying}
          >
            <ArrowLeft size={14} />
            <span>{backLabel}</span>
          </button>
        )}
      </div>

      <div className="wa-otp__copy">
        <h3 className="wa-otp__title">Enter 6-digit WhatsApp code</h3>
        <p className="wa-otp__subtitle">
          We sent a verification code to your WhatsApp{' '}
          <strong className="wa-otp__phone">{maskedPhone || 'registered number'}</strong>.
        </p>
      </div>

      {liveDevPreview && (
        <div className="wa-otp__dev-preview">
          <span className="wa-otp__dev-label">
            <Sparkles size={13} />
            <span>
              Dev OTP Preview: <strong className="wa-otp__dev-code">{liveDevPreview}</strong>
            </span>
          </span>
          <button
            type="button"
            className="wa-otp__dev-fill-btn"
            onClick={handleFillDevOtp}
            disabled={isVerifying}
          >
            Auto-fill
          </button>
        </div>
      )}

      <form className="wa-otp__form" onSubmit={handleVerifySubmit} noValidate>
        <div
          className="wa-otp__boxes"
          role="group"
          aria-label="6-digit WhatsApp verification code"
          onPaste={handlePaste}
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              aria-label={`OTP digit ${index + 1}`}
              className={`wa-otp__box ${digit ? 'wa-otp__box--filled' : ''} ${
                errorMessage ? 'wa-otp__box--error' : ''
              }`}
            />
          ))}
        </div>

        <div className="wa-otp__timer-bar">
          <span
            className={`wa-otp__expiry ${
              expiryLeft <= 30 ? 'wa-otp__expiry--urgent' : ''
            }`}
          >
            <Clock size={13} />
            <span>
              {expiryLeft > 0
                ? `Code expires in ${formatMmSs(expiryLeft)}`
                : 'Code expired'}
            </span>
          </span>

          <button
            type="button"
            className="wa-otp__resend-btn"
            onClick={handleResendOtp}
            disabled={resendCooldown > 0 || isResending}
          >
            <RefreshCw size={13} className={isResending ? 'wa-otp__spin' : ''} />
            <span>
              {isResending
                ? 'Sending...'
                : resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : isLogin2FA
                ? 'Resend WhatsApp Code'
                : 'Resend OTP on WhatsApp'}
            </span>
          </button>
        </div>

        {errorMessage && (
          <div className="wa-otp__alert wa-otp__alert--error" role="alert">
            <AlertCircle size={15} />
            <span>{errorMessage}</span>
          </div>
        )}

        {infoMessage && (
          <div className="wa-otp__alert wa-otp__alert--success" role="status">
            <CheckCircle2 size={15} />
            <span>{infoMessage}</span>
          </div>
        )}

        <button
          type="submit"
          className="wa-otp__submit-btn"
          disabled={!isOtpComplete || isVerifying || expiryLeft === 0}
        >
          {isVerifying ? (
            <>
              <Loader2 size={16} className="wa-otp__spin" />
              <span>Verifying WhatsApp 2FA...</span>
            </>
          ) : (
            <>
              <ShieldCheck size={17} />
              <span>Verify &amp; {actionLabel}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
