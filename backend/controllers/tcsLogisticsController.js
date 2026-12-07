const mongoose = require('mongoose');
const PlatformSettings = require('../models/PlatformSettings');
const SubOrder = require('../models/SubOrder');
const User = require('../models/User');
const ReturnRequest = require('../models/ReturnRequest');
const { notifyTerminals } = require('../utils/notifyTerminals');
const {
  clearTcsTokenCaches,
  resolveEffectiveTcsConfig,
  resolveCityInfo,
  sanitizeMobile11,
  getBearerToken,
  getEcomAccessToken,
  createTcsBooking,
  createTcsCostCenter,
  inquireCostCenters,
  printTcsLabelPdf,
  cancelTcsBooking,
  reverseTcsPickup,
  trackTcsShipment,
  getPakistanCities,
  getAreaCodes,
} = require('../services/tcsCourierService');

const findSubOrderFlexible = async (identifier) => {
  const clean = String(identifier || '').trim();
  if (!clean) return null;

  if (mongoose.Types.ObjectId.isValid(clean)) {
    const byId = await SubOrder.findById(clean)
      .populate('masterOrderId')
      .populate('sellerId', '-password')
      .populate('customerId', '-password');
    if (byId) return byId;

    const rr = await ReturnRequest.findById(clean).select('subOrderId').lean();
    if (rr?.subOrderId) {
      return SubOrder.findById(rr.subOrderId)
        .populate('masterOrderId')
        .populate('sellerId', '-password')
        .populate('customerId', '-password');
    }
  }

  return SubOrder.findOne({
    $or: [
      { trackingNumber: clean.toUpperCase() },
      { tcsConsignmentNumber: clean },
      { tcsReverseCn: clean },
    ],
  })
    .populate('masterOrderId')
    .populate('sellerId', '-password')
    .populate('customerId', '-password');
};

/**
 * GET /api/tcs/config (Admin)
 */
const getTcsConfig = async (req, res) => {
  try {
    const cfg = await resolveEffectiveTcsConfig();
    return res.json({
      success: true,
      tcsConfig: {
        env: cfg.env,
        clientId: cfg.clientId,
        clientSecret: cfg.clientSecret,
        username: cfg.username,
        password: cfg.password,
        accountNo: cfg.accountNo,
        shipperName: cfg.shipperName,
        shipperCityCode: cfg.shipperCityCode,
        shipperCityName: cfg.shipperCityName,
        shipperAddress: cfg.shipperAddress,
        shipperMobile: cfg.shipperMobile,
        hasFullCredentials: cfg.hasFullCredentials,
        baseUrl: cfg.baseUrl,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load TCS configuration.',
      error: error.message,
    });
  }
};

/**
 * PUT /api/tcs/config (Admin)
 */
const updateTcsConfig = async (req, res) => {
  try {
    const body = req.body || {};
    const cityInfo = resolveCityInfo(
      body.shipperCityName || body.shipperCityCode || 'Lahore',
      'LHE',
      'Lahore'
    );

    const nextConfig = {
      env: String(body.env || 'sandbox').toLowerCase() === 'production' ? 'production' : 'sandbox',
      clientId: String(body.clientId ?? '').trim(),
      clientSecret: String(body.clientSecret ?? '').trim(),
      username: String(body.username ?? '').trim(),
      password: String(body.password ?? '').trim(),
      accountNo: String(body.accountNo ?? '').trim(),
      shipperName: String(body.shipperName || 'Trusify Marketplace').trim(),
      shipperCityCode: String(body.shipperCityCode || cityInfo.citycode).trim().toUpperCase(),
      shipperCityName: String(body.shipperCityName || cityInfo.cityname).trim(),
      shipperAddress: String(
        body.shipperAddress || 'Trusify Fulfillment Hub, Gulberg III, Lahore'
      ).trim(),
      shipperMobile: sanitizeMobile11(body.shipperMobile, '03001234567'),
    };

    await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL_SETTINGS' },
      { $set: { tcsConfig: nextConfig } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    clearTcsTokenCaches();

    const effective = await resolveEffectiveTcsConfig();
    return res.json({
      success: true,
      message: 'TCS E-Com configuration saved.',
      tcsConfig: effective,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to save TCS configuration.',
      error: error.message,
    });
  }
};

/**
 * POST /api/tcs/test-auth (Admin)
 */
const testTcsAuthConnection = async (req, res) => {
  try {
    clearTcsTokenCaches();
    const override = req.body && Object.keys(req.body).length > 0 ? req.body : null;
    const bearer = await getBearerToken(override);
    const ecom = await getEcomAccessToken(override);

    return res.json({
      success: true,
      mode: ecom.mode,
      environment: ecom.environment,
      bearerVerified: Boolean(bearer.accessToken),
      bearerExpiry: bearer.expiry,
      ecomVerified: Boolean(ecom.accesstoken),
      ecomExpiry: ecom.expiry,
      traceid: ecom.traceid || '',
      message:
        ecom.mode === 'live'
          ? 'Both TCS Bearer & E-Com Access tokens verified live.'
          : 'Sandbox/Demo fallback verified (add live TCS credentials to switch to live TCS E-Com API).',
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || 'TCS authentication verification failed.',
    });
  }
};

/**
 * GET /api/tcs/cities
 */
const listTcsCities = async (req, res) => {
  try {
    const result = await getPakistanCities();
    return res.json({
      success: true,
      mode: result.mode,
      cities: result.data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve TCS city codes.',
      error: error.message,
    });
  }
};

/**
 * GET /api/tcs/areas?citycode=KHI&area=
 */
const listTcsAreas = async (req, res) => {
  try {
    const result = await getAreaCodes({
      citycode: req.query.citycode || 'KHI',
      area: req.query.area || '',
    });
    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve TCS area codes.',
      error: error.message,
    });
  }
};

/**
 * GET /api/tcs/cost-centers
 */
const listTcsCostCenters = async (req, res) => {
  try {
    const targetVendorId =
      req.user.role === 'seller'
        ? req.user._id
        : req.query.vendorId || req.user._id;
    const vendor = mongoose.Types.ObjectId.isValid(targetVendorId)
      ? await User.findById(targetVendorId).select(
          'name storeName email phone tcsCostCenterCode pickupCityCode pickupCityName pickupAddress returnAddress pickupMobile'
        )
      : null;

    const inquiry = await inquireCostCenters({ customerno: req.query.customerno });
    return res.json({
      success: true,
      mode: inquiry.mode,
      vendorCostCenter: vendor
        ? {
            costcentercode: vendor.tcsCostCenterCode || '',
            pickupCityCode: vendor.pickupCityCode || 'LHE',
            pickupCityName: vendor.pickupCityName || 'Lahore',
            pickupAddress: vendor.pickupAddress || '',
            returnAddress: vendor.returnAddress || '',
            pickupMobile: vendor.pickupMobile || vendor.phone || '',
          }
        : null,
      detail: inquiry.detail || [],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to inquire TCS cost centers.',
      error: error.message,
    });
  }
};

/**
 * POST /api/tcs/cost-center or POST /api/seller/:vendorId/tcs-cost-center
 */
const registerVendorCostCenter = async (req, res) => {
  try {
    const targetVendorId = req.params.vendorId || req.body?.vendorId || req.user._id;
    if (!mongoose.Types.ObjectId.isValid(targetVendorId)) {
      return res.status(400).json({ success: false, message: 'Invalid vendorId.' });
    }
    if (req.user.role === 'seller' && String(targetVendorId) !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only configure your own TCS Cost Center.',
      });
    }

    const seller = await User.findById(targetVendorId);
    if (!seller) {
      return res.status(404).json({ success: false, message: 'Vendor not found.' });
    }

    const {
      costcentercityname,
      costcentercode,
      costcentername,
      pickupaddress,
      returnaddress,
      phoneNumber,
      email,
      accountNumber,
    } = req.body || {};

    const cityInfo = resolveCityInfo(
      costcentercityname || seller.pickupCityName || seller.address?.city || 'Lahore',
      seller.pickupCityCode || 'LHE',
      seller.pickupCityName || 'Lahore'
    );
    const cleanPhone = sanitizeMobile11(
      phoneNumber || seller.pickupMobile || seller.phone,
      '03001234567'
    );
    const cleanPickup = String(
      pickupaddress || seller.pickupAddress || seller.storeSettings?.pickupAddress || ''
    ).trim();
    const cleanReturn = String(returnaddress || seller.returnAddress || cleanPickup).trim();

    if (!cleanPickup || cleanPickup.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Pickup warehouse address (at least 3 characters) is required.',
      });
    }

    const tcsRes = await createTcsCostCenter({
      costcentercityname: cityInfo.cityname,
      costcentercode: costcentercode || seller.tcsCostCenterCode,
      costcentername: costcentername || seller.storeName || seller.name,
      pickupaddress: cleanPickup,
      returnaddress: cleanReturn,
      phoneNumber: cleanPhone,
      email: email || seller.email,
      accountNumber,
    });

    seller.tcsCostCenterCode = tcsRes.costcentercode;
    seller.pickupCityCode = tcsRes.costcentercitycode || cityInfo.citycode;
    seller.pickupCityName = cityInfo.cityname;
    seller.pickupAddress = cleanPickup;
    seller.returnAddress = cleanReturn;
    seller.pickupMobile = cleanPhone;
    if (seller.storeSettings) {
      seller.storeSettings.pickupAddress = cleanPickup;
      seller.storeSettings.defaultCourier = 'TCS Express';
    }
    await seller.save();

    return res.status(201).json({
      success: true,
      mode: tcsRes.mode,
      message: `TCS Cost Center ${tcsRes.costcentercode} registered (${tcsRes.mode}).`,
      costcentercode: tcsRes.costcentercode,
      traceid: tcsRes.traceid,
      vendor: {
        _id: seller._id,
        tcsCostCenterCode: seller.tcsCostCenterCode,
        pickupCityCode: seller.pickupCityCode,
        pickupCityName: seller.pickupCityName,
        pickupAddress: seller.pickupAddress,
        returnAddress: seller.returnAddress,
        pickupMobile: seller.pickupMobile,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to register TCS pickup cost center.',
    });
  }
};

/**
 * POST /api/tcs/book/:subOrderId or POST /api/seller/:vendorId/orders/:subOrderId/book-tcs
 */
const bookTcsRiderForSubOrder = async (req, res) => {
  try {
    const subOrder = await findSubOrderFlexible(req.params.subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    const sellerObj = subOrder.sellerId;
    const sellerIdStr = String(sellerObj?._id || subOrder.sellerId);
    if (req.user.role === 'seller' && sellerIdStr !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only book TCS riders for your own sub-orders.',
      });
    }
    if (req.params.vendorId && String(req.params.vendorId) !== sellerIdStr && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Vendor mismatch.' });
    }
    if (['Cancelled', 'Delivered'].includes(subOrder.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot book TCS rider when order status is '${subOrder.status}'.`,
      });
    }

    const overrides = req.body || {};
    const weightinkg = Math.max(0.5, Number(overrides.weightinkg) || 0.5);
    const totalQty = subOrder.items.reduce((s, it) => s + Number(it.quantity || 1), 0) || 1;
    const pieces = Math.max(1, Math.round(Number(overrides.pieces) || totalQty));
    const servicecode = String(overrides.servicecode || 'O').trim().toUpperCase() || 'O';
    const fragile = Boolean(overrides.fragile);
    const costcentercode = String(
      overrides.costcentercode || sellerObj?.tcsCostCenterCode || 'TRF-01'
    ).trim();

    const booking = await createTcsBooking({
      subOrder,
      masterOrder: subOrder.masterOrderId,
      seller: sellerObj,
      customer: subOrder.customerId,
      overrides: {
        ...overrides,
        weightinkg,
        pieces,
        servicecode,
        fragile,
        costcentercode,
      },
    });

    subOrder.courierName = 'TCS';
    subOrder.tcsConsignmentNumber = booking.consignmentNo;
    subOrder.tcsTraceId = booking.traceid || '';
    subOrder.tcsServiceCode = servicecode;
    subOrder.tcsCostCenterCode = costcentercode;
    subOrder.tcsWeightKg = weightinkg;
    subOrder.tcsPieces = pieces;
    subOrder.tcsFragile = fragile;
    subOrder.tcsMode = booking.mode;
    subOrder.tcsBookedAt = new Date();
    subOrder.tcsCurrentStatus =
      booking.checkpoints?.[0]?.status || 'Rider Booked — Awaiting Pickup';
    subOrder.tcsCheckpoints = booking.checkpoints || [];
    if (['Pending', 'Packed'].includes(subOrder.status)) {
      subOrder.status = 'Shipped';
    }
    subOrder.timeline.push({
      status: 'Shipped',
      courierName: 'TCS',
      location: sellerObj?.pickupCityName || 'Seller Warehouse',
      note: `TCS Rider booked — CN ${booking.consignmentNo} (${booking.mode})`,
      timestamp: new Date(),
    });
    await subOrder.save();

    notifyTerminals([
      {
        recipientRole: 'admin',
        recipientId: null,
        type: 'order_dispatch',
        title: 'TCS Rider Booked',
        message: `${subOrder.sellerName} booked TCS CN ${booking.consignmentNo} for ${subOrder.trackingNumber}.`,
        severity: 'info',
        targetRoute: 'overview',
        referenceId: String(subOrder._id),
      },
      {
        recipientRole: 'customer',
        recipientId: subOrder.customerId?._id || subOrder.customerId,
        type: 'order_dispatch',
        title: 'TCS Courier Assigned',
        message: `Your order ${subOrder.trackingNumber} is booked via TCS Express (CN: ${booking.consignmentNo}).`,
        severity: 'success',
        targetRoute: 'tracking',
        referenceId: String(subOrder._id),
      },
    ]);

    return res.status(201).json({
      success: true,
      mode: booking.mode,
      consignmentNo: booking.consignmentNo,
      traceid: booking.traceid,
      message: `TCS Rider booked cleanly. CN: ${booking.consignmentNo}`,
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to book TCS rider.',
    });
  }
};

/**
 * GET /api/tcs/label/:consignmentno?printtype=3&shipperdetail=true
 */
const downloadTcsLabelPdf = async (req, res) => {
  try {
    const cleanCn = String(req.params.consignmentno || '').trim();
    if (!cleanCn) {
      return res.status(400).json({ success: false, message: 'Consignment number is required.' });
    }

    const subOrder = await findSubOrderFlexible(cleanCn);
    if (
      subOrder &&
      req.user?.role === 'seller' &&
      String(subOrder.sellerId?._id || subOrder.sellerId) !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only print labels for your own orders.',
      });
    }

    const printType = Number(req.query.printtype || req.query.Printtype || 3);
    const shipperdetail = String(req.query.shipperdetail ?? 'true');
    const resolvedCn = subOrder?.tcsConsignmentNumber || cleanCn;

    const label = await printTcsLabelPdf({
      consignmentno: resolvedCn,
      shipperdetail,
      Printtype: printType,
      subOrder,
      masterOrder: subOrder?.masterOrderId || null,
      seller: subOrder?.sellerId || null,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${label.filename}"`);
    res.setHeader('X-TCS-Mode', label.mode);
    return res.send(label.buffer);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate TCS shipping label PDF.',
    });
  }
};

/**
 * POST /api/tcs/cancel/:subOrderId
 */
const cancelTcsShipment = async (req, res) => {
  try {
    const subOrder = await findSubOrderFlexible(req.params.subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }
    if (
      req.user.role === 'seller' &&
      String(subOrder.sellerId?._id || subOrder.sellerId) !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only cancel your own TCS pickup.',
      });
    }
    if (!subOrder.tcsConsignmentNumber) {
      return res.status(400).json({
        success: false,
        message: 'No TCS consignment number is booked on this sub-order.',
      });
    }
    if (subOrder.status === 'Delivered') {
      return res.status(400).json({
        success: false,
        message: 'Delivered shipments cannot be cancelled.',
      });
    }

    const cn = subOrder.tcsConsignmentNumber;
    const cancelRes = await cancelTcsBooking({ consignmentNumber: cn });

    subOrder.tcsCurrentStatus = 'Booking Cancelled';
    subOrder.tcsCheckpoints.unshift({
      consignmentno: cn,
      datetime: new Date().toLocaleString('en-PK'),
      recievedby: null,
      status: 'TCS Pickup Booking Cancelled',
    });
    if (subOrder.status === 'Shipped') {
      subOrder.status = 'Packed';
    }
    subOrder.timeline.push({
      status: subOrder.status,
      courierName: 'TCS',
      location: 'Seller Warehouse',
      note: `Cancelled TCS CN ${cn} (${cancelRes.mode})`,
      timestamp: new Date(),
    });
    await subOrder.save();

    return res.json({
      success: true,
      mode: cancelRes.mode,
      message: `TCS booking ${cn} cancelled.`,
      traceid: cancelRes.traceid || '',
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to cancel TCS booking.',
    });
  }
};

/**
 * POST /api/tcs/reverse/:subOrderId (Admin)
 */
const dispatchReverseTcsRider = async (req, res) => {
  try {
    const subOrder = await findSubOrderFlexible(req.params.subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found.' });
    }

    const forwardCn = subOrder.tcsConsignmentNumber || subOrder.trackingNumber;
    const sellerObj = subOrder.sellerId;
    const costcentercode =
      req.body?.costcentercode ||
      subOrder.tcsCostCenterCode ||
      sellerObj?.tcsCostCenterCode ||
      'TRF-01';
    const buyerMobile =
      req.body?.consigneemobno ||
      subOrder.masterOrderId?.shippingAddress?.phone ||
      subOrder.customerId?.phone ||
      '03001234567';

    const revRes = await reverseTcsPickup({
      costcentercode,
      consignmentno: forwardCn,
      consigneemobno: buyerMobile,
    });

    const reverseCn = revRes.reverseConsignmentNo || forwardCn;
    subOrder.tcsReverseCn = reverseCn;
    subOrder.tcsReverseBookedAt = new Date();
    subOrder.tcsCurrentStatus = 'Reverse Return Rider Dispatched';
    if (subOrder.returnStatus === 'None' || subOrder.returnStatus === 'Requested') {
      subOrder.returnStatus = 'Approved';
      subOrder.returnRequested = true;
    }
    subOrder.tcsCheckpoints.unshift({
      consignmentno: reverseCn,
      datetime: new Date().toLocaleString('en-PK'),
      recievedby: subOrder.masterOrderId?.shippingAddress?.city || 'BUYER ADDRESS',
      status: 'Reverse TCS Return Rider Dispatched',
    });
    subOrder.timeline.push({
      status: 'Return Approved',
      courierName: 'TCS',
      location: 'Admin Resolution Center',
      note: `Reverse TCS pickup booked (Reverse CN: ${reverseCn})`,
      timestamp: new Date(),
    });
    await subOrder.save();

    await ReturnRequest.updateMany(
      { subOrderId: subOrder._id, requestType: 'Return', status: 'Requested' },
      { $set: { status: 'Approved' } }
    );

    notifyTerminals([
      {
        recipientRole: 'seller',
        recipientId: sellerObj?._id || subOrder.sellerId,
        type: 'return_request',
        title: 'Reverse TCS Pickup Scheduled',
        message: `Admin dispatched reverse TCS rider (${reverseCn}) for ${subOrder.trackingNumber}.`,
        severity: 'warning',
        targetRoute: 'orders',
        referenceId: String(subOrder._id),
      },
      {
        recipientRole: 'customer',
        recipientId: subOrder.customerId?._id || subOrder.customerId,
        type: 'return_request',
        title: 'TCS Return Rider Assigned',
        message: `A TCS rider has been assigned for your return pickup (CN: ${reverseCn}).`,
        severity: 'info',
        targetRoute: 'orders',
        referenceId: String(subOrder._id),
      },
    ]);

    return res.json({
      success: true,
      mode: revRes.mode,
      reverseConsignmentNo: reverseCn,
      traceid: revRes.traceid || '',
      message: `Reverse TCS pickup rider scheduled (CN: ${reverseCn}).`,
      subOrder,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to book reverse TCS pickup.',
    });
  }
};

/**
 * GET /api/tcs/track/:cn (Public / Authenticated)
 */
const trackTcsByCn = async (req, res) => {
  try {
    const cleanCn = String(req.params.cn || '').trim();
    if (!cleanCn) {
      return res.status(400).json({ success: false, message: 'Consignment number is required.' });
    }

    const subOrder = await findSubOrderFlexible(cleanCn);
    const resolvedCn = subOrder?.tcsConsignmentNumber || cleanCn;
    const tracking = await trackTcsShipment({
      consignmentno: resolvedCn,
      subOrder,
    });

    if (subOrder && tracking.mode === 'live' && Array.isArray(tracking.checkpoints) && tracking.checkpoints.length > 0) {
      subOrder.tcsCheckpoints = tracking.checkpoints;
      subOrder.tcsCurrentStatus =
        tracking.deliveryinfo?.[0]?.status || tracking.checkpoints[0]?.status || subOrder.tcsCurrentStatus;
      await subOrder.save();
    }

    return res.json({
      success: true,
      ...tracking,
      subOrderSummary: subOrder
        ? {
            _id: subOrder._id,
            trackingNumber: subOrder.trackingNumber,
            tcsConsignmentNumber: subOrder.tcsConsignmentNumber,
            tcsReverseCn: subOrder.tcsReverseCn,
            courierName: subOrder.courierName,
            status: subOrder.status,
            sellerName: subOrder.sellerName,
            subtotal: subOrder.subtotal,
            paymentMethod: subOrder.masterOrderId?.paymentMethod || 'COD',
            costcentercode: subOrder.tcsCostCenterCode || subOrder.sellerId?.tcsCostCenterCode || '',
          }
        : null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve TCS live tracking details.',
    });
  }
};

module.exports = {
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
};
