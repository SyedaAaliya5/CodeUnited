import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { env } from '../config/env.js';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const RECOVERY_CODE_COUNT = 8;

function getEncryptionKey() {
  const source = process.env.TOTP_ENCRYPTION_KEY?.trim() || `${env.jwt.secret}:briefready-totp-v1`;
  return crypto.createHash('sha256').update(source).digest();
}

export function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(str) {
  const cleaned = String(str || '')
    .toUpperCase()
    .replace(/=+$/, '')
    .replace(/[^A-Z2-7]/g, '');

  let bits = 0;
  let value = 0;
  const bytes = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Generates a cryptographically strong Base32 TOTP secret (160-bit entropy).
 */
export function generateTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

/**
 * Computes the RFC 6238 / HOTP 6-digit code for a given Base32 secret & Unix timestamp.
 */
export function generateTotpCode(secretBase32, timestampMs = Date.now(), offsetSteps = 0) {
  const counter = Math.floor(timestampMs / 1000 / TOTP_STEP_SECONDS) + offsetSteps;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const key = base32Decode(secretBase32);
  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

/**
 * Constant-time TOTP verification across a ±1 step (30s) clock-skew window.
 */
export function verifyTotpCode(secretBase32, submittedCode, timestampMs = Date.now()) {
  const normalized = String(submittedCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized) || !secretBase32) return false;

  const submittedBuf = Buffer.from(normalized, 'utf8');
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotpCode(secretBase32, timestampMs, offset);
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (crypto.timingSafeEqual(submittedBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}

/**
 * Encrypts a TOTP secret using AES-256-GCM before storing at rest in MongoDB.
 */
export function encryptSecret(plainSecret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainSecret), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts a stored AES-256-GCM encrypted TOTP secret.
 */
export function decryptSecret(payload) {
  if (!payload || typeof payload !== 'string') return null;
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function buildOtpAuthUri({ secret, email, issuer = 'BriefReady AI' }) {
  const label = `${issuer}:${email}`;
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_STEP_SECONDS),
  });
  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
}

export async function generateQrCodeDataUrl(otpAuthUri) {
  return QRCode.toDataURL(otpAuthUri, {
    width: 220,
    margin: 2,
    color: { dark: '#0b2e22', light: '#ffffff' },
  });
}

export function hashRecoveryCode(code) {
  const normalized = String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return crypto
    .createHmac('sha256', getEncryptionKey())
    .update(normalized)
    .digest('hex');
}

export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT) {
  const plainCodes = [];
  const hashedEntries = [];

  for (let i = 0; i < count; i += 1) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedEntries.push({
      codeHash: hashRecoveryCode(formatted),
      usedAt: null,
    });
  }

  return { plainCodes, hashedEntries };
}

export function findMatchingRecoveryCodeIndex(hashedEntries = [], submittedCode) {
  const candidateHash = Buffer.from(hashRecoveryCode(submittedCode), 'hex');
  for (let i = 0; i < hashedEntries.length; i += 1) {
    const entry = hashedEntries[i];
    if (!entry || entry.usedAt || !entry.codeHash) continue;
    const storedBuf = Buffer.from(entry.codeHash, 'hex');
    if (storedBuf.length === candidateHash.length && crypto.timingSafeEqual(candidateHash, storedBuf)) {
      return i;
    }
  }
  return -1;
}
