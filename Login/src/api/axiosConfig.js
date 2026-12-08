import axios from 'axios';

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
  effectiveEnvApiUrl ||
  (isLocalhostHost ? 'http://localhost:5000/api' : PROD_BACKEND_API_URL)
)
  .trim()
  .replace(/\/+$/, '');
const API_BASE_URL = rawApiBase.endsWith('/api')
  ? rawApiBase
  : `${rawApiBase}/api`;

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Terminal-Source': 'login-portal',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('trusify_token') ||
      localStorage.getItem('trusify_customer_token') ||
      localStorage.getItem('trusify_seller_token') ||
      localStorage.getItem('trusify_admin_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('trusify_token');
      localStorage.removeItem('trusify_customer_token');
      localStorage.removeItem('trusify_seller_token');
      localStorage.removeItem('trusify_admin_token');
    }
    return Promise.reject(error);
  }
);

export const loginUser = async (credentials) => {
  const { data } = await axiosClient.post('/auth/login', credentials);
  return data;
};

export const registerUser = async (payload) => {
  const { data } = await axiosClient.post('/auth/register', payload);
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await axiosClient.get('/auth/me');
  return data;
};

export const fetchBackendHealth = async () => {
  const { data } = await axiosClient.get('/health', { timeout: 4500 });
  return data;
};

export const fetchBrandConfig = async () => {
  const { data } = await axiosClient.get('/brand/config');
  return data;
};

export default axiosClient;
