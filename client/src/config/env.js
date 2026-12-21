/**
 * Centralized access to public Vite environment variables.
 * Never store secrets or credentials in client environment variables.
 */
export const clientEnv = Object.freeze({
  appName: import.meta.env.VITE_APP_NAME || 'BriefReady AI',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, ''),
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
});
