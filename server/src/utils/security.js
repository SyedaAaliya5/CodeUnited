import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Removes control characters and angle brackets from plain-text user fields
 * to reduce stored XSS risk before persisting to MongoDB.
 */
export function sanitizePlainText(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Escapes HTML special characters for safe interpolation inside email templates.
 */
export function escapeHtml(input) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a cryptographically secure 6-digit numeric OTP string.
 */
export function generateSecureOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Creates a keyed HMAC-SHA256 hex digest for short-lived secrets such as OTPs.
 */
export function hashOtp(otp) {
  return crypto.createHmac('sha256', env.jwt.secret).update(String(otp)).digest('hex');
}

/**
 * Generates a cryptographically secure password-reset token and its SHA-256 hash.
 */
export function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Hashes a raw password-reset token using SHA-256 for storage/lookup.
 */
export function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

/**
 * Constant-time comparison between two hex digest strings.
 */
export function safeCompareHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
