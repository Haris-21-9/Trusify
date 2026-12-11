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

const decodeJwtPayload = (token) => {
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

const isUsableAdminToken = (payload) => {
  if (!payload || payload.role !== 'admin') return false;
  if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
    return false;
  }
  return true;
};

const getAuthToken = () => {
  try {
    const adminToken = localStorage.getItem('trusify_admin_token') || '';
    if (adminToken) {
      const payload = decodeJwtPayload(adminToken);
      if (isUsableAdminToken(payload)) {
        return adminToken;
      }
      localStorage.removeItem('trusify_admin_token');
    }

    const fallbackToken = localStorage.getItem('trusify_token') || '';
    if (fallbackToken) {
      const payload = decodeJwtPayload(fallbackToken);
      if (isUsableAdminToken(payload)) {
        return fallbackToken;
      }
      if (payload?.role === 'admin') {
        localStorage.removeItem('trusify_token');
      }
    }
    return '';
  } catch {
    return '';
  }
};

const TRANSIENT_PROXY_STATUSES = new Set([500, 502, 504]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 3 : 1;
  const headers = {
    'Content-Type': 'application/json',
    'X-Terminal-Source': 'admin-terminal',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        cache: 'no-store',
        ...options,
        headers,
      });

      if (response.status === 401 && !path.startsWith('/auth/admin/login')) {
        try {
          localStorage.removeItem('trusify_admin_token');
          const shared = localStorage.getItem('trusify_token');
          if (shared && decodeJwtPayload(shared)?.role === 'admin') {
            localStorage.removeItem('trusify_token');
          }
        } catch {
          // Ignore storage errors
        }
      }

      const contentType = response.headers.get('content-type') || '';
      const isProxyFailure =
        TRANSIENT_PROXY_STATUSES.has(response.status) &&
        !contentType.includes('application/json');

      if (attempt < maxAttempts && isProxyFailure) {
        await sleep(600);
        continue;
      }

      if (!contentType.includes('application/json')) {
        throw new Error(
          `Backend API returned non-JSON response for ${API_BASE_URL}${path}. Check that VITE_API_URL points to your Trusify backend /api URL.`
        );
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const err = new Error(data.message || `Request failed (${response.status})`);
        err.status = response.status;
        throw err;
      }

      return data;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && error?.name === 'TypeError') {
        await sleep(600);
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

export const loginAdminApi = (payload) =>
  apiRequest('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({ ...payload, portal: 'admin' }),
  });

export const bootstrapAdminSessionApi = () =>
  Promise.reject(new Error('Passwordless admin session is disabled.'));

export const verifyAdmin2FaApi = (payload) =>
  apiRequest('/auth/login/verify-2fa', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const fetchCurrentAdmin = () => apiRequest('/auth/me');

export const fetchAdminOverview = () => apiRequest('/admin/overview');

export const fetchAdminBuyersApi = () => apiRequest('/admin/buyers');

export const fetchAdminReturns = () => apiRequest('/admin/returns');

export const updateVendorStatusApi = (vendorId, payload) =>
  apiRequest(`/admin/vendors/${vendorId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const resolveAlertApi = (reviewId) =>
  apiRequest(`/admin/alerts/${reviewId}/resolve`, {
    method: 'PATCH',
  });

export const updateReturnStatusApi = (subOrderId, returnStatus) =>
  apiRequest(`/admin/returns/${subOrderId}`, {
    method: 'PATCH',
    body: JSON.stringify({ returnStatus }),
  });

export const fetchNotificationsApi = (params = '') => {
  const separator = params ? (params.startsWith('?') ? '&' : `?${params}&`) : '?';
  const query = params.startsWith('?')
    ? `${params}&role=admin`
    : `${separator}role=admin`;
  return apiRequest(`/notifications${query}`);
};

export const markNotificationReadApi = (id, isRead = true) =>
  apiRequest(`/notifications/${id}/read`, {
    method: 'PATCH',
    body: JSON.stringify({ isRead, role: 'admin' }),
  });

export const markAllNotificationsReadApi = () =>
  apiRequest('/notifications/read-all', {
    method: 'PATCH',
    body: JSON.stringify({ role: 'admin' }),
  });

export const deleteNotificationApi = (id) =>
  apiRequest(`/notifications/${id}?role=admin`, {
    method: 'DELETE',
  });

export const fetchPlatformSettingsApi = () => apiRequest('/admin/settings');

export const updatePlatformSettingsApi = (payload) =>
  apiRequest('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const fetchBrandConfigApi = () => apiRequest('/brand/config');

export const updateBrandConfigApi = (payload) =>
  apiRequest('/brand/config', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const fetchAdminThemeApi = () => apiRequest('/admin/theme');

export const updateAdminThemeApi = (payload) =>
  apiRequest('/admin/theme', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const resetAdminThemeApi = () =>
  apiRequest('/admin/theme/reset', {
    method: 'POST',
  });

export const updateAdminProfileApi = (payload) =>
  apiRequest('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const fetchSentimentAnalyticsApi = ({
  sellerId = '',
  star = null,
  filter = 'all',
  topic = '',
} = {}) => {
  const qs = new URLSearchParams();
  if (sellerId) qs.set('sellerId', sellerId);
  if (star) qs.set('star', String(star));
  if (filter) qs.set('filter', filter);
  if (topic) qs.set('topic', topic);
  const query = qs.toString();
  return apiRequest(`/sentiment/analytics${query ? `?${query}` : ''}`);
};

export const fetchVendorTerminalsApi = () => apiRequest('/admin/vendors/terminals');

export const fetchManagedVendorsApi = () => apiRequest('/admin/vendors/manage');

export const provisionVendorApi = (payload) =>
  apiRequest('/admin/vendors/provision', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateVendorCredentialsApi = (vendorId, payload) =>
  apiRequest(`/admin/vendors/${vendorId}/credentials`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const launchVendorTerminalApi = (vendorId, sellerOrigin) =>
  apiRequest(`/admin/vendors/${vendorId}/launch-terminal`, {
    method: 'POST',
    body: JSON.stringify(sellerOrigin ? { sellerOrigin } : {}),
  });

export const deleteVendorApi = (vendorId) =>
  apiRequest(`/admin/vendors/${vendorId}`, {
    method: 'DELETE',
  });

export const deleteBuyerApi = (buyerId) =>
  apiRequest(`/admin/buyers/${buyerId}`, {
    method: 'DELETE',
  });

export const deleteAdminProductApi = (productId) =>
  apiRequest(`/admin/products/${productId}`, {
    method: 'DELETE',
  });

export const deleteReviewApi = (reviewId) =>
  apiRequest(`/sentiment/reviews/${reviewId}`, {
    method: 'DELETE',
  });

export const deleteAdminOrderApi = (orderId) =>
  apiRequest(`/admin/orders/${orderId}`, {
    method: 'DELETE',
  });

export const clearAllNotificationsApi = () =>
  apiRequest('/notifications/clear-all?role=admin', {
    method: 'DELETE',
  });

export const wipeSeededDataApi = () =>
  apiRequest('/admin/database/wipe-seeded', {
    method: 'DELETE',
  });

export const wipeAllMarketplaceDataApi = () =>
  apiRequest('/admin/database/wipe-all', {
    method: 'DELETE',
  });

export const fetchVisitorInsightsApi = () => apiRequest('/admin/visitors/insights');

export const fetchTcsConfigApi = () => apiRequest('/tcs/config');

export const updateTcsConfigApi = (payload) =>
  apiRequest('/tcs/config', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const testTcsAuthApi = (payload) =>
  apiRequest('/tcs/test-auth', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });

export const fetchTcsCitiesApi = () => apiRequest('/tcs/cities');

export const trackTcsCnApi = (cn) => apiRequest(`/tcs/track/${encodeURIComponent(cn)}`);

export const reverseTcsPickupApi = (subOrderId, payload = {}) =>
  apiRequest(`/tcs/reverse/${subOrderId}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const cancelTcsShipmentApi = (subOrderId) =>
  apiRequest(`/tcs/cancel/${subOrderId}`, {
    method: 'POST',
  });

export { getAuthToken };
