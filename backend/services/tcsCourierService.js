const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');
const PlatformSettings = require('../models/PlatformSettings');

const TCS_BASE_URLS = {
  sandbox: 'https://devconnect.tcscourier.com',
  production: 'https://ociconnect.tcscourier.com',
};

const PAKISTAN_CITIES = [
  { citycode: 'LHE', cityname: 'LAHORE' },
  { citycode: 'KHI', cityname: 'KARACHI' },
  { citycode: 'ISB', cityname: 'ISLAMABAD' },
  { citycode: 'RWP', cityname: 'RAWALPINDI' },
  { citycode: 'FSD', cityname: 'FAISALABAD' },
  { citycode: 'MUX', cityname: 'MULTAN' },
  { citycode: 'PEW', cityname: 'PESHAWAR' },
  { citycode: 'UET', cityname: 'QUETTA' },
  { citycode: 'SKT', cityname: 'SIALKOT' },
  { citycode: 'GUJ', cityname: 'GUJRANWALA' },
  { citycode: 'HDD', cityname: 'HYDERABAD' },
  { citycode: 'ABT', cityname: 'ABBOTTABAD' },
  { citycode: 'BHV', cityname: 'BAHAWALPUR' },
  { citycode: 'SGD', cityname: 'SARGODHA' },
  { citycode: 'SKZ', cityname: 'SUKKUR' },
  { citycode: 'GJT', cityname: 'GUJRAT' },
  { citycode: 'SWL', cityname: 'SAHIWAL' },
  { citycode: 'MZD', cityname: 'MUZAFFARABAD' },
  { citycode: 'DGK', cityname: 'DERA GHAZI KHAN' },
  { citycode: 'RYK', cityname: 'RAHIM YAR KHAN' },
];

// In-memory token caches keyed by environment + identity
const bearerCache = new Map();
const ecomTokenCache = new Map();

const clearTcsTokenCaches = () => {
  bearerCache.clear();
  ecomTokenCache.clear();
};

const resolveBaseUrl = (env) =>
  String(env || 'sandbox').toLowerCase() === 'production'
    ? TCS_BASE_URLS.production
    : TCS_BASE_URLS.sandbox;

const sanitizeMobile11 = (raw, fallback = '03001234567') => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return fallback;
  if (digits.startsWith('92') && digits.length >= 12) {
    return `0${digits.slice(2, 12)}`.slice(0, 11);
  }
  if (digits.startsWith('03') && digits.length >= 11) {
    return digits.slice(0, 11);
  }
  if (digits.startsWith('3') && digits.length >= 10) {
    return `0${digits.slice(0, 10)}`;
  }
  return digits.padStart(11, '0').slice(-11);
};

const resolveCityInfo = (cityInput, fallbackCode = 'LHE', fallbackName = 'Lahore') => {
  const raw = String(cityInput || '').trim();
  if (!raw) {
    return { citycode: fallbackCode, cityname: fallbackName };
  }
  const upper = raw.toUpperCase();
  const byCode = PAKISTAN_CITIES.find((c) => c.citycode === upper);
  if (byCode) return { citycode: byCode.citycode, cityname: formatTitleCase(byCode.cityname) };

  const byName = PAKISTAN_CITIES.find(
    (c) => upper.includes(c.cityname) || c.cityname.includes(upper)
  );
  if (byName) return { citycode: byName.citycode, cityname: formatTitleCase(byName.cityname) };

  const derivedCode = upper.replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  return { citycode: derivedCode || fallbackCode, cityname: formatTitleCase(raw) };
};

const formatTitleCase = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

const formatTcsDateTime = (date = new Date()) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const formatTrackingTimestamp = (date = new Date()) => {
  const d = new Date(date);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n) => String(n).padStart(2, '0');
  return `${days[d.getDay()]} ${months[d.getMonth()]} ${pad(d.getDate())}, ${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const ensureMinLen = (val, fallback, minLen = 3, maxLen = 50) => {
  const clean = String(val || '').trim();
  const resolved = clean.length >= minLen ? clean : String(fallback || 'Trusify').trim();
  return resolved.slice(0, maxLen);
};

/**
 * Loads effective TCS configuration by merging PlatformSettings.tcsConfig with .env defaults.
 */
const resolveEffectiveTcsConfig = async (override = null) => {
  const settings = await PlatformSettings.findOne({ singletonKey: 'GLOBAL_SETTINGS' }).lean();
  const dbCfg = settings?.tcsConfig || {};
  const merged = {
    env: override?.env || dbCfg.env || process.env.TCS_ENV || 'sandbox',
    clientId: override?.clientId ?? (dbCfg.clientId || process.env.TCS_CLIENT_ID || ''),
    clientSecret: override?.clientSecret ?? (dbCfg.clientSecret || process.env.TCS_CLIENT_SECRET || ''),
    username: override?.username ?? (dbCfg.username || process.env.TCS_USERNAME || ''),
    password: override?.password ?? (dbCfg.password || process.env.TCS_PASSWORD || ''),
    accountNo: override?.accountNo ?? (dbCfg.accountNo || process.env.TCS_ACCOUNT_NO || ''),
    shipperName: override?.shipperName || dbCfg.shipperName || 'Trusify Marketplace',
    shipperCityCode: override?.shipperCityCode || dbCfg.shipperCityCode || 'LHE',
    shipperCityName: override?.shipperCityName || dbCfg.shipperCityName || 'Lahore',
    shipperAddress:
      override?.shipperAddress ||
      dbCfg.shipperAddress ||
      'Trusify Fulfillment Hub, Gulberg III, Lahore',
    shipperMobile: sanitizeMobile11(override?.shipperMobile || dbCfg.shipperMobile, '03001234567'),
  };

  merged.hasFullCredentials = Boolean(
    merged.clientId &&
      merged.clientSecret &&
      merged.username &&
      merged.password &&
      merged.accountNo
  );
  merged.baseUrl = resolveBaseUrl(merged.env);
  return merged;
};

/**
 * Executes an HTTP/HTTPS call supporting GET requests with JSON bodies (required by TCS API v1.0).
 */
const tcsHttpRequest = ({
  baseUrl,
  path,
  method = 'GET',
  headers = {},
  body = null,
  responseType = 'json',
  timeoutMs = 15000,
}) =>
  new Promise((resolve, reject) => {
    const targetUrl = new URL(path, baseUrl);
    const transport = targetUrl.protocol === 'http:' ? http : https;
    const payload = body !== null && body !== undefined ? JSON.stringify(body) : null;

    const reqHeaders = {
      Accept: responseType === 'buffer' ? 'application/pdf, application/json' : 'application/json',
      ...headers,
    };
    if (payload !== null) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = transport.request(
      targetUrl,
      {
        method,
        headers: reqHeaders,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const contentType = String(res.headers['content-type'] || '').toLowerCase();
          if (responseType === 'buffer' && contentType.includes('pdf')) {
            return resolve({ status: res.statusCode || 200, data: buffer, contentType });
          }

          const rawText = buffer.toString('utf8');
          let parsed = null;
          try {
            parsed = rawText ? JSON.parse(rawText) : {};
          } catch {
            parsed = { rawText };
          }

          if ((res.statusCode || 500) >= 400) {
            const err = new Error(
              parsed?.message ||
                parsed?.Message ||
                parsed?.error?.[0]?.errorname ||
                `TCS API error (${res.statusCode})`
            );
            err.statusCode = res.statusCode;
            err.tcsResponse = parsed;
            return reject(err);
          }

          return resolve({ status: res.statusCode || 200, data: parsed, contentType });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('TCS API request timed out.'));
    });
    req.on('error', (err) => reject(err));

    if (payload !== null) {
      req.write(payload);
    }
    req.end();
  });

const isTokenValid = (entry) => {
  if (!entry || !entry.token) return false;
  if (!entry.expiryMs) return true;
  return Date.now() < entry.expiryMs - 60_000;
};

/**
 * Step 1: GET /auth/api/auth -> { result: { accessToken, expiry }, status, code }
 */
const getBearerToken = async (configOverride = null) => {
  const cfg = await resolveEffectiveTcsConfig(configOverride);
  if (!cfg.clientId || !cfg.clientSecret) {
    return {
      mode: 'sandbox-fallback',
      accessToken: `demo_tcs_bearer_${crypto.randomBytes(12).toString('hex')}`,
      expiry: new Date(Date.now() + 24 * 3600_000).toISOString(),
      environment: cfg.env,
    };
  }

  const cacheKey = `${cfg.env}:${cfg.clientId}`;
  const cached = bearerCache.get(cacheKey);
  if (isTokenValid(cached)) {
    return {
      mode: 'live',
      accessToken: cached.token,
      expiry: cached.expiry,
      environment: cfg.env,
      cached: true,
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/auth/api/auth',
    method: 'GET',
    body: {
      clientid: cfg.clientId,
      clientsecret: cfg.clientSecret,
    },
  });

  const token = res.data?.result?.accessToken;
  const expiry = res.data?.result?.expiry || null;
  if (!token || res.data?.status === false) {
    throw new Error(res.data?.message || 'TCS Step 1 Bearer authentication failed.');
  }

  bearerCache.set(cacheKey, {
    token,
    expiry,
    expiryMs: expiry ? Date.parse(expiry) || Date.now() + 3600_000 : Date.now() + 3600_000,
  });

  return {
    mode: 'live',
    accessToken: token,
    expiry,
    environment: cfg.env,
    cached: false,
  };
};

/**
 * Step 2: GET /ecom/api/authentication/token -> { accesstoken, expiry, message, traceid }
 */
const getEcomAccessToken = async (configOverride = null) => {
  const cfg = await resolveEffectiveTcsConfig(configOverride);
  if (!cfg.clientId || !cfg.clientSecret || !cfg.username || !cfg.password) {
    return {
      mode: 'sandbox-fallback',
      accesstoken: `demo_ecom_token_${crypto.randomBytes(12).toString('hex')}`,
      bearerToken: `demo_tcs_bearer_${crypto.randomBytes(12).toString('hex')}`,
      expiry: new Date(Date.now() + 24 * 3600_000).toISOString(),
      environment: cfg.env,
    };
  }

  const bearer = await getBearerToken(cfg);
  const cacheKey = `${cfg.env}:${cfg.username}`;
  const cached = ecomTokenCache.get(cacheKey);
  if (isTokenValid(cached)) {
    return {
      mode: 'live',
      accesstoken: cached.token,
      bearerToken: bearer.accessToken,
      expiry: cached.expiry,
      environment: cfg.env,
      cached: true,
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/api/authentication/token',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${bearer.accessToken}`,
    },
    body: {
      username: cfg.username,
      password: cfg.password,
    },
  });

  const accesstoken = res.data?.accesstoken;
  const expiry = res.data?.expiry || null;
  if (!accesstoken || res.data?.status === false) {
    throw new Error(res.data?.message || 'TCS Step 2 E-Com authentication failed.');
  }

  ecomTokenCache.set(cacheKey, {
    token: accesstoken,
    expiry,
    expiryMs: expiry ? Date.parse(expiry) || Date.now() + 3600_000 : Date.now() + 3600_000,
  });

  return {
    mode: 'live',
    accesstoken,
    bearerToken: bearer.accessToken,
    expiry,
    traceid: res.data?.traceid || '',
    environment: cfg.env,
    cached: false,
  };
};

const splitBuyerName = (fullName) => {
  const parts = String(fullName || 'Verified Buyer').trim().split(/\s+/).filter(Boolean);
  const firstname = ensureMinLen(parts[0] || 'Verified', 'Verified', 3, 50);
  const lastname = ensureMinLen(
    parts.length > 1 ? parts[parts.length - 1] : 'Customer',
    'Customer',
    3,
    50
  );
  const middlename = ensureMinLen(
    parts.length > 2 ? parts.slice(1, -1).join(' ') : lastname,
    lastname,
    3,
    50
  );
  return { firstname, middlename, lastname };
};

const generateSandboxCn = () => {
  const prefix = '7794';
  const suffix = String(Math.floor(10000000 + Math.random() * 89999999));
  return `${prefix}${suffix}`;
};

/**
 * Step 3: POST /ecom/api/booking/create
 */
const createTcsBooking = async ({
  subOrder,
  masterOrder = null,
  seller = null,
  customer = null,
  overrides = {},
}) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);

  const buyerName = splitBuyerName(
    masterOrder?.shippingAddress?.fullName || customer?.name || 'Trusify Buyer'
  );
  const buyerCity = resolveCityInfo(
    overrides.consigneeCity ||
      masterOrder?.shippingAddress?.city ||
      customer?.address?.city ||
      'Karachi',
    'KHI',
    'Karachi'
  );
  const sellerCity = resolveCityInfo(
    seller?.pickupCityName || seller?.pickupCityCode || seller?.address?.city || 'Lahore',
    seller?.pickupCityCode || 'LHE',
    seller?.pickupCityName || 'Lahore'
  );
  const shipperCity = resolveCityInfo(
    cfg.shipperCityName || cfg.shipperCityCode,
    cfg.shipperCityCode || 'LHE',
    cfg.shipperCityName || 'Lahore'
  );

  const items = Array.isArray(subOrder?.items) ? subOrder.items : [];
  const totalPieces = Math.max(
    1,
    Number(overrides.pieces) || items.reduce((s, item) => s + Number(item.quantity || 1), 0) || 1
  );
  const weightInKg = Math.max(0.5, Number(overrides.weightinkg) || Number(totalPieces * 0.5) || 0.5);
  const paymentMethod = masterOrder?.paymentMethod || 'COD';
  const codAmount =
    paymentMethod === 'COD'
      ? Math.min(250000, Math.max(0, Math.round(Number(subOrder?.subtotal || 0))))
      : 0;
  const contentDesc = ensureMinLen(
    overrides.contentdesc ||
      items.map((i) => `${i.quantity || 1}x ${i.title || 'Item'}`).join(', '),
    'Trusify Marketplace Parcel',
    3,
    250
  );

  const bookingPayload = {
    accesstoken: auth.accesstoken,
    consignmentno: '',
    shipperinfo: {
      tcsaccount: ensureMinLen(cfg.accountNo || '04011K1', '04011K1', 3, 12),
      shippername: ensureMinLen(cfg.shipperName, 'Trusify Marketplace', 3, 50),
      address1: ensureMinLen(
        cfg.shipperAddress,
        'Trusify Fulfillment Hub, Gulberg III, Lahore',
        3,
        120
      ),
      countrycode: 'PK',
      countryname: 'Pakistan',
      citycode: shipperCity.citycode,
      cityname: shipperCity.cityname,
      mobile: cfg.shipperMobile,
    },
    consigneeinfo: {
      firstname: buyerName.firstname,
      middlename: buyerName.middlename,
      lastname: buyerName.lastname,
      address1: ensureMinLen(
        masterOrder?.shippingAddress?.street || customer?.address?.street,
        `${buyerCity.cityname} Delivery Address`,
        3,
        120
      ),
      countrycode: 'PK',
      countryname: 'Pakistan',
      citycode: buyerCity.citycode,
      cityname: buyerCity.cityname,
      email: ensureMinLen(customer?.email, 'buyer@trusify.pk', 3, 50),
      mobile: sanitizeMobile11(
        masterOrder?.shippingAddress?.phone || customer?.phone,
        '03001234567'
      ),
    },
    vendorinfo: {
      name: ensureMinLen(seller?.storeName || seller?.name || subOrder?.sellerName, 'Trusify Vendor', 1, 50),
      address1: ensureMinLen(
        seller?.pickupAddress || seller?.storeSettings?.pickupAddress || seller?.address?.street,
        `${sellerCity.cityname} Vendor Warehouse`,
        3,
        120
      ),
      citycode: sellerCity.citycode,
      cityname: sellerCity.cityname,
      mobile: sanitizeMobile11(seller?.pickupMobile || seller?.phone, '03001234567'),
    },
    shipmentinfo: {
      costcentercode: ensureMinLen(
        overrides.costcentercode || seller?.tcsCostCenterCode || 'TRF-01',
        'TRF-01',
        2,
        20
      ),
      referenceno: ensureMinLen(
        subOrder?.trackingNumber || subOrder?._id,
        'TRK-ORDER',
        3,
        50
      ),
      contentdesc: contentDesc,
      servicecode: String(overrides.servicecode || 'O').slice(0, 6),
      shipmentdate: formatTcsDateTime(new Date()),
      currency: 'PKR',
      codamount: codAmount,
      weightinkg: weightInKg,
      pieces: totalPieces,
      fragile: Boolean(overrides.fragile),
      remarks: ensureMinLen(overrides.remarks, 'Trusify Multi-Vendor Dispatch', 3, 500),
      skus: (items.length > 0 ? items : [{ title: 'Marketplace Item', quantity: 1, unitPrice: 250 }]).map(
        (item) => ({
          description: ensureMinLen(item.title || item.name, 'Marketplace Item', 3, 200),
          quantity: Math.max(1, Math.round(Number(item.quantity || 1))),
          weight: Math.max(0.5, Number((weightInKg / Math.max(1, items.length)).toFixed(2))),
          uom: 'KG',
          unitprice: Math.min(250000, Math.max(1, Math.round(Number(item.unitPrice || 250)))),
        })
      ),
    },
  };

  if (auth.mode === 'sandbox-fallback' || !cfg.hasFullCredentials) {
    const cn = generateSandboxCn();
    const traceid = crypto.randomUUID();
    return {
      mode: 'sandbox-fallback',
      consignmentNo: cn,
      message: 'success',
      traceid,
      payload: bookingPayload,
      checkpoints: [
        {
          consignmentno: cn,
          datetime: formatTrackingTimestamp(new Date()),
          recievedby: sellerCity.cityname.toUpperCase(),
          status: 'Rider Booked — Awaiting Pickup at Vendor Warehouse',
        },
      ],
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/api/booking/create',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.bearerToken}`,
    },
    body: bookingPayload,
  });

  const consignmentNo = String(res.data?.consignmentNo || res.data?.ConsignmentNo || '').trim();
  if (!consignmentNo) {
    throw new Error(
      res.data?.error?.[0]?.errorname ||
        res.data?.message ||
        'TCS booking did not return a consignmentNo.'
    );
  }

  return {
    mode: 'live',
    consignmentNo,
    message: res.data?.message || 'success',
    traceid: String(res.data?.traceid || '').trim(),
    payload: bookingPayload,
    checkpoints: [
      {
        consignmentno: consignmentNo,
        datetime: formatTrackingTimestamp(new Date()),
        recievedby: sellerCity.cityname.toUpperCase(),
        status: 'Arrived at TCS Origin Booking Queue',
      },
    ],
  };
};

/**
 * Step 4: POST /ecom/api/booking/createcostcentercode
 */
const createTcsCostCenter = async ({
  costcentercityname,
  costcentercode,
  costcentername,
  pickupaddress,
  returnaddress,
  phoneNumber,
  email,
  accountNumber,
}) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);
  const cityInfo = resolveCityInfo(costcentercityname, 'LHE', 'Lahore');
  const cleanCode = ensureMinLen(
    costcentercode || `CC-${cityInfo.citycode}-${Math.floor(100 + Math.random() * 899)}`,
    'TRF-01',
    2,
    20
  );

  const payload = {
    costcentercityname: cityInfo.cityname.toUpperCase(),
    costcentercode: cleanCode,
    costcentername: ensureMinLen(costcentername, 'Trusify Vendor Warehouse', 3, 50),
    pickupaddress: ensureMinLen(pickupaddress, `${cityInfo.cityname} Seller Hub`, 3, 120),
    returnaddress: ensureMinLen(returnaddress || pickupaddress, `${cityInfo.cityname} Seller Hub`, 3, 120),
    islabelprint: 'yes',
    accountNumber: ensureMinLen(accountNumber || cfg.accountNo || '04011K1', '04011K1', 3, 20),
    phoneNumber: sanitizeMobile11(phoneNumber, '03001234567'),
    email: ensureMinLen(email, 'vendor@trusify.pk', 3, 50),
    accesstoken: auth.accesstoken,
  };

  if (auth.mode === 'sandbox-fallback' || !cfg.hasFullCredentials) {
    return {
      mode: 'sandbox-fallback',
      message: 'SUCCESS',
      costcentercode: cleanCode,
      costcentercityname: payload.costcentercityname,
      costcentercitycode: cityInfo.citycode,
      traceid: crypto.randomUUID(),
      payload,
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/api/booking/createcostcentercode',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.bearerToken}`,
    },
    body: payload,
  });

  if (!res.data?.costcentercode && String(res.data?.message || '').toUpperCase().includes('FAILURE')) {
    throw new Error(res.data.message);
  }

  return {
    mode: 'live',
    message: res.data?.message || 'SUCCESS',
    costcentercode: res.data?.costcentercode || cleanCode,
    costcentercityname: payload.costcentercityname,
    costcentercitycode: cityInfo.citycode,
    traceid: res.data?.traceid || '',
    payload,
  };
};

/**
 * Step 4b: GET /ecom/inquiry/costcenterinquiry
 */
const inquireCostCenters = async ({ customerno } = {}) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);
  const accountNo = customerno || cfg.accountNo || '04011K1';

  if (auth.mode === 'sandbox-fallback' || !cfg.hasFullCredentials) {
    return {
      mode: 'sandbox-fallback',
      detail: [],
      message: 'success',
      traceid: crypto.randomUUID(),
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/inquiry/costcenterinquiry',
    method: 'GET',
    headers: {
      Authorization: `Bearer ${auth.bearerToken}`,
    },
    body: {
      accesstoken: auth.accesstoken,
      accessToken: auth.accesstoken,
      customerno: accountNo,
    },
  });

  return {
    mode: 'live',
    detail: Array.isArray(res.data?.detail) ? res.data.detail : [],
    message: res.data?.message || 'success',
    traceid: res.data?.traceid || '',
  };
};

/**
 * Escapes text for PDF stream text operators.
 */
const escapePdfText = (value) =>
  String(value || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

/**
 * Builds an authentic 6x4 thermal shipping label PDF buffer in pure Node for sandbox/offline printing.
 */
const buildFallback6x4LabelPdf = ({
  consignmentno,
  subOrder = null,
  masterOrder = null,
  seller = null,
  cfg = {},
  printType = 3,
}) => {
  // 6x4 inch thermal dimensions in points (288 x 432 pt) or A4 for Printtype 1/2/4
  const isThermal = Number(printType) === 3;
  const width = isThermal ? 288 : 595;
  const height = isThermal ? 432 : 842;

  const codAmt =
    masterOrder?.paymentMethod === 'COD'
      ? `PKR ${Math.round(Number(subOrder?.subtotal || 0))}`
      : 'PREPAID (PKR 0)';
  const originCode = (seller?.pickupCityCode || cfg.shipperCityCode || 'LHE').toUpperCase();
  const destCity = resolveCityInfo(
    masterOrder?.shippingAddress?.city || 'Karachi',
    'KHI',
    'Karachi'
  );
  const shipperName = ensureMinLen(cfg.shipperName, 'Trusify Marketplace', 3, 40);
  const vendorName = ensureMinLen(seller?.storeName || subOrder?.sellerName, 'Verified Seller', 2, 40);
  const consigneeName = ensureMinLen(masterOrder?.shippingAddress?.fullName, 'Verified Customer', 2, 40);
  const consigneeAddr = ensureMinLen(masterOrder?.shippingAddress?.street, destCity.cityname, 3, 55);
  const consigneePhone = sanitizeMobile11(masterOrder?.shippingAddress?.phone, '03001234567');
  const itemSummary = ensureMinLen(
    (subOrder?.items || []).map((i) => `${i.quantity || 1}x ${i.title || 'Item'}`).join(', '),
    'Trusify Marketplace Parcel',
    3,
    52
  );

  // Deterministic pseudo-barcode bars drawn cleanly on the label
  const barCommands = [];
  const digits = String(consignmentno || '779400000000');
  let x = 24;
  for (let i = 0; i < digits.length * 4; i += 1) {
    const code = digits.charCodeAt(i % digits.length) + i * 7;
    const barW = (code % 3) + 1;
    if (i % 2 === 0 && x + barW < width - 24) {
      barCommands.push(`${x} ${height - 135} ${barW} 38 re f`);
    }
    x += barW + 2;
  }

  const lines = [
    'q',
    // Header brand block
    `0.06 0.09 0.16 rg`,
    `16 ${height - 54} ${width - 32} 38 re f`,
    `1 1 1 rg`,
    `BT /F2 16 Tf 24 ${height - 39} Td (TCS EXPRESS E-COM) Tj ET`,
    `BT /F1 8 Tf ${width - 108} ${height - 38} Td (${originCode} -> ${destCity.citycode}) Tj ET`,
    // Black stroke border box
    `0.1 0.1 0.1 RG 1 w`,
    `16 18 ${width - 32} ${height - 76} re S`,
    // CN & Barcode area
    `0.06 0.09 0.16 rg`,
    `BT /F2 11 Tf 24 ${height - 76} Td (CN: ${escapePdfText(consignmentno)}) Tj ET`,
    `BT /F1 8 Tf 24 ${height - 90} Td (Ref: ${escapePdfText(subOrder?.trackingNumber || consignmentno)} | Cost Center: ${escapePdfText(subOrder?.tcsCostCenterCode || seller?.tcsCostCenterCode || 'TRF-01')}) Tj ET`,
    ...barCommands,
    // COD / Amount badge box
    `0.95 0.96 0.98 rg 22 ${height - 178} ${width - 44} 32 re f`,
    `0.06 0.09 0.16 rg`,
    `BT /F2 11 Tf 28 ${height - 165} Td (${escapePdfText(codAmt)}) Tj ET`,
    `BT /F1 8 Tf ${width - 122} ${height - 165} Td (Weight: ${subOrder?.tcsWeightKg || 0.5} KG | Pcs: ${subOrder?.tcsPieces || 1}) Tj ET`,
    // Consignee section
    `BT /F2 9 Tf 24 ${height - 204} Td (DELIVER TO:) Tj ET`,
    `BT /F2 10 Tf 24 ${height - 220} Td (${escapePdfText(consigneeName)}) Tj ET`,
    `BT /F1 8.5 Tf 24 ${height - 235} Td (${escapePdfText(consigneeAddr)}) Tj ET`,
    `BT /F1 8.5 Tf 24 ${height - 249} Td (${escapePdfText(destCity.cityname)} (${destCity.citycode}), PK | Tel: ${escapePdfText(consigneePhone)}) Tj ET`,
    // Shipper / Vendor section
    `0.85 0.88 0.92 RG 22 ${height - 262} m ${width - 22} ${height - 262} l S`,
    `0.06 0.09 0.16 rg`,
    `BT /F2 9 Tf 24 ${height - 280} Td (SHIPPER / PICKUP VENDOR:) Tj ET`,
    `BT /F1 8.5 Tf 24 ${height - 295} Td (${escapePdfText(shipperName)} / ${escapePdfText(vendorName)}) Tj ET`,
    `BT /F1 8 Tf 24 ${height - 309} Td (Origin: ${escapePdfText(seller?.pickupAddress || cfg.shipperAddress || 'Lahore Hub')}) Tj ET`,
    // Shipment contents
    `0.85 0.88 0.92 RG 22 ${height - 322} m ${width - 22} ${height - 322} l S`,
    `0.06 0.09 0.16 rg`,
    `BT /F2 8.5 Tf 24 ${height - 340} Td (CONTENTS:) Tj ET`,
    `BT /F1 8 Tf 24 ${height - 355} Td (${escapePdfText(itemSummary)}) Tj ET`,
    `BT /F1 7.5 Tf 24 28 Td (Generated by Trusify TCS E-Com Integration | PrintType=${printType}) Tj ET`,
    'Q',
  ].join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj`,
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    `6 0 obj << /Length ${Buffer.byteLength(lines, 'utf8')} >>\nstream\n${lines}\nendstream\nendobj`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
};

/**
 * Step 5: GET /ecom/api/print/label
 */
const printTcsLabelPdf = async ({
  consignmentno,
  shipperdetail = 'true',
  Printtype = 3,
  subOrder = null,
  masterOrder = null,
  seller = null,
}) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);
  const cleanCn = String(consignmentno || '').trim();
  const safePrintType = [1, 2, 3, 4].includes(Number(Printtype)) ? Number(Printtype) : 3;

  if (
    auth.mode === 'live' &&
    cfg.hasFullCredentials &&
    subOrder?.tcsMode !== 'sandbox-fallback'
  ) {
    try {
      const res = await tcsHttpRequest({
        baseUrl: cfg.baseUrl,
        path: '/ecom/api/print/label',
        method: 'GET',
        headers: {
          Authorization: `Bearer ${auth.bearerToken}`,
        },
        body: {
          consignmentno: cleanCn,
          shipperdetail: String(shipperdetail),
          Printtype: safePrintType,
          accesstoken: auth.accesstoken,
        },
        responseType: 'buffer',
      });
      if (Buffer.isBuffer(res.data)) {
        return {
          mode: 'live',
          buffer: res.data,
          filename: `${cleanCn}.pdf`,
        };
      }
    } catch {
      // Fallback to generated 6x4 waybill if sandbox returns CN not found
    }
  }

  return {
    mode: 'sandbox-fallback',
    buffer: buildFallback6x4LabelPdf({
      consignmentno: cleanCn,
      subOrder,
      masterOrder,
      seller,
      cfg,
      printType: safePrintType,
    }),
    filename: `${cleanCn}.pdf`,
  };
};

/**
 * Step 6a: POST /ecom/api/booking/cancel
 */
const cancelTcsBooking = async ({ consignmentNumber }) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);
  const payload = {
    consignmentNumber: String(consignmentNumber || '').trim(),
    accesstoken: auth.accesstoken,
  };

  if (auth.mode === 'sandbox-fallback' || !cfg.hasFullCredentials) {
    return {
      mode: 'sandbox-fallback',
      message: 'SUCCESS',
      traceid: crypto.randomUUID(),
      payload,
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/api/booking/cancel',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.bearerToken}`,
    },
    body: payload,
  });

  if (String(res.data?.message || '').toLowerCase().includes('failure')) {
    throw new Error(res.data.message);
  }

  return {
    mode: 'live',
    message: res.data?.message || 'SUCCESS',
    traceid: res.data?.traceid || '',
    payload,
  };
};

/**
 * Step 6b: POST /ecom/api/booking/reverse
 */
const reverseTcsPickup = async ({ costcentercode, consignmentno, consigneemobno }) => {
  const cfg = await resolveEffectiveTcsConfig();
  const auth = await getEcomAccessToken(cfg);
  const payload = {
    costcentercode: String(costcentercode || 'TRF-01').trim(),
    consignmentno: String(consignmentno || '').trim(),
    consigneemobno: sanitizeMobile11(consigneemobno, '03001234567'),
    accesstoken: auth.accesstoken,
  };

  if (auth.mode === 'sandbox-fallback' || !cfg.hasFullCredentials) {
    return {
      mode: 'sandbox-fallback',
      message: 'SUCCESS',
      status: 'true',
      reverseConsignmentNo: generateSandboxCn(),
      accesstoken: auth.accesstoken,
      traceid: crypto.randomUUID(),
      payload,
    };
  }

  const res = await tcsHttpRequest({
    baseUrl: cfg.baseUrl,
    path: '/ecom/api/booking/reverse',
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.bearerToken}`,
    },
    body: payload,
  });

  return {
    mode: 'live',
    message: res.data?.message || 'SUCCESS',
    status: String(res.data?.status || 'true'),
    reverseConsignmentNo: res.data?.consignmentNo || payload.consignmentno,
    accesstoken: res.data?.accesstoken || auth.accesstoken,
    traceid: res.data?.traceid || '',
    payload,
  };
};

const buildFallbackTrackingFromSubOrder = (cn, subOrder = null) => {
  const buyerName = subOrder?.masterOrderId?.shippingAddress?.fullName || subOrder?.customerId?.name || 'Verified Buyer';
  const destCity = (subOrder?.masterOrderId?.shippingAddress?.city || 'Karachi').toUpperCase();
  const originCity = (subOrder?.sellerId?.pickupCityName || 'Lahore').toUpperCase();
  const shipper = subOrder?.sellerName || 'Trusify Marketplace';

  const statusMap = {
    Pending: 'Booked — Awaiting Rider Pickup',
    Packed: 'Rider Pickup Scheduled',
    Shipped: 'Arrived at TCS Facility',
    'Out for Delivery': 'Out For Delivery',
    Delivered: 'Shipment Delivered',
    Cancelled: 'Shipment Cancelled',
    Returned: 'Return To Origin',
  };

  const currentText = subOrder?.tcsCurrentStatus || statusMap[subOrder?.status] || 'Arrived at TCS Facility';
  const storedCheckpoints = Array.isArray(subOrder?.tcsCheckpoints) && subOrder.tcsCheckpoints.length > 0
    ? subOrder.tcsCheckpoints
    : (subOrder?.timeline || [])
        .slice()
        .reverse()
        .map((ev) => ({
          consignmentno: cn,
          datetime: formatTrackingTimestamp(ev.timestamp || subOrder?.createdAt || new Date()),
          recievedby: ev.status === 'Delivered' ? buyerName.toUpperCase() : ev.location || originCity,
          status: ev.note || ev.status,
        }));

  if (storedCheckpoints.length === 0) {
    storedCheckpoints.push({
      consignmentno: cn,
      datetime: formatTrackingTimestamp(subOrder?.tcsBookedAt || new Date()),
      recievedby: originCity,
      status: currentText,
    });
  }

  return {
    mode: 'sandbox-fallback',
    shipmentinfo: [
      {
        consignmentno: cn,
        bookingdate: formatTrackingTimestamp(subOrder?.tcsBookedAt || subOrder?.createdAt || new Date()),
        shipper,
        consignee: buyerName,
        origin: originCity,
        origincountry: 'PAK',
        destination: destCity,
        destinationcountry: 'PAK',
        referenceno: subOrder?.trackingNumber || 'NA',
      },
    ],
    deliveryinfo: [
      {
        consignmentno: cn,
        station: destCity,
        datetime: storedCheckpoints[0]?.datetime || formatTrackingTimestamp(new Date()),
        recievedby: subOrder?.status === 'Delivered' ? buyerName.toUpperCase() : null,
        status: currentText,
        code: subOrder?.status === 'Delivered' ? 'OK' : subOrder?.status === 'Returned' ? 'RO' : 'SC',
        allowshow: 'Y',
      },
    ],
    checkpoints: storedCheckpoints,
    shipmentsummary: `Current Status: ${currentText.toUpperCase()}\nUpdated: ${
      storedCheckpoints[0]?.datetime || formatTrackingTimestamp(new Date())
    }`,
    timezone: 'GMT+05:00',
    message: 'SUCCESS',
    traceid: subOrder?.tcsTraceId || crypto.randomUUID(),
  };
};

/**
 * Step 7: GET /tracking/api/Tracking/GetDynamicTrackDetail
 */
const trackTcsShipment = async ({ consignmentno, subOrder = null }) => {
  const cfg = await resolveEffectiveTcsConfig();
  const cleanCn = String(consignmentno || '').trim();
  if (!cleanCn) {
    throw new Error('Consignment number is required.');
  }

  if (cfg.clientId && cfg.clientSecret && subOrder?.tcsMode !== 'sandbox-fallback') {
    try {
      const bearer = await getBearerToken(cfg);
      const res = await tcsHttpRequest({
        baseUrl: cfg.baseUrl,
        path: '/tracking/api/Tracking/GetDynamicTrackDetail',
        method: 'GET',
        headers: {
          Authorization: `Bearer ${bearer.accessToken}`,
        },
        body: {
          consignee: [cleanCn],
        },
      });
      if (res.data?.message === 'SUCCESS' && Array.isArray(res.data?.checkpoints)) {
        return {
          mode: 'live',
          ...res.data,
        };
      }
    } catch {
      // Fall back to local SubOrder TCS checkpoints if sandbox CN is not yet indexed upstream
    }
  }

  return buildFallbackTrackingFromSubOrder(cleanCn, subOrder);
};

/**
 * Step 8a: GET /ecom/api/setup/citylistbycountry
 */
const getPakistanCities = async () => {
  const cfg = await resolveEffectiveTcsConfig();
  if (cfg.clientId && cfg.clientSecret) {
    try {
      const bearer = await getBearerToken(cfg);
      const res = await tcsHttpRequest({
        baseUrl: cfg.baseUrl,
        path: '/ecom/api/setup/citylistbycountry',
        method: 'GET',
        headers: {
          Authorization: `Bearer ${bearer.accessToken}`,
        },
        body: {
          countrycode: ['PK'],
        },
      });
      if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
        return {
          mode: 'live',
          data: res.data.data,
          traceid: res.data.traceid || '',
        };
      }
    } catch {
      // Return built-in Pakistan TCS city codes
    }
  }

  return {
    mode: 'sandbox-fallback',
    data: PAKISTAN_CITIES,
  };
};

/**
 * Step 8b: GET /ecom/api/setup/areacode
 */
const getAreaCodes = async ({ citycode = 'KHI', area = '' } = {}) => {
  const cfg = await resolveEffectiveTcsConfig();
  if (cfg.clientId && cfg.clientSecret) {
    try {
      const bearer = await getBearerToken(cfg);
      const res = await tcsHttpRequest({
        baseUrl: cfg.baseUrl,
        path: '/ecom/api/setup/areacode',
        method: 'GET',
        headers: {
          Authorization: `Bearer ${bearer.accessToken}`,
        },
        body: {
          citycode: String(citycode || 'KHI').toUpperCase(),
          area: String(area || ''),
        },
      });
      return {
        mode: 'live',
        count: res.data?.count || '0',
        data: Array.isArray(res.data?.data) ? res.data.data : [],
      };
    } catch {
      // Fall through cleanly
    }
  }

  return {
    mode: 'sandbox-fallback',
    count: '0',
    data: [],
  };
};

module.exports = {
  TCS_BASE_URLS,
  PAKISTAN_CITIES,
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
};
