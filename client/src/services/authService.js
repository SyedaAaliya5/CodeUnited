import { apiClient } from './api.js';

export const authService = {
  register(payload) {
    return apiClient.post('/auth/register', payload);
  },
  verifyEmail(payload) {
    return apiClient.post('/auth/verify-email', payload);
  },
  getOtpChannels() {
    return apiClient.get('/auth/otp/channels');
  },
  sendOtp(payload) {
    return apiClient.post('/auth/send-otp', payload);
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
