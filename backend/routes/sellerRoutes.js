const express = require('express');
const router = express.Router();
const {
  bootstrapSellerTerminal,
  returnToAdminConsole,
  getDashboard,
  getSellerOrders,
  dispatchVendorSubOrder,
  getSellerProducts,
  createVendorProduct,
  updateProduct,
  deleteProduct,
  getSellerSettings,
  updateSellerSettings,
  updateSellerProfile,
  getSellerPageTheme,
  updateSellerPageTheme,
  resetSellerPageTheme,
} = require('../controllers/sellerController');
const {
  sellerResetOwnPassword,
} = require('../controllers/vendorManagementController');
const {
  registerVendorCostCenter,
  bookTcsRiderForSubOrder,
} = require('../controllers/tcsLogisticsController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('seller', 'admin'));

router.get('/session/bootstrap/:vendorId', bootstrapSellerTerminal);
router.post('/return-to-admin', returnToAdminConsole);

router.get('/:sellerId/dashboard', getDashboard);
router.get('/:sellerId/orders', getSellerOrders);
router.post('/:vendorId/orders/:subOrderId/book-tcs', bookTcsRiderForSubOrder);
router.patch('/orders/:subOrderId/dispatch', dispatchVendorSubOrder);

router.get('/:sellerId/products', getSellerProducts);
router.post('/products', createVendorProduct);
router.post('/:vendorId/products', createVendorProduct);
router.put('/products/:productId', updateProduct);
router.delete('/products/:productId', deleteProduct);
router.delete('/:vendorId/products/:productId', deleteProduct);

router.get('/:vendorId/settings', getSellerSettings);
router.put('/:vendorId/settings', updateSellerSettings);
router.post('/:vendorId/tcs-cost-center', registerVendorCostCenter);
router.put('/:vendorId/profile', updateSellerProfile);
router.patch('/:vendorId/reset-password', sellerResetOwnPassword);

router.get('/:vendorId/theme', getSellerPageTheme);
router.put('/:vendorId/theme', updateSellerPageTheme);
router.post('/:vendorId/theme/reset', resetSellerPageTheme);

module.exports = router;
