import { apiClient } from './api.js';

export const dashboardService = {
  getSummary(searchQuery = '') {
    const params = searchQuery ? { q: searchQuery } : undefined;
    return apiClient.get('/dashboard/summary', { params });
  },
  getProjects({ q = '', briefOnly = false, status = '' } = {}) {
    const params = {};
    if (q) params.q = q;
    if (briefOnly) params.briefOnly = 'true';
    if (status) params.status = status;
    return apiClient.get('/projects', { params });
  },
  getProjectById(id) {
    return apiClient.get(`/projects/${id}`);
  },
  createProject(payload) {
    return apiClient.post('/projects', payload);
  },
  updateProject(id, payload) {
    return apiClient.put(`/projects/${id}`, payload);
  },
  runDemoAnalysis(id) {
    return apiClient.post(`/projects/${id}/demo-analysis`);
  },
  classifyRequirements(id) {
    return apiClient.post(`/projects/${id}/requirements/classify`);
  },
  addRequirement(id, payload) {
    return apiClient.post(`/projects/${id}/requirements`, payload);
  },
  updateRequirement(id, reqId, payload) {
    return apiClient.patch(`/projects/${id}/requirements/${reqId}`, payload);
  },
  toggleResolveRequirement(id, reqId, payload) {
    return apiClient.patch(`/projects/${id}/requirements/${reqId}/resolve`, payload);
  },
  simulateAssumptions(id) {
    return apiClient.post(`/projects/${id}/assumptions/simulate`);
  },
  addAssumption(id, payload) {
    return apiClient.post(`/projects/${id}/assumptions`, payload);
  },
  updateAssumption(id, assumptionId, payload) {
    return apiClient.patch(`/projects/${id}/assumptions/${assumptionId}`, payload);
  },
};
