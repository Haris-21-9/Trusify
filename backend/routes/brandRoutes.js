const express = require('express');
const router = express.Router();
const {
  getBrandConfig,
  updateBrandConfig,
} = require('../controllers/brandController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/config', getBrandConfig);
router.put('/config', protect, authorizeRoles('admin'), updateBrandConfig);

module.exports = router;
