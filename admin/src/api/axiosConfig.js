const PROD_BACKEND_API_URL = 'https://trusify-backend.vercel.app/api';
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

const buildHeaders = (customHeaders = {}) => {
  let token = '';
  try {
    token =
      localStorage.getItem('trusify_admin_token') ||
      localStorage.getItem('trusify_token') ||
      '';
  } catch {
    token = '';
  }

  return {
    'Content-Type': 'application/json',
    'X-Terminal-Source': 'admin-terminal',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };
};

const TRANSIENT_PROXY_STATUSES = new Set([500, 502, 504]);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(method, path, body, config = {}) {
  const maxAttempts = method.toUpperCase() === 'GET' ? 3 : 1;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        cache: 'no-store',
        headers: buildHeaders(config.headers),
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

      if (response.status === 401) {
        try {
          localStorage.removeItem('trusify_admin_token');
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

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.message || `Request failed (${response.status})`);
        error.response = { status: response.status, data };
        throw error;
      }

      return { data, status: response.status };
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

const axiosClient = {
  get: (path, config) => request('GET', path, undefined, config),
  post: (path, body, config) => request('POST', path, body, config),
  put: (path, body, config) => request('PUT', path, body, config),
  patch: (path, body, config) => request('PATCH', path, body, config),
  delete: (path, config) => request('DELETE', path, undefined, config),
};

export default axiosClient;
