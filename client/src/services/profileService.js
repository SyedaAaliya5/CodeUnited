import { apiClient } from './api.js';

export const profileService = {
  getMyProfile() {
    return apiClient.get('/profile/me');
  },
  saveMyProfile(payload) {
    return apiClient.put('/profile/me', payload);
  },
};
