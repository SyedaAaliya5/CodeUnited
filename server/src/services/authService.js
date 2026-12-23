import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'briefready_session';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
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
 */
export function signAccessToken({
  userId,
  role = 'user',
  tokenVersion = 0,
  rememberMe = false,
  jti = null,
}) {
  const tokenId = jti || crypto.randomUUID();
  const payload = {
    sub: userId,
    role,
    tv: tokenVersion,
    jti: tokenId,
    purpose: 'access',
  };

  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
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

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

export function extractBearerToken(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function extractRequestToken(req) {
  const bearer = extractBearerToken(req.headers.authorization);
  if (bearer) return bearer;
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  return typeof cookieToken === 'string' && cookieToken.trim() ? cookieToken.trim() : null;
}

export function setAuthCookie(res, token, { rememberMe = false } = {}) {
  const options = getBaseCookieOptions();
  options.maxAge = rememberMe
    ? parseDurationMs(env.jwt.rememberExpiresIn, THIRTY_DAYS_MS)
    : parseDurationMs(env.jwt.expiresIn, ONE_DAY_MS);
  res.cookie(AUTH_COOKIE_NAME, token, options);
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
}
