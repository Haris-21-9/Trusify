const assert = require('assert');
const path = require('path');
const http = require('http');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const app = require('../server');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const SubOrder = require('../models/SubOrder');
const Review = require('../models/Review');
const ClosetItem = require('../models/ClosetItem');
const TradeIn = require('../models/TradeIn');
const VisitorSession = require('../models/VisitorSession');
const ReturnRequest = require('../models/ReturnRequest');

const SAMPLE_AUDIO_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const apiCall = async (baseUrl, endpoint, { method = 'GET', token = '', body } = {}) => {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runE2ETests = async () => {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  console.log(`[E2E] Running Trusify Automated Verification Suite on ${baseUrl}`);

  const testSuffix = Date.now().toString(36);
  let adminToken = '';
  let provisionedSellerId = '';
  let provisionedSellerToken = '';
  let sellerProductId = '';
  let sellerProduct2Id = '';
  let buyerId = '';
  let buyerToken = '';
  let subOrder1Id = '';
  let subOrder2Id = '';
  let createdReviewId = '';
  let tempSeededProductId = '';

  try {
    // 1. Health, Brand & Login Config Sync
    {
      const health = await apiCall(baseUrl, '/health');
      assert.strictEqual(health.status, 200);
      assert.strictEqual(health.data.database, 'connected');

      const brand = await apiCall(baseUrl, '/brand/config');
      assert.strictEqual(brand.status, 200);
      assert.ok(brand.data.config, 'Brand config must be returned');

      const loginCfg = await apiCall(baseUrl, '/login-config');
      assert.strictEqual(loginCfg.status, 200);
      assert.ok(loginCfg.data.config, 'Login config must be returned');
      console.log('✓ [1/10] Health, Brand & Login Config Sync passed');
    }

    // 2. Super Admin Authentication (ensure admin@trusify.pk exists)
    {
      let adminUser = await User.findOne({ email: 'admin@trusify.pk' });
      if (!adminUser) {
        adminUser = await User.create({
          name: 'Trusify Super Admin',
          email: 'admin@trusify.pk',
          password: 'Admin@12345',
          role: 'admin',
          adminUserId: 'ADM-LIVE',
          isSeeded: false,
        });
      }
      const login = await apiCall(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: 'admin@trusify.pk', password: 'Admin@12345' },
      });
      assert.strictEqual(login.status, 200);
      assert.ok(login.data.token, 'Admin JWT token required');
      adminToken = login.data.token;
      console.log('✓ [2/10] Super Admin Authentication passed');
    }

    // 3. First-Time vs Returning Visitor Tracking
    {
      const visitorKey = `e2e-visitor-${testSuffix}`;
      const first = await apiCall(baseUrl, '/customer/visitors/track', {
        method: 'POST',
        body: { visitorKey, landingPage: '/', deviceType: 'Desktop' },
      });
      assert.strictEqual(first.status, 200);
      assert.strictEqual(first.data.session.isFirstTimeVisitor, true);
      assert.strictEqual(first.data.session.visitCount, 1);

      const second = await apiCall(baseUrl, '/customer/visitors/track', {
        method: 'POST',
        body: { visitorKey, landingPage: '/#flash', deviceType: 'Desktop' },
      });
      assert.strictEqual(second.status, 200);
      assert.strictEqual(second.data.session.isFirstTimeVisitor, false);
      assert.strictEqual(second.data.session.visitCount, 2);

      const insights = await apiCall(baseUrl, '/admin/visitors/insights', { token: adminToken });
      assert.strictEqual(insights.status, 200);
      assert.ok(insights.data.summary.totalVisitors >= 1);
      await VisitorSession.deleteOne({ visitorKey });
      console.log('✓ [3/10] First-Time vs Returning Visitor Tracking passed');
    }

    // 4. Vendor Credential Provisioning + Two-Way Password Reset
    {
      const sellerEmail = `e2evendor_${testSuffix}@trusify.pk`;
      const prov = await apiCall(baseUrl, '/admin/vendors/provision', {
        method: 'POST',
        token: adminToken,
        body: {
          ownerName: 'E2E Vendor Owner',
          storeName: `E2E Store ${testSuffix}`,
          email: sellerEmail,
          password: 'InitialPass@123',
          phone: '+923001234567',
          categoryFocus: 'Electronic Accessories',
        },
      });
      assert.strictEqual(prov.status, 201, `Provision failed: ${JSON.stringify(prov.data)}`);
      provisionedSellerId = prov.data.vendor._id;

      // Authenticate seller (handle optional WhatsApp 2FA if enforced)
      const sLogin = await apiCall(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: sellerEmail, password: 'InitialPass@123' },
      });
      assert.strictEqual(sLogin.status, 200);
      if (sLogin.data.requires2FA) {
        const sellerDoc = await User.findById(provisionedSellerId).select('+login2FaOtpCode');
        const ver = await apiCall(baseUrl, '/auth/login/verify-2fa', {
          method: 'POST',
          body: {
            tempSessionToken: sLogin.data.tempSessionToken,
            otpCode: sellerDoc.login2FaOtpCode,
          },
        });
        assert.strictEqual(ver.status, 200);
        provisionedSellerToken = ver.data.token;
      } else {
        provisionedSellerToken = sLogin.data.token;
      }

      // Seller self-resets password -> syncs back to Admin managed list
      const resetRes = await apiCall(baseUrl, `/seller/${provisionedSellerId}/reset-password`, {
        method: 'PATCH',
        token: provisionedSellerToken,
        body: {
          newPassword: 'UpdatedSeller@456',
          confirmPassword: 'UpdatedSeller@456',
        },
      });
      assert.strictEqual(resetRes.status, 200);

      const managed = await apiCall(baseUrl, '/admin/vendors/manage', { token: adminToken });
      const foundVendor = managed.data.vendors.find((v) => v._id === provisionedSellerId);
      assert.ok(foundVendor, 'Provisioned vendor should appear in Admin directory');
      assert.strictEqual(foundVendor.issuedPassword, 'UpdatedSeller@456');
      assert.strictEqual(foundVendor.passwordResetBy, 'seller');
      console.log('✓ [4/10] Vendor Provisioning, 2FA & Two-Way Password Sync passed');
    }

    // 5. Product Creation + AI Longevity Predictor
    {
      const p1 = await apiCall(baseUrl, `/seller/${provisionedSellerId}/products`, {
        method: 'POST',
        token: provisionedSellerToken,
        body: {
          title: `E2E Studio Headphones ${testSuffix}`,
          sku: `E2E-HD-${testSuffix}`,
          category: 'Electronic Accessories',
          price: 5500,
          originalPrice: 7000,
          stock: 20,
          isFlashSale: true,
        },
      });
      assert.strictEqual(p1.status, 201);
      sellerProductId = p1.data.product._id;
      assert.ok(p1.data.product.longevityPrediction?.longevityScore >= 45, 'Longevity predictor required');

      const p2 = await apiCall(baseUrl, `/seller/${provisionedSellerId}/products`, {
        method: 'POST',
        token: provisionedSellerToken,
        body: {
          title: `E2E Bluetooth Dongle ${testSuffix}`,
          sku: `E2E-BG-${testSuffix}`,
          category: 'Electronic Accessories',
          price: 1500,
          stock: 15,
        },
      });
      assert.strictEqual(p2.status, 201);
      sellerProduct2Id = p2.data.product._id;
      console.log('✓ [5/10] Product Creation & AI Longevity Prediction passed');
    }

    // 6. Buyer Registration, Login, Checkout, Cancellation Reason & Return Request
    {
      const buyerEmail = `e2ebuyer_${testSuffix}@buyer.pk`;
      const reg = await apiCall(baseUrl, '/auth/register', {
        method: 'POST',
        body: {
          name: 'E2E Buyer',
          email: buyerEmail,
          password: 'BuyerPass@123',
          phone: '+923011122334',
          role: 'customer',
        },
      });
      assert.strictEqual(reg.status, 201, `Buyer register failed: ${JSON.stringify(reg.data)}`);
      buyerId = reg.data.user._id;
      buyerToken = reg.data.token;

      // Place Order 1 (to be dispatched & returned + reviewed)
      const chk1 = await apiCall(baseUrl, '/customer/checkout', {
        method: 'POST',
        token: buyerToken,
        body: {
          items: [{ productId: sellerProductId, quantity: 1 }],
          paymentMethod: 'COD',
          shippingAddress: { fullName: 'E2E Buyer', phone: '+923011122334', street: 'St 1', city: 'Lahore' },
        },
      });
      assert.strictEqual(chk1.status, 201);
      subOrder1Id = chk1.data.subOrders[0]._id;

      // Place Order 2 (to be cancelled with reason)
      const chk2 = await apiCall(baseUrl, '/customer/checkout', {
        method: 'POST',
        token: buyerToken,
        body: {
          items: [{ productId: sellerProduct2Id, quantity: 1 }],
          paymentMethod: 'COD',
          shippingAddress: { fullName: 'E2E Buyer', phone: '+923011122334', street: 'St 1', city: 'Lahore' },
        },
      });
      assert.strictEqual(chk2.status, 201);
      subOrder2Id = chk2.data.subOrders[0]._id;

      // Cancel Order 2 with reason
      const cancelRes = await apiCall(baseUrl, `/customer/orders/${subOrder2Id}/cancel`, {
        method: 'POST',
        token: buyerToken,
        body: { reasonCategory: 'Found Better Price', reason: 'Found local flash deal' },
      });
      assert.strictEqual(cancelRes.status, 200);
      assert.strictEqual(cancelRes.data.subOrder.status, 'Cancelled');

      // Dispatch Order 1 to Delivered & Request Return
      await apiCall(baseUrl, `/seller/orders/${subOrder1Id}/dispatch`, {
        method: 'PATCH',
        token: provisionedSellerToken,
        body: { status: 'Delivered', courierName: 'TCS' },
      });
      const retRes = await apiCall(baseUrl, `/customer/orders/${subOrder1Id}/return`, {
        method: 'POST',
        token: buyerToken,
        body: { reasonCategory: 'Defective Hardware', reason: 'Minor audio buzz' },
      });
      assert.strictEqual(retRes.status, 200);
      assert.strictEqual(retRes.data.subOrder.returnRequested, true);
      console.log('✓ [6/10] Multi-Vendor Checkout, Order History, Cancellation & Return Reasons passed');
    }

    // 7. Smart Closet & Real-Time AI Trade-In Valuation
    {
      const closetRes = await apiCall(baseUrl, '/customer/closet', { token: buyerToken });
      assert.strictEqual(closetRes.status, 200);
      assert.ok(closetRes.data.closetItems.length >= 1, 'Delivered order auto-synced to Smart Closet');

      const quoteRes = await apiCall(baseUrl, '/customer/trade-in/quote', {
        method: 'POST',
        token: buyerToken,
        body: {
          itemTitle: 'Old Wireless Headset',
          category: 'Electronic Accessories',
          originalPrice: 6000,
          condition: 'Good',
          monthsUsed: 6,
          upgradeTargetProductId: sellerProductId,
        },
      });
      assert.strictEqual(quoteRes.status, 200);
      assert.ok(quoteRes.data.quote.aiEstimatedValue > 0);

      const tradeSubmit = await apiCall(baseUrl, '/customer/trade-in', {
        method: 'POST',
        token: buyerToken,
        body: {
          itemTitle: 'Old Wireless Headset',
          category: 'Electronic Accessories',
          originalPrice: 6000,
          condition: 'Good',
          monthsUsed: 6,
          upgradeTargetProductId: sellerProductId,
        },
      });
      assert.strictEqual(tradeSubmit.status, 201);
      console.log('✓ [7/10] Smart Closet & AI Trade-In Valuation passed');
    }

    // 8. Audio Review + AI Emotion Detection + Seller Loyalty Metrics
    {
      const revRes = await apiCall(baseUrl, '/customer/reviews', {
        method: 'POST',
        token: buyerToken,
        body: {
          productId: sellerProductId,
          subOrderId: subOrder1Id,
          rating: 2,
          comment: 'Audio is defective and I am disappointed.',
          reviewType: 'audio',
          audioUrl: SAMPLE_AUDIO_DATA_URI,
          audioDurationSec: 9,
          transcript: 'Audio is defective and I am disappointed.',
        },
      });
      assert.strictEqual(revRes.status, 201);
      createdReviewId = revRes.data.review._id;
      assert.strictEqual(revRes.data.review.reviewType, 'audio');
      assert.strictEqual(revRes.data.aiAnalysis.emotionTag, 'Quality Concern');

      const sentiment = await apiCall(baseUrl, `/sentiment/analytics?sellerId=${provisionedSellerId}`, {
        token: adminToken,
      });
      assert.strictEqual(sentiment.status, 200);
      assert.strictEqual(sentiment.data.summary.totalReviews, 1);

      const sellerDash = await apiCall(baseUrl, `/seller/${provisionedSellerId}/dashboard`, {
        token: provisionedSellerToken,
      });
      assert.strictEqual(sellerDash.status, 200);
      assert.ok(sellerDash.data.loyaltyMetrics, 'Seller loyaltyMetrics required');
      assert.ok(
        sellerDash.data.cancellationAndReturnInsights.cancellationReasons.length >= 1,
        'Seller cancellation reason insight required'
      );
      console.log('✓ [8/10] Audio Review Emotion Detection & Seller Loyalty Metrics passed');
    }

    // 9. Cascading Deletion Verification (Review -> Product -> Buyer -> Vendor)
    {
      // Delete review -> sentiment histogram drops to 0
      const delRev = await apiCall(baseUrl, `/sentiment/reviews/${createdReviewId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.strictEqual(delRev.status, 200);
      const sentAfter = await apiCall(baseUrl, `/sentiment/analytics?sellerId=${provisionedSellerId}`, {
        token: adminToken,
      });
      assert.strictEqual(sentAfter.data.summary.totalReviews, 0);

      // Delete product 2 via seller endpoint
      const delProd2 = await apiCall(baseUrl, `/seller/${provisionedSellerId}/products/${sellerProduct2Id}`, {
        method: 'DELETE',
        token: provisionedSellerToken,
      });
      assert.strictEqual(delProd2.status, 200);
      const prod2Check = await Product.findById(sellerProduct2Id);
      assert.strictEqual(prod2Check, null, 'Product 2 must be deleted from MongoDB');

      // Delete buyer -> cascades SubOrders, ClosetItems, TradeIns, ReturnRequests
      const delBuyer = await apiCall(baseUrl, `/admin/buyers/${buyerId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.strictEqual(delBuyer.status, 200);
      assert.strictEqual(await ClosetItem.countDocuments({ customerId: buyerId }), 0);
      assert.strictEqual(await TradeIn.countDocuments({ customerId: buyerId }), 0);
      assert.strictEqual(await ReturnRequest.countDocuments({ customerId: buyerId }), 0);

      // Delete vendor -> cascades remaining Product 1
      const delVendor = await apiCall(baseUrl, `/admin/vendors/${provisionedSellerId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      assert.strictEqual(delVendor.status, 200);
      assert.strictEqual(await Product.findById(sellerProductId), null);
      assert.strictEqual(await User.findById(provisionedSellerId), null);
      console.log('✓ [9/10] Cascading Deletion (Review, Product, Buyer, Vendor) passed');
    }

    // 10. Wipe Seeded Data Only Verification (preserves custom non-seeded records)
    {
      const seededProd = await Product.create({
        sellerId: new mongoose.Types.ObjectId(),
        sellerName: 'Seeded Temp Store',
        sku: `SEED-TMP-${testSuffix}`,
        title: 'Seeded Temp Item',
        category: 'General',
        price: 100,
        isSeeded: true,
      });
      tempSeededProductId = seededProd._id;

      const wipeSeeded = await apiCall(baseUrl, '/admin/database/wipe-seeded', {
        method: 'DELETE',
        token: adminToken,
      });
      assert.strictEqual(wipeSeeded.status, 200);
      assert.strictEqual(await Product.findById(tempSeededProductId), null, 'Seeded record must be wiped');
      const adminStillExists = await User.findOne({ email: 'admin@trusify.pk' });
      assert.ok(adminStillExists, 'Super Admin account must be preserved');
      console.log('✓ [10/10] Selective Seeded Wipe Verification passed');
    }

    console.log('====================================================');
    console.log('[E2E] ALL 10 END-TO-END TERMINAL & DELETION TESTS PASSED!');
    console.log('====================================================');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }
};

runE2ETests().catch((err) => {
  console.error('[E2E] Test Suite Failed:', err);
  process.exit(1);
});
