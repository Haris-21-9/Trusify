const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { notifyTerminals } = require('../utils/notifyTerminals');
const {
  sendWhatsAppOtp,
  normalizeWhatsAppNumber,
  maskWhatsAppNumber,
} = require('../utils/sendWhatsAppOtp');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const OTP_RESEND_COOLDOWN_MS = 45 * 1000; // 45 seconds

const signBuyerToken = (user) => {
  const secret = process.env.JWT_SECRET || 'a-string-secret-at-least-256-bits-long';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    secret,
    { expiresIn }
  );
};

const sanitizeBuyer = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.issuedPassword;
  delete obj.whatsappOtpCode;
  return obj;
};

const generateSixDigitOtp = () => String(crypto.randomInt(100000, 1000000));

/**
 * POST /api/auth/buyer/register-whatsapp
 * Creates or refreshes a pending buyer account, sends a 6-digit WhatsApp 2FA OTP,
 * and returns { tempUserId, maskedPhone, message }.
 */
const registerBuyerWithWhatsApp = async (req, res) => {
  try {
    const { name, email, whatsappNumber, phone, password } = req.body || {};
    const rawPhone = whatsappNumber || phone || '';
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPhone = normalizeWhatsAppNumber(rawPhone);
    const trimmedName = String(name || '').trim();

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name (at least 2 characters) is required.',
      });
    }

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address (e.g. name@example.com).',
      });
    }

    const digitsOnly = normalizedPhone.replace(/\D/g, '');
    if (!normalizedPhone || digitsOnly.length < 9 || digitsOnly.length > 15) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid WhatsApp number (e.g. +92 300 1234567).',
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existingByEmail = await User.findOne({ email: normalizedEmail });
    if (existingByEmail) {
      if (existingByEmail.role !== 'customer' || existingByEmail.isWhatsAppVerified) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email already exists. Please sign in.',
        });
      }
    }

    const verifiedPhoneOwner = await User.findOne({
      $or: [{ whatsappNumber: normalizedPhone }, { phone: normalizedPhone }],
      isWhatsAppVerified: true,
      ...(existingByEmail ? { _id: { $ne: existingByEmail._id } } : {}),
    })
      .select('_id')
      .lean();

    if (verifiedPhoneOwner) {
      return res.status(409).json({
        success: false,
        message: 'This WhatsApp number is already linked to a verified Trusify account.',
      });
    }

    const otpCode = generateSixDigitOtp();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    let buyer;
    let statusCode = 201;

    if (existingByEmail) {
      existingByEmail.name = trimmedName;
      existingByEmail.password = String(password);
      existingByEmail.phone = normalizedPhone;
      existingByEmail.whatsappNumber = normalizedPhone;
      existingByEmail.isWhatsAppVerified = false;
      existingByEmail.whatsappOtpCode = otpCode;
      existingByEmail.whatsappOtpExpiresAt = expiresAt;
      existingByEmail.whatsappOtpLastSentAt = now;
      existingByEmail.registeredAt = existingByEmail.registeredAt || now;
      buyer = await existingByEmail.save();
      statusCode = 200;
    } else {
      buyer = await User.create({
        name: trimmedName,
        email: normalizedEmail,
        password: String(password),
        role: 'customer',
        phone: normalizedPhone,
        whatsappNumber: normalizedPhone,
        isWhatsAppVerified: false,
        whatsappOtpCode: otpCode,
        whatsappOtpExpiresAt: expiresAt,
        whatsappOtpLastSentAt: now,
        registeredAt: now,
        storeStatus: 'Active',
        loginCount: 0,
      });
    }

    const dispatchResult = await sendWhatsAppOtp({
      to: normalizedPhone,
      otpCode,
      buyerName: trimmedName,
    });

    return res.status(statusCode).json({
      success: true,
      tempUserId: String(buyer._id),
      maskedPhone: dispatchResult.maskedPhone || maskWhatsAppNumber(normalizedPhone),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      deliveryProvider: dispatchResult.provider,
      message: `6-digit WhatsApp verification OTP sent to ${dispatchResult.maskedPhone}.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to initiate WhatsApp buyer registration.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/buyer/verify-whatsapp-otp
 * Validates the 6-digit OTP, marks buyer WhatsApp-verified, issues JWT,
 * and pushes a real-time alert to the Admin Command Center.
 */
const verifyWhatsAppOtp = async (req, res) => {
  try {
    const { tempUserId, otpCode, otp, code } = req.body || {};
    const submittedOtp = String(otpCode ?? otp ?? code ?? '').trim();

    if (!tempUserId || !/^\d{6}$/.test(submittedOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Valid tempUserId and 6-digit numeric OTP code are required.',
      });
    }

    const buyer = await User.findById(tempUserId).select('+whatsappOtpCode');
    if (!buyer || buyer.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Pending buyer registration not found. Please sign up again.',
      });
    }

    if (!buyer.whatsappOtpCode || !buyer.whatsappOtpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No active WhatsApp OTP found. Please request a new code.',
      });
    }

    if (new Date(buyer.whatsappOtpExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This WhatsApp OTP has expired. Please request a fresh code.',
      });
    }

    if (buyer.whatsappOtpCode !== submittedOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid 6-digit WhatsApp OTP code. Please check and try again.',
      });
    }

    buyer.isWhatsAppVerified = true;
    buyer.whatsappOtpCode = null;
    buyer.whatsappOtpExpiresAt = null;
    buyer.registeredAt = buyer.registeredAt || new Date();
    buyer.loginCount = (buyer.loginCount || 0) + 1;
    await buyer.save();

    const token = signBuyerToken(buyer);
    const verifiedPhone = buyer.whatsappNumber || buyer.phone || 'N/A';

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'system',
        title: 'New WhatsApp-Verified Buyer Registered',
        message: `New WhatsApp-Verified Buyer Registered: ${buyer.name} (${verifiedPhone})`,
        severity: 'success',
        targetRoute: 'buyers',
        referenceId: String(buyer._id),
        metadata: {
          buyerId: String(buyer._id),
          buyerName: buyer.name,
          buyerEmail: buyer.email,
          whatsappNumber: verifiedPhone,
          isWhatsAppVerified: true,
        },
      },
    ]);

    return res.json({
      success: true,
      message: 'WhatsApp 2FA verified! Your Trusify buyer account is ready.',
      token,
      user: sanitizeBuyer(buyer),
      routing: {
        terminal: 'customer',
        redirectPath: '/storefront',
        origin: (
          process.env.CUSTOMER_TERMINAL_URL ||
          (process.env.VERCEL
            ? 'https://trusify-customer.vercel.app'
            : 'http://localhost:3000')
        )
          .trim()
          .replace(/\/+$/, ''),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to verify WhatsApp OTP.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/buyer/resend-whatsapp-otp
 * Regenerates and resends a fresh 6-digit WhatsApp OTP after enforcing a 45-second cooldown.
 */
const resendWhatsAppOtp = async (req, res) => {
  try {
    const { tempUserId } = req.body || {};
    if (!tempUserId) {
      return res.status(400).json({
        success: false,
        message: 'tempUserId is required to resend OTP.',
      });
    }

    const buyer = await User.findById(tempUserId).select('+whatsappOtpCode');
    if (!buyer || buyer.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'Pending buyer registration not found.',
      });
    }

    if (buyer.isWhatsAppVerified) {
      return res.status(400).json({
        success: false,
        message: 'This account is already WhatsApp verified. Please sign in.',
      });
    }

    const lastSentMs = buyer.whatsappOtpLastSentAt
      ? new Date(buyer.whatsappOtpLastSentAt).getTime()
      : 0;
    const elapsedMs = Date.now() - lastSentMs;

    if (lastSentMs > 0 && elapsedMs < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another WhatsApp OTP.`,
      });
    }

    const otpCode = generateSixDigitOtp();
    const now = new Date();
    buyer.whatsappOtpCode = otpCode;
    buyer.whatsappOtpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
    buyer.whatsappOtpLastSentAt = now;
    await buyer.save();

    const targetPhone = buyer.whatsappNumber || buyer.phone;
    const dispatchResult = await sendWhatsAppOtp({
      to: targetPhone,
      otpCode,
      buyerName: buyer.name,
    });

    return res.json({
      success: true,
      tempUserId: String(buyer._id),
      maskedPhone: dispatchResult.maskedPhone || maskWhatsAppNumber(targetPhone),
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      deliveryProvider: dispatchResult.provider,
      message: `Fresh 6-digit OTP sent to ${dispatchResult.maskedPhone}.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to resend WhatsApp OTP.',
      error: error.message,
    });
  }
};

module.exports = {
  registerBuyerWithWhatsApp,
  verifyWhatsAppOtp,
  resendWhatsAppOtp,
};
