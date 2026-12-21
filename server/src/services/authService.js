import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'briefready_session';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Signs a JWT containing minimal identity claims plus `tokenVersion`
 * so password resets immediately revoke previously issued tokens.
 *
 * @param {{ userId: string, role?: string, tokenVersion?: number, rememberMe?: boolean }} payload
 */
export function signAccessToken({
  userId,
  role = 'user',
  tokenVersion = 0,
  rememberMe = false,
  isDemo = false,
  demoSessionId = null,
}) {
  const payload = { sub: userId, role, tv: tokenVersion };
  if (isDemo && demoSessionId) {
    payload.isDemo = true;
    payload.dsid = demoSessionId;
  }

  return jwt.sign(payload, env.jwt.secret, {
    expiresIn: isDemo ? '2h' : rememberMe ? env.jwt.rememberExpiresIn : env.jwt.expiresIn,
  });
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
 * Extracts an authentication token from either the HttpOnly session cookie
 * or the Authorization Bearer header.
 * @param {import('express').Request} req
 */
export function extractRequestToken(req) {
  const bearer = extractBearerToken(req.headers.authorization);
  if (bearer) return bearer;
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  return typeof cookieToken === 'string' && cookieToken.trim() ? cookieToken.trim() : null;
}

/**
 * Sets a secure HttpOnly session cookie.
 */
export function setAuthCookie(res, token, { rememberMe = false } = {}) {
  const options = {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'strict' : 'lax',
    path: '/',
  };

  if (rememberMe) {
    options.maxAge = THIRTY_DAYS_MS;
  }

  res.cookie(AUTH_COOKIE_NAME, token, options);
}

/**
 * Clears the HttpOnly session cookie.
 */
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'strict' : 'lax',
    path: '/',
  });
}
