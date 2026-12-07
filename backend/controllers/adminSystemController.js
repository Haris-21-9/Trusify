const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const PlatformSettings = require('../models/PlatformSettings');
const User = require('../models/User');

/**
 * GET /api/admin/notifications
 * Returns notifications ordered newest-first along with unread counts.
 */
const getNotifications = async (req, res) => {
  try {
    const { type, unreadOnly } = req.query;
    const baseFilter = { recipientRole: { $ne: 'seller' } };
    const filter = { ...baseFilter };

    if (type && type !== 'all') {
      filter.type = type;
    }
    if (unreadOnly === 'true') {
      filter.isRead = false;
    }

    const [notifications, unreadCount, totalCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(100).lean(),
      Notification.countDocuments({ ...baseFilter, isRead: false }),
      Notification.countDocuments(baseFilter),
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
 * PATCH /api/admin/notifications/:id/read
 * Marks a single notification as read (or toggles/sets via req.body.isRead).
 */
const markNotificationRead = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const nextRead =
      typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;

    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: nextRead },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientRole: { $ne: 'seller' },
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
 * PATCH /api/admin/notifications/read-all
 * Marks all unread notifications as read.
 */
const markAllNotificationsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      { recipientRole: { $ne: 'seller' }, isRead: false },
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
 * DELETE /api/admin/notifications/:id
 * Deletes a single notification from MongoDB.
 */
const deleteNotification = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const deleted = await Notification.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({
      recipientRole: { $ne: 'seller' },
      isRead: false,
    });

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
 * Loads the singleton PlatformSettings document (creates defaults if absent).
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
 * Updates singleton PlatformSettings and optionally updates admin password.
 */
const updateSettings = async (req, res) => {
  try {
    const {
      platformName,
      supportEmail,
      currency,
      storefrontStatus,
      maintenanceMode,
      defaultCommissionPct,
      minPayoutThresholdPkr,
      monthlyPayoutDay,
      aiAutoFlagEnabled,
      aiAutoFlagThreshold,
      enabledCouriers,
      codEnabled,
      onlinePaymentEnabled,
      requireAdmin2FA,
      enforceBuyerWhatsapp2FA,
      enforceSellerWhatsapp2FA,
      sessionTimeoutMinutes,
      currentPassword,
      newPassword,
    } = req.body || {};

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.',
        });
      }
      if (String(newPassword).length < 5) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 5 characters.',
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
    if (platformName !== undefined) updates.platformName = String(platformName).trim() || 'Trusify';
    if (supportEmail !== undefined) updates.supportEmail = String(supportEmail).trim().toLowerCase();
    if (currency !== undefined) updates.currency = String(currency).trim().toUpperCase() || 'PKR';
    if (typeof maintenanceMode === 'boolean') {
      updates.maintenanceMode = maintenanceMode;
      updates.storefrontStatus = maintenanceMode ? 'Maintenance' : 'Live';
    } else if (storefrontStatus === 'Live' || storefrontStatus === 'Maintenance') {
      updates.storefrontStatus = storefrontStatus;
      updates.maintenanceMode = storefrontStatus === 'Maintenance';
    }
    if (defaultCommissionPct !== undefined) {
      updates.defaultCommissionPct = Math.min(50, Math.max(0, Number(defaultCommissionPct) || 0));
    }
    if (minPayoutThresholdPkr !== undefined) {
      updates.minPayoutThresholdPkr = Math.max(0, Number(minPayoutThresholdPkr) || 0);
    }
    if (monthlyPayoutDay !== undefined) {
      updates.monthlyPayoutDay = Math.min(28, Math.max(1, Number(monthlyPayoutDay) || 1));
    }
    if (typeof aiAutoFlagEnabled === 'boolean') updates.aiAutoFlagEnabled = aiAutoFlagEnabled;
    if (aiAutoFlagThreshold !== undefined) {
      updates.aiAutoFlagThreshold = Math.min(100, Math.max(0, Number(aiAutoFlagThreshold) || 0));
    }
    if (Array.isArray(enabledCouriers)) {
      updates.enabledCouriers = enabledCouriers.map((c) => String(c).trim()).filter(Boolean);
    }
    if (typeof codEnabled === 'boolean') updates.codEnabled = codEnabled;
    if (typeof onlinePaymentEnabled === 'boolean') updates.onlinePaymentEnabled = onlinePaymentEnabled;
    if (typeof requireAdmin2FA === 'boolean') updates.requireAdmin2FA = requireAdmin2FA;
    if (typeof enforceBuyerWhatsapp2FA === 'boolean') {
      updates.enforceBuyerWhatsapp2FA = enforceBuyerWhatsapp2FA;
    }
    if (typeof enforceSellerWhatsapp2FA === 'boolean') {
      updates.enforceSellerWhatsapp2FA = enforceSellerWhatsapp2FA;
    }
    if (sessionTimeoutMinutes !== undefined) {
      updates.sessionTimeoutMinutes = Math.min(1440, Math.max(15, Number(sessionTimeoutMinutes) || 120));
    }

    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL_SETTINGS' },
      { $set: updates, $setOnInsert: { singletonKey: 'GLOBAL_SETTINGS' } },
      { new: true, upsert: true, runValidators: true }
    ).lean();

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
