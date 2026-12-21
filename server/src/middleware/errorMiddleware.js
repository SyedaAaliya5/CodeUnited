import { sanitizeMongoErrorMessage } from '../config/db.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, null, 'NOT_FOUND'));
}

function normalizeError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    return new ApiError(400, `Invalid identifier for "${err.path}".`, null, 'INVALID_ID');
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors ?? {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(400, 'Database validation failed.', details, 'DB_VALIDATION_ERROR');
  }

  // MongoDB / Mongoose connectivity & network failures (never leak credentials)
  if (
    err.name === 'MongooseServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoNetworkTimeoutError' ||
    err.name === 'MongoNotConnectedError' ||
    err.name === 'MongoServerSelectionError'
  ) {
    return new ApiError(
      503,
      'Database service is temporarily unavailable. Please try again in a moment.',
      null,
      'DB_UNAVAILABLE'
    );
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern ?? {});
    return new ApiError(
      409,
      `A record with that ${fields.join(', ') || 'value'} already exists.`,
      null,
      'DUPLICATE_KEY'
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return new ApiError(401, 'Invalid authentication token.', null, 'AUTH_INVALID_TOKEN');
  }
  if (err.name === 'TokenExpiredError') {
    return new ApiError(401, 'Authentication token has expired.', null, 'AUTH_TOKEN_EXPIRED');
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return new ApiError(400, 'Malformed JSON payload.', null, 'INVALID_JSON');
  }

  return new ApiError(
    err.statusCode ?? 500,
    env.isProduction
      ? 'An unexpected server error occurred.'
      : sanitizeMongoErrorMessage(err.message || 'Internal server error.'),
    null,
    'INTERNAL_ERROR'
  );
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    if (normalized.isOperational) {
      console.warn(`[warn] ${req.method} ${req.originalUrl}: ${normalized.code} — ${normalized.message}`);
    } else {
      console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
    }
  }

  const response = {
    success: false,
    error: {
      code: normalized.code,
      message: normalized.message,
      ...(normalized.details ? { details: normalized.details } : {}),
    },
  };

  if (!env.isProduction && !normalized.isOperational && err.stack && normalized.statusCode >= 500) {
    response.error.stack = err.stack;
  }

  return res.status(normalized.statusCode).json(response);
}
