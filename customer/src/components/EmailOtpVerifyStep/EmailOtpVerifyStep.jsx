import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mail,
  ShieldCheck,
  Clock,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import axiosClient from '../../api/axiosConfig.js';
import './EmailOtpVerifyStep.css';

const OTP_LENGTH = 6;

const formatMmSs = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const EmailOtpVerifyStep = ({
  tempUserId = '',
  email = '',
  maskedEmail = '',
  initialExpirySeconds = 600,
  initialCooldownSeconds = 30,
  actionLabel = 'Verify & Continue',
  backLabel = 'Edit Details',
  isOrangeCta = false,
  onBack,
  onVerified,
}) => {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [expiryLeft, setExpiryLeft] = useState(initialExpirySeconds);
  const [resendCooldown, setResendCooldown] = useState(initialCooldownSeconds);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const inputRefs = useRef([]);

  useEffect(() => {
    setExpiryLeft(initialExpirySeconds);
    setResendCooldown(initialCooldownSeconds);
    setDigits(Array(OTP_LENGTH).fill(''));
    setErrorMessage('');
    setInfoMessage('');
  }, [tempUserId, email, initialExpirySeconds, initialCooldownSeconds]);

  useEffect(() => {
    const firstInput = inputRefs.current[0];
    if (firstInput) {
      firstInput.focus();
    }
  }, [tempUserId, email]);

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
        setErrorMessage('This verification code has expired. Please tap "Resend".');
        return;
      }

      setIsVerifying(true);
      setErrorMessage('');
      setInfoMessage('');

      try {
        const { data } = await axiosClient.post('/auth/signup/verify-email-otp', {
          tempUserId,
          email,
          otpCode: codeToVerify,
        });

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
        setErrorMessage(
          error.response?.data?.message ||
            error.message ||
            'Invalid 6-digit verification code. Please try again.'
        );
        setIsVerifying(false);
      }
    },
    [email, expiryLeft, isVerifying, onVerified, tempUserId]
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
      const { data } = await axiosClient.post('/auth/signup/resend-email-otp', {
        tempUserId,
        email,
      });

      setExpiryLeft(data?.expiresInSeconds || 600);
      setResendCooldown(data?.cooldownSeconds || 30);
      setDigits(Array(OTP_LENGTH).fill(''));
      setInfoMessage(data?.message || `Fresh code sent to ${maskedEmail || email}.`);
      focusBox(0);
    } catch (error) {
      const retryAfter = error.response?.data?.retryAfterSeconds;
      if (retryAfter) {
        setResendCooldown(Number(retryAfter));
      }
      setErrorMessage(
        error.response?.data?.message || 'Unable to resend verification email right now.'
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="email-otp">
      <div className="email-otp__badge-row">
        <span className="email-otp__badge">
          <Mail size={14} />
          <span>One-Time Email Verification</span>
        </span>

        {onBack && (
          <button
            type="button"
            className="email-otp__back-btn"
            onClick={onBack}
            disabled={isVerifying}
          >
            <ArrowLeft size={14} />
            <span>{backLabel}</span>
          </button>
        )}
      </div>

      <div className="email-otp__copy">
        <h3 className="email-otp__title">Verify Your Email OTP</h3>
        <p className="email-otp__subtitle">
          Enter the 6-digit verification code sent to your email{' '}
          <strong className="email-otp__address">{maskedEmail || email || 'your inbox'}</strong>.
        </p>
      </div>

      <form className="email-otp__form" onSubmit={handleVerifySubmit} noValidate>
        <div
          className="email-otp__boxes"
          role="group"
          aria-label="6-digit email verification code"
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
              className={`email-otp__box ${digit ? 'is-filled' : ''} ${
                errorMessage ? 'is-error' : ''
              }`}
            />
          ))}
        </div>

        <div className="email-otp__timer-bar">
          <span
            className={`email-otp__expiry ${expiryLeft <= 60 ? 'is-urgent' : ''}`}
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
            className="email-otp__resend-btn"
            onClick={handleResendOtp}
            disabled={resendCooldown > 0 || isResending}
          >
            <RefreshCw size={13} className={isResending ? 'email-otp__spin' : ''} />
            <span>
              {isResending
                ? 'Sending...'
                : resendCooldown > 0
                ? `Resend in ${resendCooldown}s`
                : 'Resend'}
            </span>
          </button>
        </div>

        {errorMessage && (
          <div className="email-otp__alert email-otp__alert--error" role="alert">
            <AlertCircle size={15} />
            <span>{errorMessage}</span>
          </div>
        )}

        {infoMessage && (
          <div className="email-otp__alert email-otp__alert--success" role="status">
            <CheckCircle2 size={15} />
            <span>{infoMessage}</span>
          </div>
        )}

        <button
          type="submit"
          className={`email-otp__submit-btn ${
            isOrangeCta ? 'email-otp__submit-btn--orange' : 'email-otp__submit-btn--slate'
          }`}
          disabled={!isOtpComplete || isVerifying || expiryLeft === 0}
        >
          {isVerifying ? (
            <>
              <Loader2 size={16} className="email-otp__spin" />
              <span>Verifying Email...</span>
            </>
          ) : (
            <>
              <ShieldCheck size={17} />
              <span>{actionLabel}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
