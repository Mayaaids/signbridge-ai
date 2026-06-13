import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sb_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const historyService = {
  get: () => api.get('/history').then(r => r.data),
  create: (entry) => api.post('/history', entry).then(r => r.data),
  delete: (id) => api.delete(`/history/${id}`).then(r => r.data),
};

export const analyticsService = {
  get: () => api.get('/analytics').then(r => r.data),
  deleteGesture: (id) => api.delete(`/analytics/custom-gestures/${id}`).then(r => r.data),
};

export default api;
