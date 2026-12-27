import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'https://customer-support-chatbot-portal.onrender.com';

const api = axios.create({
  baseURL: API_URL,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (email, password) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);
    return api.post('/api/auth/login', formData);
  },
  register: (userData) => api.post('/api/auth/register', userData),
  resetPassword: (email, newPassword) => api.post('/api/auth/reset-password', { email, new_password: newPassword }),
  getCurrentUser: () => api.get('/api/auth/me'),
};

// Chat API
export const chatAPI = {
  sendMessage: (message) => api.post('/api/chat/message', { message }),
  getHistory: () => api.get('/api/chat/history'),
};

// Tickets API
export const ticketsAPI = {
  getTickets: () => api.get('/api/tickets/'),
  getTicket: (id) => api.get(`/api/tickets/${id}`),
  createTicket: (ticket) => api.post('/api/tickets/', ticket),
  addMessage: (ticketId, message) => api.post(`/api/tickets/${ticketId}/messages`, { message }),
  updateStatus: (ticketId, status) => api.patch(`/api/tickets/${ticketId}/status`, { status }),
  suggestReply: (ticketId) => api.post(`/api/tickets/${ticketId}/suggest-reply`),
};

export default api;