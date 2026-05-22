import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cyberfa_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (username, email, password) => api.post('/auth/register', { username, email, password });
export const getProfile = () => api.get('/auth/me');

// Dashboard
export const getStats = () => api.get('/dashboard/stats');
export const getTraffic = (period = '1h', limit = 100) => api.get(`/dashboard/traffic?period=${period}&limit=${limit}`);
export const getTrafficChart = (period = '1h') => api.get(`/dashboard/traffic-chart?period=${period}`);
export const getBlockedIPs = (page = 1, limit = 50) => api.get(`/dashboard/blocked-ips?page=${page}&limit=${limit}&active=true`);
export const getAnomalies = (page = 1, limit = 50) => api.get(`/dashboard/anomalies?page=${page}&limit=${limit}`);
export const getHeatmap = () => api.get('/dashboard/heatmap');
export const getTopIPs = () => api.get('/dashboard/top-ips');
export const blockIP = (ip, reason, threatLevel, duration) => api.post('/dashboard/block-ip', { ip, reason, threatLevel, duration });
export const unblockIP = (ip) => api.delete(`/dashboard/unblock-ip/${ip}`);

// Simulate
export const simulateNormal = (count = 50) => api.post('/simulate/normal-traffic', { count });
export const simulateBruteForce = (ip, count) => api.post('/simulate/brute-force', { ip, count });
export const simulateScraping = (ip, count) => api.post('/simulate/scraping', { ip, count });
export const simulateDDoS = () => api.post('/simulate/ddos');
export const resetSimulation = () => api.delete('/simulate/reset');

export default api;
