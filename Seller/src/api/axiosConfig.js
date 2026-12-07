import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api';

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Terminal-Source': 'seller-terminal',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('trusify_seller_token') || localStorage.getItem('trusify_token');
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
      localStorage.removeItem('trusify_seller_token');
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
