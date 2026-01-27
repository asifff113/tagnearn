import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to get token from Zustand persisted storage
const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  try {
    const authStorage = localStorage.getItem('auth-storage');
    if (authStorage) {
      const parsed = JSON.parse(authStorage);
      return parsed?.state?.token || null;
    }
  } catch {
    return null;
  }
  return null;
};

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-storage');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  register: (data: { email: string; password: string; name: string; username: string; role: string }) =>
    api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
};

// Users
export const userApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.put('/users/profile', data),
  addSocialLink: (data: any) => api.post('/users/social-links', data),
  updateSocialLink: (id: string, data: any) => api.put(`/users/social-links/${id}`, data),
  deleteSocialLink: (id: string) => api.delete(`/users/social-links/${id}`),
  getByUsername: (username: string) => api.get(`/users/${username}`),
};

// Campaigns
export const campaignApi = {
  getAll: (params?: any) => api.get('/campaigns', { params }),
  getById: (id: string) => api.get(`/campaigns/${id}`),
  create: (data: any) => api.post('/campaigns', data),
  update: (id: string, data: any) => api.put(`/campaigns/${id}`, data),
  getMyCampaigns: () => api.get('/campaigns/business/my-campaigns'),
  getJoined: () => api.get('/campaigns/joined'),
};

// Posts
export const postApi = {
  submit: (data: any) => api.post('/posts', data),
  getMyPosts: (params?: any) => api.get('/posts/my-posts', { params }),
  getCampaignPosts: (campaignId: string, params?: any) =>
    api.get(`/posts/campaign/${campaignId}`, { params }),
  review: (id: string, data: any) => api.put(`/posts/${id}/review`, data),
};

// Earnings
export const earningApi = {
  getEarnings: (params?: any) => api.get('/earnings', { params }),
  withdraw: (data: any) => api.post('/earnings/withdraw', data),
  getWithdrawals: () => api.get('/earnings/withdrawals'),
};

// Business
export const businessApi = {
  createProfile: (data: any) => api.post('/business/profile', data),
  getProfile: () => api.get('/business/profile'),
  updateProfile: (data: any) => api.put('/business/profile', data),
  getStats: () => api.get('/business/stats'),
};

// Dashboard
export const dashboardApi = {
  getUserDashboard: () => api.get('/dashboard/user'),
  getBusinessDashboard: () => api.get('/dashboard/business'),
  getNotifications: () => api.get('/dashboard/notifications'),
  markNotificationRead: (id: string) => api.put(`/dashboard/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/dashboard/notifications/read-all'),
};

// AI Features
export const aiApi = {
  // Caption Generator
  generateCaption: (data: { campaignId: string; platform: string; tone?: string }) =>
    api.post('/ai/generate-caption', data),
  
  // Quick Caption (no campaign required)
  quickCaption: (data: { product: string; brand?: string; platform: string; tone?: string }) =>
    api.post('/ai/quick-caption', data),
  
  // Hashtag Suggester
  suggestHashtags: (data: { campaignId: string; platform: string }) =>
    api.post('/ai/suggest-hashtags', data),
  
  // Campaign Matcher
  matchCampaigns: () => api.get('/ai/match-campaigns'),
  
  // Content Analyzer
  analyzeContent: (postId: string) => api.post('/ai/analyze-content', { postId }),
  
  // Engagement Predictor
  predictEngagement: (data: { platform: string; caption: string; hashtags?: string[]; postType?: string; followerCount?: number }) =>
    api.post('/ai/predict-engagement', data),
  
  // Fraud Detector (Admin only)
  checkFraud: (userId: string) => api.post('/ai/check-fraud', { userId }),
  
  // AI Chat Assistant
  chat: (message: string) => api.post('/ai/chat', { message }),
};

export default api;
