import { ApiError } from '../utils/ApiError.js';
import { env } from './env.js';

const DEV_DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

export const allowedOrigins = new Set(
  (env.isProduction ? env.clientOrigins : [...env.clientOrigins, ...DEV_DEFAULT_ORIGINS])
    .filter((o) => o && o !== '*')
    .map((o) => o.replace(/\/+$/, ''))
);

export function isAllowedOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  return allowedOrigins.has(origin.replace(/\/+$/, ''));
}

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, server-to-server, health probes)
    if (!origin) {
      return callback(null, true);
    }

    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    return callback(
      new ApiError(403, `Origin "${origin}" is not allowed by CORS policy.`, null, 'CORS_BLOCKED')
    );
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
  optionsSuccessStatus: 204,
};
