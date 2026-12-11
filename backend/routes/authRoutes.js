const express = require('express');
const router = express.Router();
const {
  signupSendEmailOtp,
  signupVerifyEmailOtp,
  signupResendEmailOtp,
  registerUser,
  loginUser,
  adminLogin,
  getAdminDirectSession,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const {
  registerBuyerWithWhatsApp,
  verifyWhatsAppOtp,
  resendWhatsAppOtp,
} = require('../controllers/buyerAuthController');
const {
  registerSellerWithWhatsApp,
  verifySellerWhatsAppOtp,
  resendSellerWhatsAppOtp,
} = require('../controllers/sellerAuthController');
const { protect } = require('../middleware/authMiddleware');

router.post('/signup/send-email-otp', signupSendEmailOtp);
router.post('/signup/verify-email-otp', signupVerifyEmailOtp);
router.post('/signup/resend-email-otp', signupResendEmailOtp);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/admin/login', adminLogin);
router.post('/admin/session', getAdminDirectSession);
router.post('/buyer/register-whatsapp', registerBuyerWithWhatsApp);
router.post('/buyer/verify-whatsapp-otp', verifyWhatsAppOtp);
router.post('/buyer/resend-whatsapp-otp', resendWhatsAppOtp);
router.post('/seller/register-whatsapp', registerSellerWithWhatsApp);
router.post('/seller/verify-whatsapp-otp', verifySellerWhatsAppOtp);
router.post('/seller/resend-whatsapp-otp', resendSellerWhatsAppOtp);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
