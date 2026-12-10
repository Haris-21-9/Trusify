const PROD_BACKEND_API_URL = 'https://trusify-pi.vercel.app/api';
const isLocalhostHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
const envApiUrl = String(import.meta.env?.VITE_API_URL || '').trim();
const effectiveEnvApiUrl =
  !isLocalhostHost && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envApiUrl)
    ? ''
    : envApiUrl;
const rawApiBase = (
  effectiveEnvApiUrl || (isLocalhostHost ? '/api' : PROD_BACKEND_API_URL)
)
  .trim()
  .replace(/\/+$/, '');
export const API_BASE =
  rawApiBase === '/api' || rawApiBase.endsWith('/api')
    ? rawApiBase
    : `${rawApiBase}/api`;

const getStoredToken = () => {
  try {
    return (
      localStorage.getItem('trusify_customer_token') ||
      localStorage.getItem('trusify_token') ||
      ''
    );
  } catch {
    return '';
  }
};

const TRANSIENT_PROXY_STATUSES = new Set([500, 502, 503, 504]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const requestJson = async (path, options = {}) => {
  const token = getStoredToken();
  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 3 : 1;
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        cache: 'no-store',
        ...options,
        headers,
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok) {
        const isTransientGetError =
          TRANSIENT_PROXY_STATUSES.has(response.status) &&
          (!contentType.includes('application/json') || response.status === 503);
        if (attempt < maxAttempts && isTransientGetError) {
          await sleep(650 * attempt);
          continue;
        }
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(
          errorBody.message || errorBody.error || `Request failed (${response.status})`
        );
      }

      if (!contentType.includes('application/json')) {
        throw new Error(
          `Backend API returned non-JSON response for ${API_BASE}${path}. Check that VITE_API_URL points to your Trusify backend /api URL.`
        );
      }

      return response.json();
    } catch (error) {
      lastError = error;
      // Retry idempotent GET requests when backend watcher briefly restarts
      const isNetworkError = error?.name === 'TypeError';
      if (attempt < maxAttempts && isNetworkError) {
        await sleep(500);
        continue;
      }
      throw error;
    }
  }

  throw lastError;
};

const mapDemandTag = (trend) => {
  if (trend === 'Surging') return 'Selling Fast';
  if (trend === 'Steady') return 'High Demand';
  return 'Trending';
};

const round2 = (num) => Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;

const normalizeProduct = (product) => {
  const stockLeft = Number(product.stock ?? product.stockLeft ?? 0);
  const soldCount = Number(product.soldCount ?? 0);
  const rawPrice = round2(product.price ?? 0);
  const rawOriginalPrice = round2(product.originalPrice ?? 0);
  const rawDiscount = Math.min(95, Math.max(0, Number(product.discountPercent ?? product.discount ?? 0)));

  const originalPrice =
    rawOriginalPrice > rawPrice
      ? rawOriginalPrice
      : rawDiscount > 0 && rawDiscount < 95 && rawPrice > 0
      ? round2(rawPrice / (1 - rawDiscount / 100))
      : 0;
  const price =
    rawOriginalPrice > rawPrice && rawDiscount > 0 && rawPrice === rawOriginalPrice
      ? round2(rawOriginalPrice * (1 - rawDiscount / 100))
      : rawPrice;
  const computedDiscount =
    rawDiscount ||
    (originalPrice > price && originalPrice > 0
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0);

  const primaryImage =
    product.imageUrl ||
    product.image ||
    (Array.isArray(product.images) ? product.images.find(Boolean) : '') ||
    '';
  const normalizedImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean)
      : primaryImage
      ? [primaryImage]
      : [];

  return {
    id: product._id || product.id,
    _id: product._id || product.id,
    title: product.title || 'Untitled Product',
    description: product.description || '',
    category: product.category || 'General',
    subCategory: product.subCategory || '',
    sku: product.sku || '',
    price,
    originalPrice,
    discount: computedDiscount,
    stockLeft,
    stockTotal: Number(product.stockTotal ?? Math.max(stockLeft + soldCount, 1)),
    soldCount,
    rating: Number(product.rating ?? 0),
    reviews: Number(product.reviewCount ?? product.reviews ?? 0),
    image: primaryImage,
    images: normalizedImages,
    isFlashSale: Boolean(product.isFlashSale),
    vendorName:
      product.sellerId?.storeName ||
      product.sellerName ||
      product.vendorName ||
      'Verified Store',
    aiSentiment: Number(
      product.sellerId?.sentimentScore ??
        product.sellerId?.aiTrustScore ??
        product.aiSentiment ??
        95
    ),
    demandTag: product.demandTag || mapDemandTag(product.demandPrediction?.trend),
    longevityPrediction: product.longevityPrediction || null,
    swatches: Array.isArray(product.swatches) ? product.swatches : [],
    createdAt: product.createdAt || null,
  };
};

const STATUS_TO_STEP_INDEX = {
  Pending: 0,
  Packed: 1,
  Shipped: 2,
  'Out for Delivery': 3,
  Delivered: 3,
};

const mapSubOrderToTracking = (subOrder, vendorCount = 1) => {
  const items = Array.isArray(subOrder.items) ? subOrder.items : [];
  const firstTitle = items[0]?.title || 'Trusify Order';
  const itemSummary =
    items.length > 1 ? `${firstTitle} (+${items.length - 1} more)` : firstTitle;

  const rawSteps = Array.isArray(subOrder.timeline) ? subOrder.timeline : [];
  const defaultSteps = [
    { title: 'Order Placed', detail: 'Confirmed with seller', time: 'Completed' },
    { title: 'Packed by Vendor', detail: 'Preparing parcel', time: 'Pending' },
    { title: 'In Transit', detail: 'With courier partner', time: 'Pending' },
    { title: 'Out for Delivery', detail: 'Arriving soon', time: 'Pending' },
  ];

  const mappedSteps = defaultSteps.map((step, idx) => {
    const matched = rawSteps[idx];
    if (!matched) return step;
    return {
      title: matched.status || step.title,
      detail: matched.note || matched.location || step.detail,
      time: matched.timestamp
        ? new Date(matched.timestamp).toLocaleString('en-PK', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : step.time,
    };
  });

  return {
    trackingId: subOrder.trackingNumber,
    itemSummary,
    vendorName:
      subOrder.seller?.storeName ||
      subOrder.sellerId?.storeName ||
      subOrder.sellerName ||
      'Verified Store',
    vendorCount,
    courier:
      subOrder.courierName && subOrder.courierName !== 'Pending Assignment'
        ? subOrder.courierName
        : 'Trusify Express Logistics',
    eta: subOrder.status === 'Delivered' ? 'Delivered' : '2 - 3 Business Days',
    currentStepIndex: STATUS_TO_STEP_INDEX[subOrder.status] ?? 0,
    steps: mappedSteps,
    tcsConsignmentNumber: subOrder.tcsConsignmentNumber || '',
    tcsReverseCn: subOrder.tcsReverseCn || '',
    tcsCurrentStatus: subOrder.tcsCurrentStatus || '',
  };
};

export const fetchCatalogData = async () => {
  const data = await requestJson('/customer/products');
  const rawList = Array.isArray(data?.products) ? data.products : [];
  const products = rawList.map(normalizeProduct);
  const categories = Array.isArray(data?.categories) ? data.categories : [];
  return { products, categories };
};

export const fetchProducts = async () => {
  const { products } = await fetchCatalogData();
  return products;
};

export const fetchProductDetails = async (productId) => {
  const data = await requestJson(`/customer/products/${encodeURIComponent(productId)}`);
  return {
    product: data?.product ? normalizeProduct(data.product) : null,
    reviews: Array.isArray(data?.reviews) ? data.reviews : [],
    ratingBreakdown: Array.isArray(data?.ratingBreakdown) ? data.ratingBreakdown : [],
    sellerStats: data?.sellerStats || null,
  };
};

export const fetchCategories = async () => {
  const data = await requestJson('/customer/categories');
  return Array.isArray(data?.categories) ? data.categories : [];
};

export const fetchReviews = async (limit = 6) => {
  const data = await requestJson(`/customer/reviews?limit=${limit}`);
  return Array.isArray(data?.reviews) ? data.reviews : [];
};

export const fetchOrders = async () => {
  if (!getStoredToken()) return [];
  const data = await requestJson('/customer/orders');
  const masterOrders = Array.isArray(data?.orders) ? data.orders : [];
  const flattened = [];
  for (const order of masterOrders) {
    const subOrders = Array.isArray(order.subOrderIds) ? order.subOrderIds : [];
    for (const sub of subOrders) {
      if (sub && sub.trackingNumber) {
        flattened.push(mapSubOrderToTracking(sub, subOrders.length || 1));
      }
    }
  }
  return flattened;
};

export const fetchOrderByTrackingId = async (trackingId) => {
  const cleanId = trackingId.trim().toUpperCase();
  const data = await requestJson(`/customer/track/${encodeURIComponent(cleanId)}`);
  return mapSubOrderToTracking(data, 1);
};

export const createOrder = async ({ items, paymentMethod, shippingAddress }) => {
  const payload = {
    items: items.map((item) => ({
      productId: item._id || item.id,
      quantity: Number(item.quantity || 1),
    })),
    paymentMethod: paymentMethod === 'online' ? 'Online Payment' : 'COD',
    shippingAddress,
  };

  const data = await requestJson('/customer/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  const subOrders = Array.isArray(data?.subOrders) ? data.subOrders : [];
  const firstSub = subOrders[0];
  const trackingId =
    firstSub?.trackingNumber || data?.masterOrder?.orderNumber || '';

  return {
    ...(firstSub ? mapSubOrderToTracking(firstSub, subOrders.length) : {}),
    trackingId,
    total: Number(data?.masterOrder?.totalAmount ?? 0),
    savings: Number(data?.masterOrder?.totalSavings ?? 0),
    vendorCount: subOrders.length || 1,
    customerEstimatedSavings: data?.customerEstimatedSavings,
  };
};

export const subscribeNewsletter = (email) =>
  requestJson('/customer/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

export const fetchBrandConfig = () => requestJson('/brand/config');

export const fetchHealth = () => requestJson('/health');

export const trackVisitorSession = (payload) =>
  requestJson('/customer/visitors/track', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchFullOrderHistory = async () => {
  if (!getStoredToken()) return [];
  const data = await requestJson('/customer/orders');
  return Array.isArray(data?.orders) ? data.orders : [];
};

export const cancelSubOrder = (subOrderId, payload) =>
  requestJson(`/customer/orders/${subOrderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const requestSubOrderReturn = (subOrderId, payload) =>
  requestJson(`/customer/orders/${subOrderId}/return`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const submitCustomerReview = (payload) =>
  requestJson('/customer/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchSmartCloset = () => requestJson('/customer/closet');

export const addClosetItem = (payload) =>
  requestJson('/customer/closet', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const deleteClosetItem = (itemId) =>
  requestJson(`/customer/closet/${itemId}`, {
    method: 'DELETE',
  });

export const getTradeInQuote = (payload) =>
  requestJson('/customer/trade-in/quote', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const submitTradeIn = (payload) =>
  requestJson('/customer/trade-in', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchMyTradeIns = () => requestJson('/customer/trade-in');

export const fetchTcsLiveTracking = (cn) =>
  requestJson(`/tcs/track/${encodeURIComponent(cn)}`);

export const fetchMe = () => requestJson('/auth/me');

export const fetchAccountOverview = () => requestJson('/customer/account-overview');

export const updateBuyerProfile = (payload) =>
  requestJson('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const toggleFollowVendor = (sellerId) =>
  requestJson(`/customer/stores/${encodeURIComponent(sellerId)}/follow`, {
    method: 'POST',
  });
