import { isAllowedOrigin } from '../config/cors.js';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from '../services/authService.js';
import { ApiError } from '../utils/ApiError.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function hasUnsafeKey(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some(hasUnsafeKey);
  }
  for (const key of Object.keys(value)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      /\[\s*\$/.test(key) ||
      FORBIDDEN_KEYS.has(key)
    ) {
      return true;
    }
    if (hasUnsafeKey(value[key])) {
      return true;
    }
  }
  return false;
}

/**
 * Rejects request payloads containing MongoDB operator keys (`$gt`, `$ne`, `$where`, etc.),
 * dotted keys, or prototype-pollution keys across body, query, and route params.
 */
export function preventNoSqlInjection(req, _res, next) {
  if (hasUnsafeKey(req.body) || hasUnsafeKey(req.query) || hasUnsafeKey(req.params)) {
    return next(
      new ApiError(
        400,
        'Request contains disallowed characters or query operators.',
        null,
        'INVALID_REQUEST_INPUT'
      )
    );
  }
  return next();
}

/**
 * Redirects or rejects plain HTTP requests in production deployments behind a TLS proxy.
 */
export function enforceHttpsInProduction(req, res, next) {
  if (!env.isProduction) return next();
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (req.secure || proto === 'https') {
    return next();
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  return next(
    new ApiError(403, 'HTTPS is required for this endpoint in production.', null, 'HTTPS_REQUIRED')
  );
}

/**
 * Defense-in-depth CSRF check for cookie-authenticated state-changing requests.
 * Verifies the Origin (or Referer origin) header against trusted frontend origins.
 * Non-browser requests without cookies/Origin (or Bearer-header API calls) are unaffected.
 */
export function csrfOriginGuard(req, _res, next) {
  if (!MUTATING_METHODS.has(req.method)) return next();

  const hasAuthCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (!hasAuthCookie || hasBearer) return next();

  const originHeader = req.headers.origin;
  if (originHeader) {
    if (isAllowedOrigin(originHeader)) return next();
    return next(
      new ApiError(
        403,
        'Cross-site request blocked by origin verification.',
        null,
        'CSRF_ORIGIN_BLOCKED'
      )
    );
  }

  const referer = req.headers.referer;
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (isAllowedOrigin(refererOrigin)) return next();
      return next(
        new ApiError(
          403,
          'Cross-site request blocked by referer verification.',
          null,
          'CSRF_ORIGIN_BLOCKED'
        )
      );
    } catch {
      return next(
        new ApiError(403, 'Invalid request referer header.', null, 'CSRF_ORIGIN_BLOCKED')
      );
    }
  }

  return next();
}

/**
 * Redacts sensitive query parameters (`token`, `otp`, `password`, `code`, `secret`)
 * before logging URLs.
 */
export function redactUrlForLogs(url = '') {
  return String(url).replace(
    /([?&](?:token|otp|password|code|secret|api_?key|email)=)[^&#\s]+/gi,
    '$1[REDACTED]'
  );
}
