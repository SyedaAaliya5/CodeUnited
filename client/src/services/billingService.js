import { apiClient } from './api.js';

export const billingService = {
  getPlans() {
    return apiClient.get('/billing/plans');
  },
  getMyBilling() {
    return apiClient.get('/billing/me');
  },
  createOrder(payload) {
    return apiClient.post('/billing/orders', payload);
  },
  verifyPayment(payload) {
    return apiClient.post('/billing/verify', payload);
  },
  reportFailure(payload) {
    return apiClient.post('/billing/failure', payload);
  },
  cancelSubscription() {
    return apiClient.post('/billing/cancel');
  },
  downgradeToFree() {
    return apiClient.post('/billing/downgrade');
  },
  getReceipt(transactionId) {
    return apiClient.get(`/billing/transactions/${transactionId}/receipt`);
  },
  submitEnterpriseInquiry(payload) {
    return apiClient.post('/billing/enterprise-inquiry', payload);
  },
};
