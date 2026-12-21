import axios from 'axios';
import { clientEnv } from '../config/env.js';

const TOKEN_STORAGE_KEY = 'briefready_auth_token';

function safeStorage(type) {
  try {
    return type === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export const tokenStorage = {
  get() {
    const sessionToken = safeStorage('session')?.getItem(TOKEN_STORAGE_KEY);
    if (sessionToken) return sessionToken;
    return safeStorage('local')?.getItem(TOKEN_STORAGE_KEY) || null;
  },
  set(token, { rememberMe = false } = {}) {
    const local = safeStorage('local');
    const session = safeStorage('session');

    if (!token) {
      local?.removeItem(TOKEN_STORAGE_KEY);
      session?.removeItem(TOKEN_STORAGE_KEY);
      return;
    }

    if (rememberMe) {
      session?.removeItem(TOKEN_STORAGE_KEY);
      local?.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      local?.removeItem(TOKEN_STORAGE_KEY);
      session?.setItem(TOKEN_STORAGE_KEY, token);
    }
  },
  clear() {
    this.set(null);
  },
};

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const apiClient = axios.create({
  baseURL: clientEnv.apiBaseUrl,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.get();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const code = data?.error?.code || (status === 503 ? 'SERVICE_UNAVAILABLE' : 'API_ERROR');
      const details = data?.error?.details || null;
      const fallbackMessage =
        status >= 500
          ? 'The server is temporarily unavailable. Please ensure the backend API is running and try again.'
          : `Request failed with status ${status}.`;
      const message = data?.error?.message || data?.message || fallbackMessage;
      return Promise.reject(new ApiClientError(message, { status, code, details }));
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiClientError('Request timed out. Please try again.', {
          status: 0,
          code: 'TIMEOUT',
        })
      );
    }

    return Promise.reject(
      new ApiClientError('Unable to reach the BriefReady AI API server.', {
        status: 0,
        code: 'NETWORK_ERROR',
      })
    );
  }
);
