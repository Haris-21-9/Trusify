import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import axiosClient from '../../../../api/axiosConfig.js';

const OTP_LENGTH = 6;

const formatMmSs = (totalSeconds) => {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const SellerWhatsAppOtpStep = ({
  tempUserId,
  maskedPhone,
  initialExpirySeconds = 300,
  initialCooldownSeconds = 45,
  isOrangeCta = false,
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
  }, [tempUserId, initialExpirySeconds, initialCooldownSeconds]);

  useEffect(() => {
    const firstInput = inputRefs.current[0];
    if (firstInput) {
      firstInput.focus();
    }
  }, [tempUserId]);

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
      const nextFocusIndex = Math.min(OTP_LENGTH - 1, pasted.length);
      focusBox(nextFocusIndex);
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
    focusBox(Math.min(OTP_LENGTH - 1, cleaned.length));
  };

  const otpString = digits.join('');
  const isOtpComplete = otpString.length === OTP_LENGTH;

  const handleVerifySubmit = async (event) => {
    event.preventDefault();
    if (!isOtpComplete || isVerifying) return;
    if (expiryLeft === 0) {
      setErrorMessage('This OTP has expired. Please tap "Resend".');
      return;
    }

    setIsVerifying(true);
    setErrorMessage('');
    setInfoMessage('');

    try {
      const { data } = await axiosClient.post('/auth/seller/verify-whatsapp-otp', {
        tempUserId,
        otpCode: otpString,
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
      const msg =
        error.response?.data?.message ||
        error.message ||
        'Invalid 6-digit OTP code. Please try again.';
      setErrorMessage(msg);
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setErrorMessage('');
    setInfoMessage('');

    try {
      const { data } = await axiosClient.post('/auth/seller/resend-whatsapp-otp', {
        tempUserId,
      });
      setExpiryLeft(data?.expiresInSeconds || 300);
      setResendCooldown(data?.cooldownSeconds || 45);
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

  return (
    <div className="seller-wa-otp">
      <div className="seller-wa-otp__copy">
        <h3 className="seller-wa-otp__title">Confirm your WhatsApp number</h3>
        <p className="seller-wa-otp__subtitle">
          Enter the 6-digit verification code sent via WhatsApp to{' '}
          <strong className="seller-wa-otp__phone">{maskedPhone || 'your phone'}</strong>{' '}
          to open your Vendor Dashboard.
        </p>
      </div>

      <form className="seller-wa-otp__form" onSubmit={handleVerifySubmit} noValidate>
        <div
          className="seller-wa-otp__boxes"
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
              className={`seller-wa-otp__box ${digit ? 'is-filled' : ''} ${
                errorMessage ? 'is-error' : ''
              }`}
            />
          ))}
        </div>

        <div className="seller-wa-otp__timer-bar">
          <span
            className={`seller-wa-otp__expiry ${
              expiryLeft <= 30 ? 'is-urgent' : ''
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
            className="seller-wa-otp__resend-btn"
            onClick={handleResendOtp}
            disabled={resendCooldown > 0 || isResending}
          >
            <RefreshCw size={13} className={isResending ? 'editorial-cta__spinner' : ''} />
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
          <div className="editorial-banner editorial-banner--error" role="alert">
            <AlertCircle size={15} className="editorial-banner__icon" />
            <span>{errorMessage}</span>
          </div>
        )}

        {infoMessage && (
          <div className="editorial-banner editorial-banner--success" role="status">
            <CheckCircle2 size={15} className="editorial-banner__icon" />
            <span>{infoMessage}</span>
          </div>
        )}

        <button
          type="submit"
          className={`editorial-cta seller-wa-otp__submit ${
            isOrangeCta ? 'editorial-cta--orange' : 'editorial-cta--slate'
          }`}
          disabled={!isOtpComplete || isVerifying || expiryLeft === 0}
        >
          {isVerifying ? (
            <>
              <Loader2 size={16} className="editorial-cta__spinner" />
              <span>Verifying WhatsApp 2FA...</span>
            </>
          ) : (
            <>
              <ShieldCheck size={17} />
              <span>Verify &amp; Go to Vendor Dashboard</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
