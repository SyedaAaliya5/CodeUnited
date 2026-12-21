import { apiClient } from './api.js';

export const authService = {
  register(payload) {
    return apiClient.post('/auth/register', payload);
  },
  verifyEmail(payload) {
    return apiClient.post('/auth/verify-email', payload);
  },
  resendOtp(payload) {
    return apiClient.post('/auth/resend-otp', payload);
  },
  login(payload) {
    return apiClient.post('/auth/login', payload);
  },
  verifyTwoFactorLogin(payload) {
    return apiClient.post('/auth/login/2fa', payload);
  },
  demoLogin() {
    return apiClient.post('/auth/demo');
  },
  logout() {
    return apiClient.post('/auth/logout');
  },
  me() {
    return apiClient.get('/auth/me');
  },
  forgotPassword(payload) {
    return apiClient.post('/auth/forgot-password', payload);
  },
  resetPassword(payload) {
    return apiClient.post('/auth/reset-password', payload);
  },
};
