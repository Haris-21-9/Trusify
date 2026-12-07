const Notification = require('../models/Notification');

/**
 * Fans out notifications to one or more terminals (admin, seller, customer) in a single insertMany call.
 * Errors are caught so primary business transactions (checkout, dispatch, reviews, KYC) never fail.
 */
const notifyTerminals = async (alertsArray = []) => {
  if (!Array.isArray(alertsArray) || alertsArray.length === 0) return [];

  const docs = alertsArray
    .filter((item) => item && item.recipientRole && item.title && item.message)
    .map((item) => ({
      recipientRole: item.recipientRole,
      recipientId: item.recipientRole === 'admin' ? null : item.recipientId || null,
      type: item.type || 'system',
      title: String(item.title).trim(),
      message: String(item.message).trim(),
      severity: item.severity || 'info',
      isRead: false,
      targetRoute: item.targetRoute || (item.recipientRole === 'admin' ? 'overview' : item.recipientRole === 'seller' ? 'orders' : 'tracking'),
      referenceId: item.referenceId ? String(item.referenceId) : '',
      metadata: item.metadata || {},
    }));

  if (docs.length === 0) return [];

  try {
    return await Notification.insertMany(docs, { ordered: false });
  } catch (error) {
    console.error('[notifyTerminals] Failed to insert notifications:', error.message);
    return [];
  }
};

module.exports = { notifyTerminals };
