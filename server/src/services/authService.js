import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'briefready_session';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function parseDurationMs(value, fallbackMs) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }
  if (typeof value !== 'string') return fallbackMs;
  const match = value.trim().match(/^(\d+)\s*([smhd])$/i);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: ONE_DAY_MS };
  return amount * (multipliers[unit] || ONE_DAY_MS);
}

function getBaseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    path: '/',
  };
}

/**
 * Signs a JWT containing minimal identity claims plus `jti` and `tokenVersion`
 * so logout and password resets immediately revoke previously issued tokens.
 *
 * @param {{ userId: string, role?: string, tokenVersion?: number, rememberMe?: boolean, isDemo?: boolean, demoSessionId?: string | null }} payload
 */
export function signAccessToken({
  userId,
  role = 'user',
  tokenVersion = 0,
  rememberMe = false,
  isDemo = false,
  demoSessionId = null,
  jti = null,
}) {
  const tokenId = jti || crypto.randomUUID();
  const payload = {
    sub: userId,
    role: isDemo ? 'user' : role,
    tv: tokenVersion,
    jti: tokenId,
    purpose: 'access',
  };
  if (isDemo && demoSessionId) {
    payload.isDemo = true;
    payload.dsid = demoSessionId;
  }

  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: isDemo ? '2h' : rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
  });
}

/**
 * Signs a short-lived (5 min) scoped JWT solely for completing a 2FA login challenge.
 * `requireAuth` rejects any token whose `purpose !== 'access'`.
 */
export function signTwoFactorChallengeToken({ userId, rememberMe = false }) {
  return jwt.sign(
    {
      sub: userId,
      purpose: '2fa_challenge',
      rememberMe: Boolean(rememberMe),
      jti: crypto.randomUUID(),
    },
    env.jwt.secret,
    { expiresIn: '5m' }
  );
}

export function verifyTwoFactorChallengeToken(token) {
  const decoded = jwt.verify(token, env.jwt.secret);
  if (decoded?.purpose !== '2fa_challenge' || !decoded?.sub) {
    const err = new Error('Invalid 2FA challenge token.');
    err.name = 'JsonWebTokenError';
    throw err;
  }
  return decoded;
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 * @param {string} token
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

/**
 * Extracts a Bearer token from an Authorization header, if present.
 * @param {string | undefined} authHeader
 */
export function extractBearerToken(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  return token || null;
}

/**
 * Extracts an authentication token from either the Authorization Bearer header
 * or the HttpOnly session cookie.
 * @param {import('express').Request} req
 */
export function extractRequestToken(req) {
  const bearer = extractBearerToken(req.headers.authorization);
  if (bearer) return bearer;
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  return typeof cookieToken === 'string' && cookieToken.trim() ? cookieToken.trim() : null;
}

/**
 * Sets a hardened HttpOnly session cookie using environment-aware
 * Secure and SameSite policies.
 */
export function setAuthCookie(res, token, { rememberMe = false, isDemo = false } = {}) {
  const options = getBaseCookieOptions();

  if (isDemo) {
    options.maxAge = TWO_HOURS_MS;
  } else if (rememberMe) {
    options.maxAge = parseDurationMs(env.jwt.rememberExpiresIn, THIRTY_DAYS_MS);
  } else {
    options.maxAge = parseDurationMs(env.jwt.expiresIn, ONE_DAY_MS);
  }

  res.cookie(AUTH_COOKIE_NAME, token, options);
}

/**
 * Clears the HttpOnly session cookie with matching attributes.
 */
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
}
