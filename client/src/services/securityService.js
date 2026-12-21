import { apiClient } from './api.js';

export const securityService = {
  getTwoFactorStatus() {
    return apiClient.get('/auth/2fa/status');
  },
  setupTwoFactor(currentPassword) {
    return apiClient.post('/auth/2fa/setup', { currentPassword });
  },
  verifyTwoFactorSetup(code) {
    return apiClient.post('/auth/2fa/verify-setup', { code });
  },
  disableTwoFactor(payload) {
    return apiClient.post('/auth/2fa/disable', payload);
  },
  regenerateRecoveryCodes(currentPassword) {
    return apiClient.post('/auth/2fa/recovery-codes/regenerate', { currentPassword });
  },
  listSessions() {
    return apiClient.get('/auth/sessions');
  },
  revokeAllSessions() {
    return apiClient.post('/auth/sessions/revoke-all');
  },
  changePassword(payload) {
    return apiClient.post('/auth/change-password', payload);
  },
};
