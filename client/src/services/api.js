import axios from 'axios';

// Dynamic URL: prioritize VITE_API_URL (stripped of trailing slash) in production, else local LAN / Vite proxy
const rawApiUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/+$/, '') : '';
const API_BASE_URL = rawApiUrl
  ? `${rawApiUrl}/api`
  : (window.location.hostname === 'localhost'
    ? '/api'
    : `http://${window.location.hostname}:5000/api`);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor to attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('beeline_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Interceptor to handle 401 unauth
api.interceptors.response.use(
  (response) => response,
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE_URL };
