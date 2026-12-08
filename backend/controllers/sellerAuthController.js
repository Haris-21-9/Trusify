const crypto = require('crypto');
const mongoose = require('mongoose');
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

const SELLER_ROUTING = {
  terminal: 'seller',
  redirectPath: '/seller/overview',
  origin: (
    process.env.SELLER_TERMINAL_URL ||
    (process.env.VERCEL
      ? 'https://trusify-seller.vercel.app'
      : 'http://localhost:3002')
  )
    .trim()
    .replace(/\/+$/, ''),
};

const signSellerToken = (user) => {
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

const sanitizeSeller = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.issuedPassword;
  delete obj.whatsappOtpCode;
  return obj;
};

const generateSixDigitOtp = () => String(crypto.randomInt(100000, 1000000));

const ensureUniqueVendorUserId = async () => {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const candidate = `VND-${Math.floor(1000 + Math.random() * 9000)}`;
    // eslint-disable-next-line no-await-in-loop
    const taken = await User.findOne({ vendorUserId: candidate }).select('_id').lean();
    if (!taken) return candidate;
  }
  return `VND-${Date.now().toString().slice(-5)}`;
};

/**
 * Generates and dispatches a fresh WhatsApp 2FA OTP for a seller account.
 */
const issueSellerWhatsAppChallenge = async (seller) => {
  const otpCode = generateSixDigitOtp();
  const now = new Date();
  seller.whatsappOtpCode = otpCode;
  seller.whatsappOtpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  seller.whatsappOtpLastSentAt = now;
  await seller.save();

  const targetPhone = seller.whatsappNumber || seller.phone;
  const dispatchResult = await sendWhatsAppOtp({
    to: targetPhone,
    otpCode,
    recipientName: seller.name,
    accountType: 'Seller',
  });

  const devOtpPreview = dispatchResult.provider === 'console-fallback' ? otpCode : undefined;

  return {
    tempUserId: String(seller._id),
    maskedPhone: dispatchResult.maskedPhone || maskWhatsAppNumber(targetPhone),
    expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
    cooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
    deliveryProvider: dispatchResult.provider,
    ...(devOtpPreview ? { devOtpPreview } : {}),
  };
};

/**
 * POST /api/auth/seller/register-whatsapp
 * Creates or refreshes a pending seller account, sends a 6-digit WhatsApp 2FA OTP,
 * and returns { tempUserId, maskedPhone, message }.
 */
const registerSellerWithWhatsApp = async (req, res) => {
  try {
    const {
      name,
      email,
      whatsappNumber,
      phone,
      password,
      storeName,
      categoryFocus,
      payoutMethod,
    } = req.body || {};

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
        message: 'Please enter a valid WhatsApp phone number (e.g. +92 301 9988776).',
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
      if (existingByEmail.role !== 'seller' || existingByEmail.isWhatsAppVerified) {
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

    const now = new Date();
    const resolvedStoreName = String(storeName || '').trim() || `${trimmedName}'s Store`;
    let seller;
    let statusCode = 201;

    if (existingByEmail) {
      existingByEmail.name = trimmedName;
      existingByEmail.password = String(password);
      existingByEmail.issuedPassword = String(password);
      existingByEmail.passwordResetBy = 'seller';
      existingByEmail.passwordLastResetAt = now;
      existingByEmail.phone = normalizedPhone;
      existingByEmail.whatsappNumber = normalizedPhone;
      existingByEmail.isWhatsAppVerified = false;
      existingByEmail.storeName = resolvedStoreName;
      if (!existingByEmail.vendorUserId) {
        existingByEmail.vendorUserId = await ensureUniqueVendorUserId();
      }
      if (!existingByEmail.storeCode) {
        existingByEmail.storeCode = existingByEmail.vendorUserId.replace(/^VND-/, 'STR-');
      }
      existingByEmail.categoryFocus =
        String(categoryFocus || '').trim() || existingByEmail.categoryFocus || 'General Merchandise';
      existingByEmail.payoutMethod =
        String(payoutMethod || '').trim() || existingByEmail.payoutMethod || 'Bank Transfer (IBFT)';
      existingByEmail.registeredAt = existingByEmail.registeredAt || now;
      seller = existingByEmail;
      statusCode = 200;
    } else {
      const assignedVendorId = await ensureUniqueVendorUserId();
      seller = new User({
        name: trimmedName,
        email: normalizedEmail,
        password: String(password),
        issuedPassword: String(password),
        passwordResetBy: 'seller',
        passwordLastResetAt: now,
        role: 'seller',
        phone: normalizedPhone,
        whatsappNumber: normalizedPhone,
        isWhatsAppVerified: false,
        registeredAt: now,
        vendorUserId: assignedVendorId,
        storeName: resolvedStoreName,
        storeCode: assignedVendorId.replace(/^VND-/, 'STR-'),
        categoryFocus: String(categoryFocus || '').trim() || 'General Merchandise',
        storeStatus: 'Pending',
        commissionRate: Number(process.env.DEFAULT_COMMISSION_RATE || 0.10),
        payoutMethod: String(payoutMethod || '').trim() || 'Bank Transfer (IBFT)',
        loginCount: 0,
      });
    }

    const challenge = await issueSellerWhatsAppChallenge(seller);

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'vendor_kyc',
        title: 'New Seller Sign-Up Received',
        message: `${seller.storeName} (${seller.email} • ${normalizedPhone}) submitted registration details and is awaiting OTP & KYC verification.`,
        severity: 'info',
        targetRoute: 'vendors',
        referenceId: String(seller._id),
        metadata: {
          vendorId: String(seller._id),
          vendorUserId: seller.vendorUserId,
          storeName: seller.storeName,
          email: seller.email,
          whatsappNumber: normalizedPhone,
        },
      },
    ]);

    return res.status(statusCode).json({
      success: true,
      ...challenge,
      message: `6-digit WhatsApp verification OTP sent to ${challenge.maskedPhone}.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to initiate seller WhatsApp 2FA registration.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/seller/verify-whatsapp-otp
 * Validates the 6-digit OTP, marks seller WhatsApp-verified, issues JWT,
 * notifies Admin Command Center, and returns Seller Dashboard routing metadata.
 */
const verifySellerWhatsAppOtp = async (req, res) => {
  try {
    const { tempUserId, otpCode, otp, code } = req.body || {};
    const submittedOtp = String(otpCode ?? otp ?? code ?? '').trim();

    if (!tempUserId || !mongoose.Types.ObjectId.isValid(tempUserId) || !/^\d{6}$/.test(submittedOtp)) {
      return res.status(400).json({
        success: false,
        message: 'Valid verification ID and 6-digit numeric OTP code are required.',
      });
    }

    const seller = await User.findById(tempUserId).select('+whatsappOtpCode');
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({
        success: false,
        message: 'Pending seller registration not found. Please sign up again.',
      });
    }

    if (!seller.whatsappOtpCode || !seller.whatsappOtpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: 'No active WhatsApp OTP found. Please request a new code.',
      });
    }

    if (new Date(seller.whatsappOtpExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This WhatsApp OTP has expired. Please request a fresh code.',
      });
    }

    if (seller.whatsappOtpCode !== submittedOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid 6-digit WhatsApp OTP code. Please check and try again.',
      });
    }

    seller.isWhatsAppVerified = true;
    seller.whatsappOtpCode = null;
    seller.whatsappOtpExpiresAt = null;
    seller.registeredAt = seller.registeredAt || new Date();
    seller.loginCount = (seller.loginCount || 0) + 1;
    await seller.save();

    const token = signSellerToken(seller);
    const verifiedPhone = seller.whatsappNumber || seller.phone || 'N/A';

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'vendor_kyc',
        title: 'New WhatsApp-Verified Vendor Registered',
        message: `${seller.storeName} (${seller.email} • ${verifiedPhone}) verified WhatsApp 2FA and is awaiting KYC review.`,
        severity: 'info',
        targetRoute: 'vendors',
        referenceId: String(seller._id),
        metadata: {
          vendorId: String(seller._id),
          vendorUserId: seller.vendorUserId,
          storeName: seller.storeName,
          email: seller.email,
          whatsappNumber: verifiedPhone,
          isWhatsAppVerified: true,
        },
      },
    ]);

    return res.json({
      success: true,
      message: 'WhatsApp 2FA verified! Redirecting to Vendor Dashboard...',
      token,
      user: sanitizeSeller(seller),
      name: seller.name,
      storeName: seller.storeName,
      loginCount: seller.loginCount,
      isFirstLogin: seller.loginCount === 1,
      routing: SELLER_ROUTING,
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
 * POST /api/auth/seller/resend-whatsapp-otp
 * Regenerates and resends a fresh 6-digit WhatsApp OTP after a 45-second cooldown.
 */
const resendSellerWhatsAppOtp = async (req, res) => {
  try {
    const { tempUserId } = req.body || {};
    if (!tempUserId || !mongoose.Types.ObjectId.isValid(tempUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid tempUserId is required to resend OTP.',
      });
    }

    const seller = await User.findById(tempUserId).select('+whatsappOtpCode');
    if (!seller || seller.role !== 'seller') {
      return res.status(404).json({
        success: false,
        message: 'Pending seller registration not found.',
      });
    }

    if (seller.isWhatsAppVerified) {
      return res.status(400).json({
        success: false,
        message: 'This seller account is already WhatsApp verified. Please sign in.',
      });
    }

    const lastSentMs = seller.whatsappOtpLastSentAt
      ? new Date(seller.whatsappOtpLastSentAt).getTime()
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

    const challenge = await issueSellerWhatsAppChallenge(seller);

    return res.json({
      success: true,
      ...challenge,
      message: `Fresh 6-digit OTP sent to ${challenge.maskedPhone}.`,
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
  registerSellerWithWhatsApp,
  verifySellerWhatsAppOtp,
  resendSellerWhatsAppOtp,
  issueSellerWhatsAppChallenge,
};
