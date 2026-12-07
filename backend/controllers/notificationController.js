const mongoose = require('mongoose');
const Notification = require('../models/Notification');

const resolveScopeFilter = (req) => {
  const requestedRole = String(req.query.role || req.body?.role || '').toLowerCase();
  const requestedUserId = req.query.userId || req.body?.userId || '';

  // Sellers can ONLY access their own seller-scoped notifications
  if (req.user.role === 'seller' || requestedRole === 'seller') {
    const targetVendorId =
      req.user.role === 'admin' && mongoose.Types.ObjectId.isValid(requestedUserId)
        ? new mongoose.Types.ObjectId(requestedUserId)
        : req.user._id;

    return {
      isSellerScope: true,
      baseFilter: {
        recipientRole: 'seller',
        recipientId: targetVendorId,
      },
    };
  }

  // Admin scope excludes seller-private alerts
  return {
    isSellerScope: false,
    baseFilter: {
      recipientRole: { $ne: 'seller' },
    },
  };
};

/**
 * GET /api/notifications?role=seller&userId=<vendorId>
 * Returns strictly scoped notifications for the authenticated seller or admin.
 */
const getScopedNotifications = async (req, res) => {
  try {
    const { type, unreadOnly } = req.query;
    const { baseFilter } = resolveScopeFilter(req);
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
 * PATCH /api/notifications/:id/read
 * Marks a single scoped notification as read/unread.
 */
const markScopedNotificationRead = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const { baseFilter } = resolveScopeFilter(req);
    const nextRead = typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, ...baseFilter },
      { isRead: nextRead },
      { new: true }
    ).lean();

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({ ...baseFilter, isRead: false });

    return res.json({
      success: true,
      notification,
      unreadCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update notification.',
      error: error.message,
    });
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications within the caller's scope as read.
 */
const markAllScopedNotificationsRead = async (req, res) => {
  try {
    const { baseFilter } = resolveScopeFilter(req);
    const result = await Notification.updateMany(
      { ...baseFilter, isRead: false },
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
      message: 'Failed to mark notifications as read.',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/notifications/:id
 * Deletes a single notification inside the caller's scope.
 */
const deleteScopedNotification = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID.' });
    }

    const { baseFilter } = resolveScopeFilter(req);
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      ...baseFilter,
    }).lean();

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    const unreadCount = await Notification.countDocuments({ ...baseFilter, isRead: false });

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

module.exports = {
  getScopedNotifications,
  markScopedNotificationRead,
  markAllScopedNotificationsRead,
  deleteScopedNotification,
};
