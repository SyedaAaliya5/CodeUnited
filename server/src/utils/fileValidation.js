import crypto from 'node:crypto';
import path from 'node:path';

const ALLOWED_IMAGE_MIMES = new Map([
  ['image/png', { ext: 'png', check: (buf) => buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a }],
  ['image/jpeg', { ext: 'jpg', check: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff }],
  ['image/jpg', { ext: 'jpg', check: (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff }],
  ['image/gif', { ext: 'gif', check: (buf) => buf.length >= 6 && buf.subarray(0, 6).toString('ascii').match(/^GIF8[79]a$/) !== null }],
  ['image/webp', { ext: 'webp', check: (buf) => buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP' }],
]);

export const MAX_LOGO_BYTES = 800 * 1024; // 800 KB decoded binary cap

/**
 * Generates a collision-resistant server-side filename without user-controlled path segments.
 */
export function generateSafeFilename(extension = 'bin') {
  const cleanExt = String(extension).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  return `${crypto.randomUUID()}.${cleanExt}`;
}

/**
 * Resolves a filename safely inside `baseDir`, blocking path traversal (`..`, null bytes, absolute paths).
 */
export function resolveSafeStoragePath(baseDir, filename) {
  if (typeof filename !== 'string' || !filename || filename.includes('\0')) {
    return null;
  }
  const baseName = path.basename(filename);
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, baseName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

/**
 * Validates an uploaded image data URL (MIME type, base64 structure, decoded size,
 * and actual magic-byte signature) or an HTTPS image URL. Rejects SVGs, HTML,
 * executables, and spoofed extensions.
 */
export function validateSafeLogoValue(value) {
  if (value === undefined || value === '') {
    return { valid: true };
  }
  if (typeof value !== 'string') {
    return { valid: false, message: 'Logo must be a valid image data URL or HTTPS URL.' };
  }

  // Allow HTTPS image URLs only (reject http://, javascript:, data:text/html, data:image/svg+xml)
  if (/^https:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        return { valid: false, message: 'Logo URL must be a valid HTTPS URL without credentials.' };
      }
      if (value.length > 2048) {
        return { valid: false, message: 'Logo URL is too long.' };
      }
      return { valid: true, kind: 'https-url' };
    } catch {
      return { valid: false, message: 'Logo URL is malformed.' };
    }
  }

  const dataUrlMatch = value.match(/^data:(image\/[a-z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/i);
  if (!dataUrlMatch) {
    return {
      valid: false,
      message: 'Logo must be a base64 PNG, JPEG, GIF, or WebP image (SVGs and executables are rejected).',
    };
  }

  const mime = dataUrlMatch[1].toLowerCase();
  const spec = ALLOWED_IMAGE_MIMES.get(mime);
  if (!spec) {
    return {
      valid: false,
      message: `Unsupported image type "${mime}". Allowed types: PNG, JPEG, GIF, WebP.`,
    };
  }

  let buffer;
  try {
    buffer = Buffer.from(dataUrlMatch[2], 'base64');
  } catch {
    return { valid: false, message: 'Logo image content could not be decoded.' };
  }

  if (buffer.length === 0 || buffer.length > MAX_LOGO_BYTES) {
    return {
      valid: false,
      message: `Logo image must be between 1 byte and ${Math.round(MAX_LOGO_BYTES / 1024)} KB.`,
    };
  }

  if (!spec.check(buffer)) {
    return {
      valid: false,
      message: 'Uploaded file content does not match the declared image format.',
    };
  }

  return { valid: true, kind: 'data-url', mime, ext: spec.ext, byteLength: buffer.length };
}
