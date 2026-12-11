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
const API_BASE_URL =
  rawApiBase === '/api' || rawApiBase.endsWith('/api')
    ? rawApiBase
    : `${rawApiBase}/api`;

export const decodeJwtPayload = (token) => {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

const isAllowedSellerRole = (role, payload = null) => {
  const normalized = String(role || '').toLowerCase();
  if (normalized !== 'seller' && normalized !== 'admin') return false;
  if (payload && typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
    return false;
  }
  return true;
};

export const getStoredSellerSession = () => {
  try {
    const rawUser = localStorage.getItem('trusify_user');
    const parsedUser = rawUser ? JSON.parse(rawUser) : null;
    const sellerSpecificToken = localStorage.getItem('trusify_seller_token') || '';
    const sharedToken = localStorage.getItem('trusify_token') || '';

    let token = '';
    let jwtPayload = null;

    if (sellerSpecificToken) {
      const payload = decodeJwtPayload(sellerSpecificToken);
      if (isAllowedSellerRole(payload?.role, payload)) {
        token = sellerSpecificToken;
        jwtPayload = payload;
      } else {
        localStorage.removeItem('trusify_seller_token');
      }
    }

    if (!token && sharedToken) {
      const payload = decodeJwtPayload(sharedToken);
      if (isAllowedSellerRole(payload?.role, payload)) {
        token = sharedToken;
        jwtPayload = payload;
      }
    }

    const user = parsedUser && isAllowedSellerRole(parsedUser.role) ? parsedUser : null;
    const storedVendorId = localStorage.getItem('trusify_seller_vendor_id') || '';
    const vendorId =
      token ? storedVendorId || user?._id || jwtPayload?.id || jwtPayload?._id || '' : '';
    const launchedByAdmin = localStorage.getItem('trusify_launched_by_admin') === 'true';
    const adminReturnUrl = localStorage.getItem('trusify_admin_return_url') || '';
    return {
      user,
      token,
      vendorId,
      launchedByAdmin,
      adminReturnUrl,
    };
  } catch {
    return {
      user: null,
      token: null,
      vendorId: '',
      launchedByAdmin: false,
      adminReturnUrl: '',
    };
  }
};

const TRANSIENT_RETRY_STATUSES = new Set([502, 503, 504]);

const fetchWithGetRetry = async (url, fetchOptions = {}) => {
  const method = String(fetchOptions.method || 'GET').toUpperCase();
  try {
    const response = await fetch(url, fetchOptions);
    if (method === 'GET' && TRANSIENT_RETRY_STATUSES.has(response.status)) {
      await new Promise((r) => setTimeout(r, 900));
      return fetch(url, fetchOptions);
    }
    return response;
  } catch (networkErr) {
    if (method === 'GET') {
      await new Promise((r) => setTimeout(r, 900));
      return fetch(url, fetchOptions);
    }
    throw networkErr;
  }
};

const requestJson = async (path, options = {}) => {
  const { token } = getStoredSellerSession();
  const headers = {
    'Content-Type': 'application/json',
    'X-Terminal-Source': 'seller-terminal',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetchWithGetRetry(`${API_BASE_URL}${path}`, {
    cache: 'no-store',
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      `Backend API returned non-JSON response for ${API_BASE_URL}${path}. Check that VITE_API_URL points to your Trusify backend /api URL.`
    );
    err.status = response.status;
    throw err;
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && !path.startsWith('/auth/')) {
    try {
      localStorage.removeItem('trusify_seller_token');
      const shared = localStorage.getItem('trusify_token');
      if (shared && isAllowedSellerRole(decodeJwtPayload(shared)?.role)) {
        localStorage.removeItem('trusify_token');
      }
    } catch {
      // Ignore storage errors
    }
  }
  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
};

export const loginSellerApi = (payload) =>
  requestJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ ...payload, portal: 'seller' }),
  });

export const verifySeller2FaApi = (payload) =>
  requestJson('/auth/login/verify-2fa', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const verifySellerEmailOtpApi = (payload) =>
  requestJson('/auth/signup/verify-email-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const sendSellerSignupEmailOtpApi = (payload) =>
  requestJson('/auth/signup/send-email-otp', {
    method: 'POST',
    body: JSON.stringify({ ...payload, role: 'seller' }),
  });

export const resendSellerEmailOtpApi = (payload) =>
  requestJson('/auth/signup/resend-email-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const bootstrapSellerTerminal = (vendorId) =>
  requestJson(`/seller/session/bootstrap/${vendorId}`);

export const returnToAdminConsole = () =>
  requestJson('/seller/return-to-admin', {
    method: 'POST',
  });

export const fetchSellerDashboard = (sellerId) =>
  requestJson(`/seller/${sellerId}/dashboard`);

export const fetchSellerOrders = (sellerId) =>
  requestJson(`/seller/${sellerId}/orders`);

export const createVendorProduct = (vendorId, payload) =>
  requestJson(vendorId ? `/seller/${vendorId}/products` : '/seller/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateSellerProduct = (productId, payload) =>
  requestJson(`/seller/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const deleteSellerProduct = (vendorId, productId) =>
  requestJson(
    vendorId ? `/seller/${vendorId}/products/${productId}` : `/seller/products/${productId}`,
    {
      method: 'DELETE',
    }
  );

export const clearAllSellerNotifications = (vendorId = '') => {
  const params = new URLSearchParams({ role: 'seller' });
  if (vendorId) params.set('userId', vendorId);
  return requestJson(`/notifications/clear-all?${params.toString()}`, {
    method: 'DELETE',
  });
};

export const deleteSellerReview = (reviewId) =>
  requestJson(`/sentiment/reviews/${reviewId}`, {
    method: 'DELETE',
  });

export const dispatchSellerOrder = (subOrderId, payload) =>
  requestJson(`/seller/orders/${subOrderId}/dispatch`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const fetchSellerNotifications = (vendorId, { type = 'all', unreadOnly = false } = {}) => {
  const params = new URLSearchParams({ role: 'seller' });
  if (vendorId) params.set('userId', vendorId);
  if (type && type !== 'all') params.set('type', type);
  if (unreadOnly) params.set('unreadOnly', 'true');
  return requestJson(`/notifications?${params.toString()}`);
};

export const markSellerNotificationRead = (notificationId, isReadOrVendorId = true, vendorId = '') => {
  const isRead = typeof isReadOrVendorId === 'boolean' ? isReadOrVendorId : true;
  const resolvedVendorId =
    typeof isReadOrVendorId === 'string' && !vendorId ? isReadOrVendorId : vendorId;
  const params = new URLSearchParams({ role: 'seller' });
  if (resolvedVendorId) params.set('userId', resolvedVendorId);
  return requestJson(`/notifications/${notificationId}/read?${params.toString()}`, {
    method: 'PATCH',
    body: JSON.stringify({ isRead, role: 'seller', userId: resolvedVendorId }),
  });
};

export const markAllSellerNotificationsRead = (vendorId = '') => {
  const params = new URLSearchParams({ role: 'seller' });
  if (vendorId) params.set('userId', vendorId);
  return requestJson(`/notifications/read-all?${params.toString()}`, {
    method: 'PATCH',
    body: JSON.stringify({ role: 'seller', userId: vendorId }),
  });
};

export const deleteSellerNotification = (notificationId, vendorId = '') => {
  const params = new URLSearchParams({ role: 'seller' });
  if (vendorId) params.set('userId', vendorId);
  return requestJson(`/notifications/${notificationId}?${params.toString()}`, {
    method: 'DELETE',
  });
};

export const fetchSellerSettings = (vendorId) =>
  requestJson(`/seller/${vendorId}/settings`);

export const updateSellerSettings = (vendorId, payload) =>
  requestJson(`/seller/${vendorId}/settings`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const updateSellerProfile = (vendorId, payload) =>
  requestJson(`/seller/${vendorId}/profile`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const resetSellerPassword = (vendorId, payload) =>
  requestJson(`/seller/${vendorId}/reset-password`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const fetchSellerPageTheme = (vendorId) =>
  requestJson(`/seller/${vendorId}/theme`);

export const updateSellerPageTheme = (vendorId, payload) =>
  requestJson(`/seller/${vendorId}/theme`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const resetSellerPageTheme = (vendorId) =>
  requestJson(`/seller/${vendorId}/theme/reset`, {
    method: 'POST',
  });

export const fetchSellerSentimentAnalytics = ({
  sellerId = '',
  star = null,
  filter = 'all',
  topic = '',
} = {}) => {
  const params = new URLSearchParams();
  if (sellerId) params.set('sellerId', sellerId);
  if (star) params.set('star', String(star));
  if (filter) params.set('filter', filter);
  if (topic) params.set('topic', topic);
  const query = params.toString();
  return requestJson(`/sentiment/analytics${query ? `?${query}` : ''}`);
};

export const replyToSellerReview = (reviewId, reply) =>
  requestJson(`/sentiment/reviews/${reviewId}/reply`, {
    method: 'PATCH',
    body: JSON.stringify({ reply }),
  });

export const fetchGlobalBrandConfig = async () => {
  const response = await fetchWithGetRetry(`${API_BASE_URL}/brand/config`, {
    cache: 'no-store',
    headers: { 'X-Terminal-Source': 'seller-terminal' },
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      `Backend API returned non-JSON response for ${API_BASE_URL}${path}. Check that VITE_API_URL points to your Trusify backend /api URL.`
    );
    err.status = response.status;
    throw err;
  }

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && !path.startsWith('/auth/')) {
    try {
      localStorage.removeItem('trusify_seller_token');
      const shared = localStorage.getItem('trusify_token');
      if (shared && isAllowedSellerRole(decodeJwtPayload(shared)?.role)) {
        localStorage.removeItem('trusify_token');
      }
    } catch {
      // Ignore storage errors
    }
  }
  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
};

export const fetchTcsCities = () => requestJson('/tcs/cities');

export const fetchSellerTcsCostCenters = (vendorId) =>
  requestJson(`/tcs/cost-centers${vendorId ? `?vendorId=${vendorId}` : ''}`);

export const registerSellerTcsCostCenter = (vendorId, payload) =>
  requestJson(`/seller/${vendorId}/tcs-cost-center`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const bookTcsRider = (vendorId, subOrderId, payload) =>
  requestJson(`/seller/${vendorId}/orders/${subOrderId}/book-tcs`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const cancelTcsPickup = (subOrderId) =>
  requestJson(`/tcs/cancel/${subOrderId}`, {
    method: 'POST',
  });

export const trackTcsShipment = (cn) =>
  requestJson(`/tcs/track/${encodeURIComponent(cn)}`);

export const openTcsLabelPdf = async (cn, printType = 3) => {
  const { token } = getStoredSellerSession();
  const response = await fetch(
    `${API_BASE_URL}/tcs/label/${encodeURIComponent(cn)}?printtype=${printType}&shipperdetail=true`,
    {
      headers: {
        'X-Terminal-Source': 'seller-terminal',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || `Failed to print TCS label (${response.status})`);
  }
  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `${cn}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
};
