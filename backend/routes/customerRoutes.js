const express = require('express');
const router = express.Router();
const {
  getProducts,
  getCategories,
  getProductById,
  getPublicReviews,
  subscribeNewsletter,
  checkout,
  getCustomerOrders,
  trackParcel,
  requestReturn,
  submitReview,
  getCustomerAccountOverview,
  toggleFollowStore,
} = require('../controllers/customerController');
const {
  trackVisitorSession,
  cancelCustomerSubOrder,
  getSmartCloset,
  addClosetItem,
  deleteClosetItem,
  getTradeInQuote,
  submitTradeIn,
  getMyTradeIns,
} = require('../controllers/insightsAndFeaturesController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Public catalog, reviews, newsletter, visitor tracking & live parcel tracking
router.get('/products', getProducts);
router.get('/categories', getCategories);
router.get('/products/:productId', getProductById);
router.get('/reviews', getPublicReviews);
router.post('/newsletter', subscribeNewsletter);
router.post('/visitors/track', trackVisitorSession);
router.get('/track/:trackingNumber', trackParcel);

// Authenticated customer endpoints
router.get('/account-overview', protect, authorizeRoles('customer', 'admin'), getCustomerAccountOverview);
router.post('/stores/:sellerId/follow', protect, authorizeRoles('customer', 'admin'), toggleFollowStore);
router.post('/checkout', protect, authorizeRoles('customer', 'admin'), checkout);
router.get('/orders', protect, authorizeRoles('customer', 'admin'), getCustomerOrders);
router.post('/orders/:subOrderId/cancel', protect, authorizeRoles('customer', 'admin'), cancelCustomerSubOrder);
router.post('/orders/:subOrderId/return', protect, authorizeRoles('customer', 'admin'), requestReturn);
router.post('/reviews', protect, authorizeRoles('customer', 'admin'), submitReview);

// Smart Closet & Real-Time AI Trade-In / Upgrade endpoints
router.get('/closet', protect, authorizeRoles('customer', 'admin'), getSmartCloset);
router.post('/closet', protect, authorizeRoles('customer', 'admin'), addClosetItem);
router.delete('/closet/:itemId', protect, authorizeRoles('customer', 'admin'), deleteClosetItem);
router.post('/trade-in/quote', protect, authorizeRoles('customer', 'admin'), getTradeInQuote);
router.post('/trade-in', protect, authorizeRoles('customer', 'admin'), submitTradeIn);
router.get('/trade-in', protect, authorizeRoles('customer', 'admin'), getMyTradeIns);

module.exports = router;
