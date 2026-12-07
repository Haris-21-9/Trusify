const mongoose = require('mongoose');
const User = require('../models/User');
const { notifyTerminals } = require('../utils/notifyTerminals');
const { fetchPerVendorStats } = require('../utils/vendorStatsHelper');

const generateVendorUserIdCandidate = () => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `VND-${randomDigits}`;
};

const ensureUniqueVendorUserId = async (preferredId = '') => {
  const cleaned = String(preferredId || '').trim().toUpperCase();
  if (cleaned) {
    const existing = await User.findOne({ vendorUserId: cleaned }).select('_id').lean();
    if (existing) {
      const err = new Error(`Vendor User ID "${cleaned}" is already assigned.`);
      err.statusCode = 409;
      throw err;
    }
    return cleaned;
  }

  for (let attempt = 0; attempt < 15; attempt += 1) {
    const candidate = generateVendorUserIdCandidate();
    // eslint-disable-next-line no-await-in-loop
    const taken = await User.findOne({ vendorUserId: candidate }).select('_id').lean();
    if (!taken) return candidate;
  }
  return `VND-${Date.now().toString().slice(-5)}`;
};

const mapVendorResponse = (vendor, metrics = {}) => {
  const fallbackCode = `VND-${String(vendor._id).slice(-4).toUpperCase()}`;
  const rawStatus = vendor.storeStatus || 'Pending';
  const uiStatus = rawStatus === 'Active' ? 'Approved' : rawStatus;
  const rawRate = Number(vendor.commissionRate ?? 0.1);
  const commissionRatePct = rawRate > 0 && rawRate <= 1 ? Math.round(rawRate * 100) : rawRate;
  const netBalanceOwed = Number(metrics?.netBalanceOwed ?? 0);

  return {
    _id: vendor._id,
    vendorUserId: vendor.vendorUserId || fallbackCode,
    storeCode: vendor.storeCode || `STR-${String(vendor._id).slice(-5).toUpperCase()}`,
    name: vendor.name || 'Vendor',
    ownerName: vendor.name || 'Vendor',
    storeName: vendor.storeName || vendor.name || 'Unnamed Store',
    email: vendor.email || '',
    phone: vendor.phone || '',
    whatsappNumber: vendor.whatsappNumber || vendor.phone || '',
    isWhatsAppVerified: Boolean(vendor.isWhatsAppVerified),
    isEmailVerified: Boolean(vendor.isEmailVerified),
    last2FaVerifiedAt: vendor.last2FaVerifiedAt || null,
    category: vendor.categoryFocus || 'General',
    categoryFocus: vendor.categoryFocus || '',
    city: vendor.address?.city || 'Lahore',
    storeStatus: rawStatus,
    status: uiStatus,
    isFlagged: Boolean(vendor.isFlagged),
    flagReason: vendor.flagReason || '',
    aiSummary: vendor.flagReason || '',
    issuedPassword: vendor.issuedPassword || '',
    passwordLastResetAt: vendor.passwordLastResetAt || null,
    passwordResetBy: vendor.passwordResetBy || (vendor.issuedPassword ? 'admin' : null),
    grossSales: Number(metrics?.grossSales ?? 0),
    commissionDeducted: Number(metrics?.commissionDeducted ?? 0),
    netBalanceOwed,
    pendingPayout: netBalanceOwed,
    settledPayouts: Number(metrics?.settledPayouts ?? 0),
    orderCount: Number(metrics?.orderCount ?? 0),
    totalOrders: Number(metrics?.orderCount ?? 0),
    productCount: Number(metrics?.productCount ?? 0),
    returnRate: metrics?.returnRate || '0%',
    commissionRate: commissionRatePct,
    sentimentScore: Number(metrics?.sentimentScore ?? 0),
    rating: Number(metrics?.rating ?? 0),
    createdAt: vendor.createdAt,
    updatedAt: vendor.updatedAt,
  };
};

/**
 * GET /api/admin/vendors/manage
 * Returns all registered seller accounts with issued credentials & password reset audit metadata.
 */
const getAllVendorsForAdmin = async (_req, res) => {
  try {
    const [sellers, vendorStats] = await Promise.all([
      User.find({ role: 'seller' })
        .select('-password +issuedPassword')
        .sort({ createdAt: -1 })
        .lean(),
      fetchPerVendorStats(),
    ]);

    const vendors = sellers.map((seller) =>
      mapVendorResponse(seller, vendorStats.getVendorMetrics(seller))
    );

    return res.json({
      success: true,
      vendors,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load managed vendors.',
      error: error.message,
    });
  }
};

/**
 * POST /api/admin/vendors/provision
 * Creates a new seller account with assigned Vendor User ID, bcrypt login password, and synced issuedPassword.
 */
const provisionVendorCredentials = async (req, res) => {
  try {
    const {
      vendorUserId,
      ownerName,
      name,
      storeName,
      email,
      password,
      phone = '',
      categoryFocus = 'General',
      city = 'Lahore',
      storeStatus = 'Active',
    } = req.body || {};

    const resolvedName = String(ownerName || name || '').trim();
    const resolvedStoreName = String(storeName || resolvedName || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const rawPassword = String(password || '').trim();

    if (!resolvedName || !resolvedStoreName || !normalizedEmail || !rawPassword) {
      return res.status(400).json({
        success: false,
        message: 'Owner name, store name, login email, and initial password are required.',
      });
    }

    if (rawPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Initial password must be at least 6 characters.',
      });
    }

    const emailTaken = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (emailTaken) {
      return res.status(409).json({
        success: false,
        message: 'A user account with this email already exists.',
      });
    }

    const assignedVendorId = await ensureUniqueVendorUserId(vendorUserId);
    const validStatus = ['Pending', 'Active', 'Suspended', 'Flagged'].includes(storeStatus)
      ? storeStatus
      : 'Active';

    const vendor = await User.create({
      name: resolvedName,
      email: normalizedEmail,
      password: rawPassword,
      issuedPassword: rawPassword,
      passwordLastResetAt: new Date(),
      passwordResetBy: 'admin',
      role: 'seller',
      isEmailVerified: true,
      vendorUserId: assignedVendorId,
      storeName: resolvedStoreName,
      storeCode: assignedVendorId.replace(/^VND-/, 'STR-'),
      phone: String(phone).trim(),
      categoryFocus: String(categoryFocus).trim() || 'General',
      address: {
        city: String(city).trim() || 'Lahore',
        country: 'Pakistan',
      },
      storeStatus: validStatus,
    });

    await notifyTerminals([
      {
        recipientRole: 'seller',
        recipientId: vendor._id,
        type: 'vendor_kyc',
        title: `Vendor Credentials Issued (${assignedVendorId})`,
        message: `Super Admin provisioned your store "${resolvedStoreName}". Review your Vendor User ID and synced password in Seller Profile.`,
        severity: 'info',
        targetRoute: 'profile',
        referenceId: String(vendor._id),
      },
    ]);

    const vendorObj = await User.findById(vendor._id)
      .select('-password +issuedPassword')
      .lean();

    return res.status(201).json({
      success: true,
      message: `Vendor ${assignedVendorId} provisioned and notified.`,
      vendor: mapVendorResponse(vendorObj),
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to provision vendor credentials.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/admin/vendors/:vendorId/credentials
 * Allows Super Admin to assign/update an existing vendor's Vendor User ID, email, store details, status, or reset password.
 */
const adminUpdateVendorCredentials = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }

    const vendor = await User.findById(vendorId).select('+password +issuedPassword');
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    const {
      vendorUserId,
      ownerName,
      name,
      storeName,
      email,
      password,
      phone,
      categoryFocus,
      city,
      storeStatus,
    } = req.body || {};

    if (vendorUserId !== undefined) {
      const cleanedId = String(vendorUserId).trim().toUpperCase();
      if (cleanedId && cleanedId !== vendor.vendorUserId) {
        const duplicateId = await User.findOne({
          vendorUserId: cleanedId,
          _id: { $ne: vendor._id },
        })
          .select('_id')
          .lean();
        if (duplicateId) {
          return res.status(409).json({
            success: false,
            message: `Vendor User ID "${cleanedId}" is already assigned to another vendor.`,
          });
        }
        vendor.vendorUserId = cleanedId;
      }
    }

    if (email !== undefined && String(email).trim()) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail !== vendor.email) {
        const duplicateEmail = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: vendor._id },
        })
          .select('_id')
          .lean();
        if (duplicateEmail) {
          return res.status(409).json({
            success: false,
            message: 'Another account already uses this email address.',
          });
        }
        vendor.email = normalizedEmail;
      }
    }

    const resolvedName = ownerName !== undefined ? ownerName : name;
    if (resolvedName !== undefined && String(resolvedName).trim()) {
      vendor.name = String(resolvedName).trim();
    }
    if (storeName !== undefined && String(storeName).trim()) {
      vendor.storeName = String(storeName).trim();
    }
    if (phone !== undefined) {
      vendor.phone = String(phone).trim();
    }
    if (categoryFocus !== undefined) {
      vendor.categoryFocus = String(categoryFocus).trim();
    }
    if (city !== undefined) {
      vendor.address = {
        ...(vendor.address?.toObject ? vendor.address.toObject() : vendor.address || {}),
        city: String(city).trim() || 'Lahore',
      };
    }
    if (storeStatus && ['Pending', 'Active', 'Suspended', 'Flagged'].includes(storeStatus)) {
      vendor.storeStatus = storeStatus;
      vendor.isFlagged = storeStatus === 'Flagged' || storeStatus === 'Suspended';
    }

    let passwordUpdated = false;
    if (password !== undefined && String(password).trim()) {
      const rawPassword = String(password).trim();
      if (rawPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters.',
        });
      }
      vendor.password = rawPassword;
      vendor.issuedPassword = rawPassword;
      vendor.passwordLastResetAt = new Date();
      vendor.passwordResetBy = 'admin';
      passwordUpdated = true;
    }

    await vendor.save();

    await notifyTerminals([
      {
        recipientRole: 'seller',
        recipientId: vendor._id,
        type: 'system',
        title: passwordUpdated
          ? 'Credentials Updated by Admin'
          : 'Vendor Profile Updated by Admin',
        message: passwordUpdated
          ? `Super Admin updated your portal password (${vendor.vendorUserId || 'Vendor Account'}). View your active credentials in Seller Profile.`
          : `Super Admin updated your store account details (${vendor.vendorUserId || 'Vendor Account'}).`,
        severity: passwordUpdated ? 'warning' : 'info',
        targetRoute: 'profile',
        referenceId: String(vendor._id),
      },
    ]);

    const updated = await User.findById(vendor._id)
      .select('-password +issuedPassword')
      .lean();

    return res.json({
      success: true,
      message: passwordUpdated
        ? 'Vendor credentials updated and synced.'
        : 'Vendor account updated successfully.',
      vendor: mapVendorResponse(updated),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update vendor credentials.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/seller/:vendorId/reset-password
 * Self-service password reset from Seller Profile; hashes password for login, syncs issuedPassword to MongoDB,
 * sets passwordResetBy = 'seller', and alerts Super Admin immediately.
 */
const sellerResetOwnPassword = async (req, res) => {
  try {
    const { vendorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId format.' });
    }

    if (req.user.role !== 'admin' && req.user._id.toString() !== vendorId) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only reset your own vendor password.',
      });
    }

    const { newPassword, confirmPassword } = req.body || {};
    const cleanedPassword = String(newPassword || '').trim();

    if (!cleanedPassword || cleanedPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters.',
      });
    }

    if (
      confirmPassword !== undefined &&
      cleanedPassword !== String(confirmPassword).trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.',
      });
    }

    const vendor = await User.findById(vendorId).select('+password +issuedPassword');
    if (!vendor || vendor.role !== 'seller') {
      return res.status(404).json({ success: false, message: 'Seller account not found.' });
    }

    const resetAt = new Date();
    vendor.password = cleanedPassword;
    vendor.issuedPassword = cleanedPassword;
    vendor.passwordLastResetAt = resetAt;
    vendor.passwordResetBy = 'seller';
    await vendor.save();

    const displayId =
      vendor.vendorUserId ||
      vendor.storeCode ||
      `VND-${String(vendor._id).slice(-4).toUpperCase()}`;

    await notifyTerminals([
      {
        recipientRole: 'admin',
        type: 'vendor_kyc',
        title: `Password Reset by Seller (${displayId})`,
        message: `${vendor.storeName || vendor.name} (${vendor.email}) reset their Seller Portal password. New credential has been synced to Vendor Management.`,
        severity: 'warning',
        targetRoute: 'vendors',
        referenceId: String(vendor._id),
      },
      {
        recipientRole: 'seller',
        recipientId: vendor._id,
        type: 'system',
        title: 'Password Reset Synced to Admin',
        message: 'Your new password is active and synced with the Admin Command Center.',
        severity: 'success',
        targetRoute: 'profile',
        referenceId: String(vendor._id),
      },
    ]);

    return res.json({
      success: true,
      message: 'Password updated and synced to Admin Console.',
      credentials: {
        vendorUserId: displayId,
        email: vendor.email,
        issuedPassword: cleanedPassword,
        passwordLastResetAt: resetAt,
        passwordResetBy: 'seller',
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reset vendor password.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllVendorsForAdmin,
  provisionVendorCredentials,
  adminUpdateVendorCredentials,
  sellerResetOwnPassword,
};
