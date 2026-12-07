const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const PlatformSettings = require('../models/PlatformSettings');
const BrandSettings = require('../models/BrandSettings');
const LoginPageConfig = require('../models/LoginPageConfig');
const User = require('../models/User');

const resolveTerminalFilter = (req) => {
  const requestedRole = String(req.query.role || req.body?.role || req.user.role || '').toLowerCase();
  const effectiveRole =
    req.user.role === 'admin' && ['admin', 'seller', 'customer'].includes(requestedRole)
      ? requestedRole
      : req.user.role;

  if (effectiveRole === 'admin') {
    return { recipientRole: 'admin' };
  }

  const requestedUserId = req.query.userId || req.body?.userId;
  const effectiveUserId =
    req.user.role === 'admin' && requestedUserId && mongoose.Types.ObjectId.isValid(requestedUserId)
      ? requestedUserId
      : req.user._id;

  return {
    recipientRole: effectiveRole,
    recipientId: effectiveUserId,
  };
};

/**
 * GET /api/notifications?role=&userId=
 * Returns terminal-scoped notifications ordered newest-first + unread count.
 */
const getNotifications = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database reconnecting. Notifications temporarily unavailable.',
      });
    }
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    const scopeFilter = resolveTerminalFilter(req);
    const queryFilter = { ...scopeFilter };

    if (req.query.type && req.query.type !== 'all') {
      queryFilter.type = req.query.type;
    }
    if (req.query.unreadOnly === 'true') {
      queryFilter.isRead = false;
    }

    const [notifications, unreadCount, totalCount] = await Promise.all([
      Notification.find(queryFilter).sort({ createdAt: -1 }).limit(100).lean(),
      Notification.countDocuments({ ...scopeFilter, isRead: false }),
      Notification.countDocuments(scopeFilter),
    ]);

    return res.json({
      success: true,
      notifications,
      unreadCount,
      totalCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load notifications.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification read/unread for the requesting terminal.
 */
const markNotificationRead = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const scopeFilter = resolveTerminalFilter(req);
    const nextRead = typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;

    const findFilter =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, ...scopeFilter };

    const notification = await Notification.findOneAndUpdate(
      findFilter,
      { isRead: nextRead },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientRole: notification.recipientRole,
      ...(notification.recipientRole === 'admin' ? {} : { recipientId: notification.recipientId }),
      isRead: false,
    });

    return res.json({
      success: true,
      notification,
      unreadCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update notification status.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications in the active terminal as read.
 */
const markAllNotificationsRead = async (req, res) => {
  try {
    const scopeFilter = resolveTerminalFilter(req);
    const result = await Notification.updateMany(
      { ...scopeFilter, isRead: false },
      { $set: { isRead: true } }
    );

    return res.json({
      success: true,
      modifiedCount: result.modifiedCount || 0,
      unreadCount: 0,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/notifications/:id
 */
const deleteNotification = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const scopeFilter = resolveTerminalFilter(req);
    const findFilter =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, ...scopeFilter };

    const deleted = await Notification.findOneAndDelete(findFilter).lean();
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({ ...scopeFilter, isRead: false });

    return res.json({
      success: true,
      deletedId: req.params.id,
      unreadCount,
      message: 'Notification deleted.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete notification.',
      error: error.message,
    });
  }
};

/**
 * GET /api/admin/settings
 */
const getSettings = async (req, res) => {
  try {
    let settings = await PlatformSettings.findOne({ singletonKey: 'GLOBAL_SETTINGS' }).lean();
    if (!settings) {
      const created = await PlatformSettings.create({ singletonKey: 'GLOBAL_SETTINGS' });
      settings = created.toObject();
    }

    return res.json({
      success: true,
      settings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch platform settings.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/admin/settings
 */
const updateSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const { currentPassword, newPassword } = body;

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.',
        });
      }
      if (String(newPassword).length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters.',
        });
      }
      const adminUser = await User.findById(req.user._id).select('+password');
      if (!adminUser) {
        return res.status(404).json({ success: false, message: 'Admin user not found.' });
      }
      const matches = await adminUser.comparePassword(currentPassword);
      if (!matches) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect.',
        });
      }
      adminUser.password = newPassword;
      await adminUser.save();
    }

    const updates = {};
    if (body.platformName !== undefined) {
      updates.platformName = String(body.platformName).trim() || 'Trusify';
    }
    if (body.brandLogoUrl !== undefined) {
      updates.brandLogoUrl = String(body.brandLogoUrl).trim();
    }
    if (body.browserTabTitle !== undefined) {
      updates.browserTabTitle =
        String(body.browserTabTitle).trim() || 'Trusify — Super Admin Command Center';
    }
    if (body.supportEmail !== undefined) {
      updates.supportEmail = String(body.supportEmail).trim().toLowerCase();
    }
    if (body.currency !== undefined) {
      updates.currency = String(body.currency).trim().toUpperCase() || 'PKR';
    }
    if (typeof body.maintenanceMode === 'boolean') {
      updates.maintenanceMode = body.maintenanceMode;
      updates.storefrontStatus = body.maintenanceMode ? 'Maintenance' : 'Live';
    } else if (body.storefrontStatus === 'Live' || body.storefrontStatus === 'Maintenance') {
      updates.storefrontStatus = body.storefrontStatus;
      updates.maintenanceMode = body.storefrontStatus === 'Maintenance';
    }

    const commissionRateVal =
      body.defaultCommissionRate !== undefined
        ? body.defaultCommissionRate
        : body.defaultCommissionPct;
    if (commissionRateVal !== undefined) {
      updates.defaultCommissionRate = Math.min(50, Math.max(0, Number(commissionRateVal) || 0));
    }

    const payoutThresholdVal =
      body.minPayoutThreshold !== undefined
        ? body.minPayoutThreshold
        : body.minPayoutThresholdPkr;
    if (payoutThresholdVal !== undefined) {
      updates.minPayoutThreshold = Math.max(0, Number(payoutThresholdVal) || 0);
    }

    if (body.monthlyPayoutDay !== undefined) {
      updates.monthlyPayoutDay = Math.min(28, Math.max(1, Number(body.monthlyPayoutDay) || 1));
    }
    if (typeof body.aiAutoFlagEnabled === 'boolean') {
      updates.aiAutoFlagEnabled = body.aiAutoFlagEnabled;
    }

    const aiThresholdVal =
      body.aiSentimentThreshold !== undefined
        ? body.aiSentimentThreshold
        : body.aiAutoFlagThreshold;
    if (aiThresholdVal !== undefined) {
      updates.aiSentimentThreshold = Math.min(100, Math.max(0, Number(aiThresholdVal) || 0));
    }

    const couriersVal =
      Array.isArray(body.activeCouriers)
        ? body.activeCouriers
        : Array.isArray(body.enabledCouriers)
        ? body.enabledCouriers
        : undefined;
    if (couriersVal) {
      updates.activeCouriers = couriersVal.map((c) => String(c).trim()).filter(Boolean);
    }

    if (typeof body.codEnabled === 'boolean') updates.codEnabled = body.codEnabled;
    if (typeof body.onlinePaymentEnabled === 'boolean') {
      updates.onlinePaymentEnabled = body.onlinePaymentEnabled;
    }
    if (typeof body.requireAdmin2FA === 'boolean') updates.requireAdmin2FA = body.requireAdmin2FA;
    if (body.sessionTimeoutMinutes !== undefined) {
      updates.sessionTimeoutMinutes = Math.min(
        1440,
        Math.max(15, Number(body.sessionTimeoutMinutes) || 120)
      );
    }

    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL_SETTINGS' },
      { $set: updates, $setOnInsert: { singletonKey: 'GLOBAL_SETTINGS' } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    // Keep BrandSettings and LoginPageConfig synchronized with Website & Brand edits
    const brandSync = {};
    const loginSync = {};
    if (updates.platformName !== undefined) {
      brandSync.mainBrandName = updates.platformName;
      brandSync.loginPageBrandName = updates.platformName;
      loginSync.brandName = updates.platformName;
    }
    if (updates.brandLogoUrl !== undefined) {
      brandSync.brandLogoUrl = updates.brandLogoUrl;
      brandSync.loginLogoUrl = updates.brandLogoUrl;
      loginSync.brandLogoUrl = updates.brandLogoUrl;
    }
    if (updates.browserTabTitle !== undefined) {
      brandSync.adminTerminalName = updates.browserTabTitle;
      brandSync.loginBrowserTabTitle = updates.browserTabTitle;
      loginSync.browserTabTitle = updates.browserTabTitle;
    }
    if (updates.supportEmail !== undefined) {
      brandSync.supportEmail = updates.supportEmail;
    }
    if (updates.currency !== undefined) {
      brandSync.currencySymbol = updates.currency;
    }
    if (typeof updates.maintenanceMode === 'boolean') {
      brandSync.maintenanceMode = updates.maintenanceMode;
    }

    await Promise.all([
      Object.keys(brandSync).length > 0
        ? BrandSettings.findOneAndUpdate(
            { singletonKey: 'GLOBAL_BRAND_SETTINGS' },
            { $set: brandSync, $setOnInsert: { singletonKey: 'GLOBAL_BRAND_SETTINGS' } },
            { upsert: true }
          ).catch(() => {})
        : Promise.resolve(),
      Object.keys(loginSync).length > 0
        ? LoginPageConfig.findOneAndUpdate(
            { singletonKey: 'LOGIN_PAGE_CONFIG' },
            { $set: loginSync, $setOnInsert: { singletonKey: 'LOGIN_PAGE_CONFIG' } },
            { upsert: true }
          ).catch(() => {})
        : Promise.resolve(),
    ]);

    return res.json({
      success: true,
      message: newPassword
        ? 'Platform settings & admin password updated.'
        : 'Platform settings saved successfully.',
      settings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update platform settings.',
      error: error.message,
    });
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getSettings,
  updateSettings,
};
