const express = require('express');
const router = express.Router();
const {
  getOverview,
  updateVendorStatus,
  getReturnAnalytics,
  updateReturnStatus,
  resolveAlert,
  getVendorTerminals,
  launchVendorTerminal,
} = require('../controllers/adminController');
const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getSettings,
  updateSettings,
} = require('../controllers/systemController');
const {
  getAdminTheme,
  updateAdminTheme,
  resetAdminTheme,
} = require('../controllers/adminThemeController');
const {
  getAllVendorsForAdmin,
  provisionVendorCredentials,
  adminUpdateVendorCredentials,
} = require('../controllers/vendorManagementController');
const { getAdminBuyers } = require('../controllers/adminBuyersController');
const {
  deleteVendor,
  deleteBuyer,
  deleteProductCascade,
  deleteOrderCascade,
  clearAllNotifications,
  wipeSeededData,
  wipeAllMarketplaceData,
} = require('../controllers/databaseCleanupController');
const {
  getVisitorInsights,
  getAdminTradeIns,
  updateTradeInStatus,
} = require('../controllers/insightsAndFeaturesController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getOverview);
router.get('/visitors/insights', getVisitorInsights);
router.get('/trade-ins', getAdminTradeIns);
router.patch('/trade-ins/:tradeInId', updateTradeInStatus);

router.get('/buyers', getAdminBuyers);
router.delete('/buyers/:buyerId', deleteBuyer);

router.get('/vendors/manage', getAllVendorsForAdmin);
router.post('/vendors/provision', provisionVendorCredentials);
router.patch('/vendors/:vendorId/credentials', adminUpdateVendorCredentials);
router.get('/vendors/terminals', getVendorTerminals);
router.post('/vendors/:vendorId/launch-terminal', launchVendorTerminal);
router.patch('/vendors/:vendorId/status', updateVendorStatus);
router.delete('/vendors/:vendorId', deleteVendor);

router.delete('/products/:productId', deleteProductCascade);
router.delete('/orders/:orderId', deleteOrderCascade);

router.get('/returns', getReturnAnalytics);
router.patch('/returns/:subOrderId', updateReturnStatus);
router.patch('/alerts/:reviewId/resolve', resolveAlert);

router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);
router.delete('/notifications/clear-all', clearAllNotifications);
router.delete('/notifications/:id', deleteNotification);

router.delete('/database/wipe-seeded', wipeSeededData);
router.delete('/database/wipe-all', wipeAllMarketplaceData);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);

router.get('/theme', getAdminTheme);
router.put('/theme', updateAdminTheme);
router.post('/theme/reset', resetAdminTheme);

module.exports = router;
