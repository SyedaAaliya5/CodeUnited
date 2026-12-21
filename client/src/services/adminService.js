import { apiClient } from './api.js';

export const adminService = {
  getOverview() {
    return apiClient.get('/admin/overview');
  },
  getBusinessAnalytics() {
    return apiClient.get('/admin/business-analytics');
  },
  listUsers(params = {}) {
    return apiClient.get('/admin/users', { params });
  },
  getUserDetails(id) {
    return apiClient.get(`/admin/users/${id}`);
  },
  updateUserStatus(id, payload) {
    return apiClient.patch(`/admin/users/${id}/status`, payload);
  },
  updateUserRole(id, payload) {
    return apiClient.patch(`/admin/users/${id}/role`, payload);
  },
  updateUserPlan(id, payload) {
    return apiClient.patch(`/admin/users/${id}/plan`, payload);
  },
  resetUserTwoFactor(id) {
    return apiClient.post(`/admin/users/${id}/reset-2fa`);
  },
  listAuditLogs(params = {}) {
    return apiClient.get('/admin/audit-logs', { params });
  },
  getSettings() {
    return apiClient.get('/admin/settings');
  },
  updateSettings(payload) {
    return apiClient.patch('/admin/settings', payload);
  },
};
