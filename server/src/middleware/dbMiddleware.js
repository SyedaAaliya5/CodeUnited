import { getDatabaseStatus } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Ensures MongoDB is connected before handling real-account requests.
 * Returns a safe 503 response without exposing credentials or internal details.
 */
export function requireDatabase(_req, _res, next) {
  const status = getDatabaseStatus();
  if (!status.isConnected) {
    const message = status.configured
      ? 'Database service is temporarily unavailable. Please try again in a moment.'
      : 'Database connection is not configured yet. Please set MONGODB_URI in server/.env.';
    return next(new ApiError(503, message, null, 'DB_UNAVAILABLE'));
  }
  return next();
}
