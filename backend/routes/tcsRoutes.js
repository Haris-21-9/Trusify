const express = require('express');
const router = express.Router();
const {
  getTcsConfig,
  updateTcsConfig,
  testTcsAuthConnection,
  listTcsCities,
  listTcsAreas,
  listTcsCostCenters,
  registerVendorCostCenter,
  bookTcsRiderForSubOrder,
  downloadTcsLabelPdf,
  cancelTcsShipment,
  dispatchReverseTcsRider,
  trackTcsByCn,
} = require('../controllers/tcsLogisticsController');
const { protect, optionalProtect, authorizeRoles } = require('../middleware/authMiddleware');

// Public / buyer tracking & PK city/area setup lookups
router.get('/track/:cn', optionalProtect, trackTcsByCn);
router.get('/cities', optionalProtect, listTcsCities);
router.get('/areas', optionalProtect, listTcsAreas);

// Admin master TCS configuration & token testing
router.get('/config', protect, authorizeRoles('admin'), getTcsConfig);
router.put('/config', protect, authorizeRoles('admin'), updateTcsConfig);
router.post('/test-auth', protect, authorizeRoles('admin'), testTcsAuthConnection);

// Seller & Admin cost center setup, rider booking, label PDF, cancel & reverse pickup
router.get('/cost-centers', protect, authorizeRoles('admin', 'seller'), listTcsCostCenters);
router.post('/cost-center', protect, authorizeRoles('admin', 'seller'), registerVendorCostCenter);
router.post('/book/:subOrderId', protect, authorizeRoles('admin', 'seller'), bookTcsRiderForSubOrder);
router.get('/label/:consignmentno', protect, authorizeRoles('admin', 'seller'), downloadTcsLabelPdf);
router.post('/cancel/:subOrderId', protect, authorizeRoles('admin', 'seller'), cancelTcsShipment);
router.post('/reverse/:subOrderId', protect, authorizeRoles('admin'), dispatchReverseTcsRider);

module.exports = router;
