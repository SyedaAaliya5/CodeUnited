import { ApiError } from '../utils/ApiError.js';
import { env } from './env.js';

const DEV_DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

const allowedOrigins = new Set(
  env.isProduction ? env.clientOrigins : [...env.clientOrigins, ...DEV_DEFAULT_ORIGINS]
);

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, server-to-server, health probes)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new ApiError(403, `Origin "${origin}" is not allowed by CORS policy.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
};
