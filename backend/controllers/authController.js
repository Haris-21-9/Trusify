const crypto = require('crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { notifyTerminals } = require('../utils/notifyTerminals');
const { sendEmailOtp, maskEmailAddress } = require('../utils/sendEmailOtp');
const { normalizeWhatsAppNumber } = require('../utils/sendWhatsAppOtp');

const SIGNUP_OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const SIGNUP_OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds

const isVercelEnv = Boolean(process.env.VERCEL);

const cleanOrigin = (value, localFallback, vercelFallback) =>
  String(value || (isVercelEnv ? vercelFallback : localFallback))
    .trim()
    .replace(/\/+$/, '');

const TERMINAL_ROUTES = {
  customer: {
    terminal: 'customer',
    redirectPath: '/storefront',
    origin: cleanOrigin(
      process.env.CUSTOMER_TERMINAL_URL,
      'http://localhost:3000',
      'https://trusify-customer.vercel.app'
    ),
  },
  admin: {
    terminal: 'admin',
    redirectPath: '/admin/dashboard',
    origin: cleanOrigin(
      process.env.ADMIN_TERMINAL_URL,
      'http://localhost:3001',
      'https://trusify-admin.vercel.app'
    ),
  },
  seller: {
    terminal: 'seller',
    redirectPath: '/seller/overview',
    origin: cleanOrigin(
      process.env.SELLER_TERMINAL_URL,
      'http://localhost:3002',
      'https://trusify-seller.vercel.app'
    ),
  },
};

const signToken = (user) => {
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

const getConfiguredAdminEnv = () => ({
  email: String(process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  password: String(process.env.ADMIN_PASSWORD || '').trim(),
  adminUserId: String(process.env.ADMIN_USER_ID || 'ADM-1001').trim().toUpperCase(),
  name: String(process.env.ADMIN_NAME || 'Trusify Super Admin').trim(),
});

const resolvePortalOrigin = (req) => {
  const raw = String(
    req.body?.portal || req.body?.terminal || req.headers['x-terminal-source'] || ''
  )
    .trim()
    .toLowerCase();
  if (raw === 'admin' || raw === 'admin-terminal') return 'admin';
  if (raw === 'seller' || raw === 'seller-terminal') return 'seller';
  if (raw === 'customer' || raw === 'customer-terminal') return 'customer';
  return '';
};

const validatePortalRole = (portal, role) => {
  const normalizedRole = String(role || '').toLowerCase();
  if (portal === 'admin' && normalizedRole !== 'admin') {
    return normalizedRole === 'customer'
      ? 'Access denied: Buyer accounts are strictly blocked from the Admin portal.'
      : 'Access denied: Only authorized Administrators can access the Admin portal.';
  }
  if (portal === 'seller') {
    if (normalizedRole === 'customer') {
      return 'Access denied: Buyer accounts are strictly blocked from the Seller terminal. Please use the Customer storefront.';
    }
    if (normalizedRole !== 'seller' && normalizedRole !== 'admin') {
      return 'Access denied: Only Seller accounts can access the Seller terminal.';
    }
  }
  return null;
};

const authenticateConfiguredEnvAdmin = async (identifier, password) => {
  const envAdmin = getConfiguredAdminEnv();
  if (!envAdmin.email || !envAdmin.password) return null;

  const rawId = String(identifier || '').trim();
  const normalizedEmailInput = rawId.toLowerCase();
  const normalizedAdminIdInput = rawId.toUpperCase();
  const identifierMatches =
    normalizedEmailInput === envAdmin.email ||
    (envAdmin.adminUserId && normalizedAdminIdInput === envAdmin.adminUserId);

  if (!identifierMatches || String(password || '') !== envAdmin.password) {
    return null;
  }

  let adminUser = await User.findOne({ email: envAdmin.email });
  if (!adminUser && envAdmin.adminUserId) {
    adminUser = await User.findOne({ adminUserId: envAdmin.adminUserId });
  }

  if (adminUser && adminUser.role !== 'admin') {
    return { blockedRole: adminUser.role };
  }

  if (!adminUser) {
    const idTaken = envAdmin.adminUserId
      ? await User.exists({ adminUserId: envAdmin.adminUserId })
      : false;
    const assignedAdminId = idTaken
      ? `ADM-${Math.floor(2000 + Math.random() * 7999)}`
      : envAdmin.adminUserId || 'ADM-1001';

    adminUser = await User.create({
      name: envAdmin.name,
      email: envAdmin.email,
      password: envAdmin.password,
      issuedPassword: envAdmin.password,
      adminUserId: assignedAdminId,
      role: 'admin',
      isEmailVerified: true,
      storeStatus: 'Active',
      loginCount: 1,
    });
    return { adminUser, created: true };
  }

  const updateFields = { $inc: { loginCount: 1 } };
  const setFields = { isEmailVerified: true, storeStatus: 'Active' };
  if (!adminUser.adminUserId && envAdmin.adminUserId) {
    const idTaken = await User.exists({ adminUserId: envAdmin.adminUserId, _id: { $ne: adminUser._id } });
    if (!idTaken) {
      setFields.adminUserId = envAdmin.adminUserId;
    }
  }
  updateFields.$set = setFields;

  const updated = await User.findByIdAndUpdate(adminUser._id, updateFields, { new: true });
  return { adminUser: updated || adminUser, created: false };
};

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.issuedPassword;
  delete obj.whatsappOtpCode;
  delete obj.login2FaOtpCode;
  delete obj.signupOtpCode;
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

const issueEmailSignupChallenge = async (user) => {
  const otpCode = generateSixDigitOtp();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SIGNUP_OTP_EXPIRY_MS);

  user.signupOtpCode = otpCode;
  user.signupOtpExpires = expiresAt;
  user.signupOtpLastSentAt = now;
  await user.save();

  const dispatch = await sendEmailOtp({
    to: user.email,
    otpCode,
    recipientName: user.name,
    role: user.role,
  });

  return {
    tempUserId: String(user._id),
    email: user.email,
    maskedEmail: dispatch.maskedEmail || maskEmailAddress(user.email),
    role: user.role,
    expiresInSeconds: Math.floor(SIGNUP_OTP_EXPIRY_MS / 1000),
    cooldownSeconds: Math.floor(SIGNUP_OTP_COOLDOWN_MS / 1000),
    deliveryProvider: dispatch.provider,
    ...(dispatch.devOtpPreview ? { devOtpPreview: dispatch.devOtpPreview } : {}),
  };
};

/**
 * POST /api/auth/signup/send-email-otp
 * Creates or refreshes an unverified Buyer/Seller account and emails a 6-digit OTP.
 */
const signupSendEmailOtp = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = 'customer',
      phone = '',
      storeName = '',
      categoryFocus = '',
      payoutMethod = '',
    } = req.body || {};

    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRole = String(role || 'customer').toLowerCase();
    const rawPassword = String(password || '');

    if (!['customer', 'seller'].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: "Email OTP sign-up is only available for 'customer' or 'seller' accounts.",
      });
    }

    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name (at least 2 characters) is required.',
      });
    }

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (rawPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing && (existing.isEmailVerified || existing.role === 'admin')) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in.',
      });
    }

    const isSeller = normalizedRole === 'seller';
    const cleanedPhone = String(phone || '').trim();
    const resolvedStoreName = String(storeName || '').trim() || `${trimmedName}'s Store`;
    const now = new Date();

    let user;
    let statusCode = 201;

    if (existing) {
      existing.name = trimmedName;
      existing.password = rawPassword;
      existing.role = normalizedRole;
      existing.phone = cleanedPhone;
      existing.isEmailVerified = false;
      existing.registeredAt = existing.registeredAt || now;
      if (isSeller) {
        existing.issuedPassword = rawPassword;
        existing.passwordLastResetAt = now;
        existing.passwordResetBy = 'seller';
        existing.storeName = resolvedStoreName;
        existing.categoryFocus =
          String(categoryFocus || '').trim() || existing.categoryFocus || 'General Merchandise';
        existing.payoutMethod =
          String(payoutMethod || '').trim() || existing.payoutMethod || 'Bank Transfer (IBFT)';
        existing.storeStatus = existing.storeStatus || 'Pending';
      } else {
        existing.issuedPassword = '';
        existing.storeName = '';
        existing.storeCode = '';
        existing.storeStatus = 'Active';
      }
      user = existing;
      statusCode = 200;
    } else {
      user = new User({
        name: trimmedName,
        email: normalizedEmail,
        password: rawPassword,
        role: normalizedRole,
        phone: cleanedPhone,
        isEmailVerified: false,
        registeredAt: now,
        loginCount: 0,
        ...(isSeller
          ? {
              issuedPassword: rawPassword,
              passwordLastResetAt: now,
              passwordResetBy: 'seller',
              storeName: resolvedStoreName,
              storeCode: `VND-TR-${Math.floor(1000 + Math.random() * 9000)}`,
              categoryFocus: String(categoryFocus || '').trim() || 'General Merchandise',
              storeStatus: 'Pending',
              commissionRate: Number(process.env.DEFAULT_COMMISSION_RATE || 0.10),
              payoutMethod: String(payoutMethod || '').trim() || 'Bank Transfer (IBFT)',
            }
          : {
              storeStatus: 'Active',
            }),
      });
    }

    const challenge = await issueEmailSignupChallenge(user);

    return res.status(statusCode).json({
      success: true,
      ...challenge,
      message: `6-digit verification code sent to ${challenge.maskedEmail}.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to send email verification OTP.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/signup/verify-email-otp
 * Verifies the 6-digit sign-up email OTP, marks isEmailVerified=true, assigns VND-XXXX if seller,
 * notifies Admin, and issues the final JWT session token.
 */
const signupVerifyEmailOtp = async (req, res) => {
  try {
    const { tempUserId, email, otpCode, otp, code } = req.body || {};
    const submittedOtp = String(otpCode ?? otp ?? code ?? '').trim();

    if (!/^\d{6}$/.test(submittedOtp)) {
      return res.status(400).json({
        success: false,
        message: 'A valid 6-digit numeric OTP code is required.',
      });
    }

    let user = null;
    if (tempUserId && mongoose.Types.ObjectId.isValid(tempUserId)) {
      user = await User.findById(tempUserId).select('+signupOtpCode +issuedPassword');
    } else if (email) {
      user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
        '+signupOtpCode +issuedPassword'
      );
    }

    if (!user || !['customer', 'seller'].includes(user.role)) {
      return res.status(404).json({
        success: false,
        message: 'Pending account verification not found. Please sign up again.',
      });
    }

    if (!user.signupOtpCode || !user.signupOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'No active email OTP found. Please request a new verification code.',
      });
    }

    if (new Date(user.signupOtpExpires).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This verification code has expired. Please tap Resend.',
      });
    }

    if (user.signupOtpCode !== submittedOtp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid 6-digit verification code. Please check your inbox and try again.',
      });
    }

    user.isEmailVerified = true;
    user.signupOtpCode = null;
    user.signupOtpExpires = null;
    user.registeredAt = user.registeredAt || new Date();
    user.loginCount = (user.loginCount || 0) + 1;

    if (user.role === 'seller') {
      if (!user.vendorUserId) {
        user.vendorUserId = await ensureUniqueVendorUserId();
      }
      if (!user.storeCode) {
        user.storeCode = user.vendorUserId.replace(/^VND-/, 'STR-');
      }
    }

    await user.save();

    const token = signToken(user);

    if (user.role === 'seller') {
      notifyTerminals([
        {
          recipientRole: 'admin',
          recipientId: null,
          type: 'vendor_kyc',
          title: `New Email-Verified Seller (${user.vendorUserId})`,
          message: `${user.storeName} (${user.email}) verified their email and registered as a seller.`,
          severity: 'info',
          targetRoute: 'vendors',
          referenceId: String(user._id),
          metadata: {
            vendorId: String(user._id),
            vendorUserId: user.vendorUserId,
            storeName: user.storeName,
            email: user.email,
            isEmailVerified: true,
          },
        },
      ]);
    } else {
      notifyTerminals([
        {
          recipientRole: 'admin',
          recipientId: null,
          type: 'system',
          title: 'New Email-Verified Buyer Registered',
          message: `${user.name} (${user.email}) verified their email and joined Trusify.`,
          severity: 'success',
          targetRoute: 'buyers',
          referenceId: String(user._id),
          metadata: {
            buyerId: String(user._id),
            buyerName: user.name,
            buyerEmail: user.email,
            isEmailVerified: true,
          },
        },
      ]);
    }

    return res.json({
      success: true,
      message:
        user.role === 'seller'
          ? 'Email verified! Opening your Seller Dashboard...'
          : 'Email verified! Welcome to Trusify.',
      token,
      user: sanitizeUser(user),
      name: user.name,
      storeName: user.storeName,
      loginCount: user.loginCount,
      isFirstLogin: user.loginCount === 1,
      routing: TERMINAL_ROUTES[user.role],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to verify email OTP.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/signup/resend-email-otp
 * Enforces a 30s cooldown and emails a fresh 6-digit OTP to an unverified Buyer or Seller.
 */
const signupResendEmailOtp = async (req, res) => {
  try {
    const { tempUserId, email } = req.body || {};

    let user = null;
    if (tempUserId && mongoose.Types.ObjectId.isValid(tempUserId)) {
      user = await User.findById(tempUserId).select('+signupOtpCode');
    } else if (email) {
      user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
        '+signupOtpCode'
      );
    }

    if (!user || !['customer', 'seller'].includes(user.role)) {
      return res.status(404).json({
        success: false,
        message: 'Pending account not found.',
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        success: false,
        message: 'This email is already verified. Please sign in with your password.',
      });
    }

    const lastSentMs = user.signupOtpLastSentAt
      ? new Date(user.signupOtpLastSentAt).getTime()
      : 0;
    const elapsedMs = Date.now() - lastSentMs;

    if (lastSentMs > 0 && elapsedMs < SIGNUP_OTP_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((SIGNUP_OTP_COOLDOWN_MS - elapsedMs) / 1000);
      return res.status(429).json({
        success: false,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another email code.`,
      });
    }

    const challenge = await issueEmailSignupChallenge(user);

    return res.json({
      success: true,
      ...challenge,
      message: `Fresh 6-digit verification code sent to ${challenge.maskedEmail}.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to resend email verification OTP.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/register
 * Direct registration endpoint (kept for legacy callers / non-OTP direct creation).
 */
const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = 'customer',
      phone,
      address,
      storeName,
      categoryFocus,
      payoutMethod,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (!['customer', 'seller'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Public registration is restricted to 'customer' or 'seller'.",
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists. Please Login.',
      });
    }

    const isSeller = role === 'seller';
    const assignedVendorId = isSeller ? await ensureUniqueVendorUserId() : undefined;
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      phone: phone || '',
      address: address || undefined,
      isEmailVerified: true,
      ...(isSeller
        ? {
            vendorUserId: assignedVendorId,
            issuedPassword: password,
            passwordLastResetAt: new Date(),
            passwordResetBy: 'seller',
            storeName: storeName || `${name.trim()}'s Store`,
            storeCode: assignedVendorId.replace(/^VND-/, 'STR-'),
            categoryFocus: categoryFocus || 'General Merchandise',
            storeStatus: 'Pending',
            commissionRate: Number(process.env.DEFAULT_COMMISSION_RATE || 0.10),
            payoutMethod: payoutMethod || 'Bank Transfer (IBFT)',
          }
        : {
            storeStatus: 'Active',
          }),
      loginCount: 1,
    });

    const token = signToken(user);

    if (isSeller) {
      notifyTerminals([
        {
          recipientRole: 'admin',
          recipientId: null,
          type: 'vendor_kyc',
          title: 'New Vendor KYC Registration',
          message: `${user.storeName} (${user.email}) registered and is awaiting KYC verification.`,
          severity: 'info',
          targetRoute: 'vendors',
          referenceId: String(user._id),
        },
      ]);
    }

    return res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully.`,
      token,
      user: sanitizeUser(user),
      name: user.name,
      storeName: user.storeName,
      loginCount: user.loginCount,
      isFirstLogin: user.loginCount === 1,
      routing: TERMINAL_ROUTES[user.role],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Registration failed.',
      error: error.message,
    });
  }
};

const buildPhoneLoginQuery = (rawPhoneInput) => {
  const rawPhone = String(rawPhoneInput || '').trim();
  const normalizedPhone = normalizeWhatsAppNumber(rawPhone);
  const candidates = new Set([rawPhone, normalizedPhone].filter(Boolean));

  if (normalizedPhone.startsWith('+92') && normalizedPhone.length === 13) {
    const local03 = `0${normalizedPhone.slice(3)}`;
    candidates.add(local03);
    candidates.add(`+92-${normalizedPhone.slice(3, 6)}-${normalizedPhone.slice(6)}`);
  }

  const candidateList = Array.from(candidates);
  return {
    $or: [
      { phone: { $in: candidateList } },
      { whatsappNumber: { $in: candidateList } },
    ],
  };
};

/**
 * POST /api/auth/login
 * Direct Email/Phone + Password sign-in for verified Buyers, Sellers, and Admins (zero 2FA on login).
 * Unverified Buyers/Sellers (isEmailVerified === false) are prompted to complete their one-time Email OTP.
 * Enforces strict portal isolation so Buyers are blocked from Admin & Seller terminals.
 */
const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body || {};
    const portal = resolvePortalOrigin(req);

    if ((!email && !phone) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number and password are required.',
      });
    }

    const query = email
      ? {
          $or: [
            { email: email.toLowerCase().trim() },
            { adminUserId: email.trim().toUpperCase() },
            { vendorUserId: email.trim().toUpperCase() },
          ],
        }
      : buildPhoneLoginQuery(phone);

    const user = await User.findOne(query).select('+password');

    // Allow environment-configured Admin sign-in even before Admin is seeded in MongoDB
    if (email && (!user || user.role === 'admin')) {
      const envAdminAttempt = await authenticateConfiguredEnvAdmin(email, password);
      if (envAdminAttempt?.blockedRole) {
        return res.status(403).json({
          success: false,
          code: 'ROLE_FORBIDDEN_FOR_PORTAL',
          message: 'Configured Admin account conflicts with a non-admin role.',
        });
      }
      if (envAdminAttempt?.adminUser) {
        const adminDoc = envAdminAttempt.adminUser;
        const currentLoginCount = adminDoc.loginCount || 1;
        const token = signToken(adminDoc);
        return res.json({
          success: true,
          message: 'Admin login successful.',
          token,
          user: sanitizeUser(adminDoc),
          name: adminDoc.name,
          storeName: adminDoc.storeName,
          loginCount: currentLoginCount,
          isFirstLogin: currentLoginCount === 1,
          routing: TERMINAL_ROUTES.admin,
        });
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const portalBlockMsg = validatePortalRole(portal, user.role);
    if (portalBlockMsg) {
      return res.status(403).json({
        success: false,
        code: 'ROLE_FORBIDDEN_FOR_PORTAL',
        message: portalBlockMsg,
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    if (user.storeStatus === 'Suspended') {
      return res.status(403).json({
        success: false,
        message: 'Account suspended. Please contact Trusify platform administration.',
      });
    }

    if (
      (user.role === 'customer' || user.role === 'seller') &&
      user.isEmailVerified === false
    ) {
      const challenge = await issueEmailSignupChallenge(user);
      return res.json({
        success: true,
        requiresEmailVerification: true,
        ...challenge,
        message: `Please complete your one-time email verification using the 6-digit code sent to ${challenge.maskedEmail}.`,
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      { $inc: { loginCount: 1 } },
      { new: true }
    );
    const currentLoginCount = updatedUser?.loginCount || 1;
    const token = signToken(updatedUser || user);

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(updatedUser || user),
      name: (updatedUser || user).name,
      storeName: (updatedUser || user).storeName,
      loginCount: currentLoginCount,
      isFirstLogin: currentLoginCount === 1,
      routing: TERMINAL_ROUTES[(updatedUser || user).role],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Login failed.',
      error: error.message,
    });
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile and routing metadata.
 */
const getMe = async (req, res) => {
  try {
    const freshUser = await User.findById(req.user._id)
      .select('-password +issuedPassword')
      .lean();
    const baseUser = freshUser || (req.user.toObject ? req.user.toObject() : { ...req.user });
    const loginCount = typeof baseUser.loginCount === 'number' ? baseUser.loginCount : 1;

    if (baseUser.role === 'admin' && !baseUser.adminUserId) {
      baseUser.adminUserId = `ADM-${String(baseUser._id).slice(-4).toUpperCase()}`;
    }

    return res.json({
      success: true,
      user: baseUser,
      loginCount,
      isFirstLogin: loginCount === 1,
      routing: TERMINAL_ROUTES[baseUser.role],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load authenticated profile.',
      error: error.message,
    });
  }
};

const ADDRESS_FIELDS = ['fullName', 'street', 'city', 'province', 'postalCode', 'country', 'phone'];

const applyAddressPatch = (target = {}, patch = {}) => {
  const next = { ...(target.toObject ? target.toObject() : target) };
  for (const field of ADDRESS_FIELDS) {
    if (patch[field] !== undefined) {
      next[field] = String(patch[field]).trim();
    }
  }
  return next;
};

/**
 * PUT /api/auth/profile
 * Updates the authenticated user's profile, addresses, preferences, and optionally password.
 */
const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      tagline,
      adminUserId,
      avatarUrl,
      marketingEmails,
      address,
      billingAddress,
      paymentPreferences,
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body || {};
    const user = await User.findById(req.user._id).select('+password +issuedPassword');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (email !== undefined && String(email).trim()) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
        if (duplicate) {
          return res.status(409).json({ success: false, message: 'Email is already in use.' });
        }
        user.email = normalizedEmail;
      }
    }
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }
    if (tagline !== undefined) {
      user.tagline = String(tagline).trim();
    }
    if (avatarUrl !== undefined) {
      user.avatarUrl = String(avatarUrl).trim();
    }
    if (marketingEmails !== undefined) {
      user.marketingEmails = Boolean(marketingEmails);
    }
    if (address && typeof address === 'object') {
      user.address = applyAddressPatch(user.address, address);
    }
    if (billingAddress && typeof billingAddress === 'object') {
      user.billingAddress = applyAddressPatch(user.billingAddress, billingAddress);
    }
    if (paymentPreferences && typeof paymentPreferences === 'object') {
      const allowedMethods = ['COD', 'Card', 'Escrow Pay'];
      const currentPrefs = user.paymentPreferences?.toObject
        ? user.paymentPreferences.toObject()
        : user.paymentPreferences || {};
      user.paymentPreferences = {
        defaultMethod: allowedMethods.includes(paymentPreferences.defaultMethod)
          ? paymentPreferences.defaultMethod
          : currentPrefs.defaultMethod || 'COD',
        savedNote:
          paymentPreferences.savedNote !== undefined
            ? String(paymentPreferences.savedNote).trim()
            : currentPrefs.savedNote || '',
      };
    }
    if (adminUserId !== undefined && user.role === 'admin') {
      const cleanedAdminId = String(adminUserId).trim().toUpperCase();
      if (cleanedAdminId && cleanedAdminId !== user.adminUserId) {
        const duplicateId = await User.findOne({
          adminUserId: cleanedAdminId,
          _id: { $ne: user._id },
        })
          .select('_id')
          .lean();
        if (duplicateId) {
          return res.status(409).json({
            success: false,
            message: `Admin User ID "${cleanedAdminId}" is already in use.`,
          });
        }
        user.adminUserId = cleanedAdminId;
      }
    }

    let passwordUpdated = false;
    if (newPassword !== undefined && String(newPassword).trim()) {
      const cleanedNewPass = String(newPassword).trim();
      const minPassLen = user.role === 'admin' ? 5 : 6;
      if (cleanedNewPass.length < minPassLen) {
        return res.status(400).json({
          success: false,
          message: `New password must be at least ${minPassLen} characters.`,
        });
      }
      if (
        confirmPassword !== undefined &&
        String(confirmPassword).trim() !== cleanedNewPass
      ) {
        return res.status(400).json({
          success: false,
          message: 'New password and confirmation do not match.',
        });
      }
      if (currentPassword && String(currentPassword).trim()) {
        const matches = await user.comparePassword(String(currentPassword));
        if (!matches) {
          return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
        }
      }
      user.password = cleanedNewPass;
      user.issuedPassword = cleanedNewPass;
      user.passwordLastResetAt = new Date();
      user.passwordResetBy = user.role === 'seller' ? 'seller' : 'admin';
      passwordUpdated = true;
    }

    await user.save();

    const updatedUserObj = sanitizeUser(user);
    if (user.role === 'admin' && !updatedUserObj.adminUserId) {
      updatedUserObj.adminUserId = `ADM-${String(user._id).slice(-4).toUpperCase()}`;
    }

    return res.json({
      success: true,
      message: passwordUpdated
        ? 'Admin credentials and password updated successfully.'
        : 'Profile updated successfully.',
      user: updatedUserObj,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update profile.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/admin/login
 * Dedicated Super Admin login supporting MongoDB admin accounts and .env ADMIN_EMAIL / ADMIN_USER_ID + ADMIN_PASSWORD.
 * Strictly blocks buyers (customer) and sellers from Admin access.
 */
const adminLogin = async (req, res) => {
  try {
    const { identifier, email, adminUserId, password } = req.body || {};
    const cleanId = String(identifier || email || adminUserId || '').trim();
    const cleanPassword = String(password || '');

    if (!cleanId || !cleanPassword) {
      return res.status(400).json({
        success: false,
        message: 'Admin email or Admin ID and password are required.',
      });
    }

    const existingAnyRole = await User.findOne({
      $or: [
        { email: cleanId.toLowerCase() },
        { adminUserId: cleanId.toUpperCase() },
        { vendorUserId: cleanId.toUpperCase() },
      ],
    }).select('+password');

    if (existingAnyRole && existingAnyRole.role !== 'admin') {
      return res.status(403).json({
        success: false,
        code: 'ROLE_FORBIDDEN_FOR_PORTAL',
        message: validatePortalRole('admin', existingAnyRole.role),
      });
    }

    const envAttempt = await authenticateConfiguredEnvAdmin(cleanId, cleanPassword);
    if (envAttempt?.blockedRole) {
      return res.status(403).json({
        success: false,
        code: 'ROLE_FORBIDDEN_FOR_PORTAL',
        message: validatePortalRole('admin', envAttempt.blockedRole),
      });
    }

    if (envAttempt?.adminUser) {
      const adminDoc = envAttempt.adminUser;
      const token = signToken(adminDoc);
      return res.json({
        success: true,
        message: 'Admin authentication successful.',
        token,
        user: sanitizeUser(adminDoc),
        loginCount: adminDoc.loginCount || 1,
        isFirstLogin: (adminDoc.loginCount || 1) === 1,
        routing: TERMINAL_ROUTES.admin,
      });
    }

    if (!existingAnyRole) {
      const envAdmin = getConfiguredAdminEnv();
      const envMissingNote =
        !envAdmin.email || !envAdmin.password
          ? ' Backend ADMIN_EMAIL / ADMIN_PASSWORD env variables are not set yet.'
          : '';
      return res.status(401).json({
        success: false,
        message: `Invalid Admin credentials.${envMissingNote}`,
      });
    }

    if (existingAnyRole.storeStatus === 'Suspended') {
      return res.status(403).json({
        success: false,
        message: 'Admin account suspended.',
      });
    }

    const isMatch = await existingAnyRole.comparePassword(cleanPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Admin credentials.',
      });
    }

    const updatedAdmin = await User.findByIdAndUpdate(
      existingAnyRole._id,
      { $inc: { loginCount: 1 } },
      { new: true }
    );
    const adminDoc = updatedAdmin || existingAnyRole;
    const token = signToken(adminDoc);

    return res.json({
      success: true,
      message: 'Admin authentication successful.',
      token,
      user: sanitizeUser(adminDoc),
      loginCount: adminDoc.loginCount || 1,
      isFirstLogin: (adminDoc.loginCount || 1) === 1,
      routing: TERMINAL_ROUTES.admin,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Admin login failed.',
      error: error.message,
    });
  }
};

/**
 * POST /api/auth/admin/session
 * Passwordless direct Admin session is disabled; Admin must sign in via /api/auth/admin/login.
 */
const getAdminDirectSession = async (_req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Passwordless admin session is disabled. Please sign in with Administrator credentials.',
  });
};

module.exports = {
  signupSendEmailOtp,
  signupVerifyEmailOtp,
  signupResendEmailOtp,
  registerUser,
  loginUser,
  adminLogin,
  getAdminDirectSession,
  register: registerUser,
  login: loginUser,
  getMe,
  updateProfile,
};
