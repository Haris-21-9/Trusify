const express = require('express');
const router = express.Router();
const {
  getLoginConfig,
  updateLoginConfig,
} = require('../controllers/loginConfigController');
const { getProducts } = require('../controllers/customerController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/login-config', getLoginConfig);
router.put(
  '/admin/login-config',
  protect,
  authorizeRoles('admin'),
  updateLoginConfig
);
router.get('/products', getProducts);

module.exports = router;
