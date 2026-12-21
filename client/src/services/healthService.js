import { apiClient } from './api.js';

export async function fetchApiHealth() {
  const response = await apiClient.get('/health');
  return response.data;
}
