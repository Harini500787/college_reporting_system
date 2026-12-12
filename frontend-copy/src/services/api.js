import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'onespace_token';
export const USER_STORAGE_KEY = 'onespace_user';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthRequest =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event('onespace:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  const data = error.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.error) return data.error;
  if (data?.message) return data.message;
  if (error.message === 'Network Error') {
    return 'Unable to connect to the OneSpace server. Ensure the backend is running on port 8081.';
  }
  return error.message || fallback;
};

export default API;
