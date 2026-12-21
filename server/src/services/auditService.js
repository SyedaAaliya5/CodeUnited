import { getDatabaseStatus } from '../config/db.js';
import { AuditLog } from '../models/AuditLog.js';

const REDACTED_KEYS = /password|secret|token|otp|code|hash|authorization|cookie/i;

function sanitizeMetadata(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const clean = {};
  for (const [k, v] of Object.entries(input)) {
    if (REDACTED_KEYS.test(k)) {
      clean[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      clean[k] = v.slice(0, 160);
    } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
      clean[k] = v;
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

/**
 * Safely records an authentication or administrative event to MongoDB.
 * Never throws or blocks user flows, and strips sensitive fields automatically.
 */
export async function recordAuditEvent({
  eventType,
  actor = null,
  actorEmail = null,
  actorRole = 'anonymous',
  targetUser = null,
  req = null,
  status = 'success',
  suspicious = false,
  summary,
  metadata = null,
}) {
  if (!getDatabaseStatus().isConnected) {
    return null;
  }

  try {
    const ip = req?.ip ? String(req.ip).slice(0, 64) : null;
    const userAgent =
      typeof req?.headers?.['user-agent'] === 'string'
        ? req.headers['user-agent'].slice(0, 256)
        : null;

    return await AuditLog.create({
      eventType: String(eventType || 'event').slice(0, 80),
      actor: actor || null,
      actorEmail: actorEmail ? String(actorEmail).toLowerCase().slice(0, 254) : null,
      actorRole,
      targetUser: targetUser || null,
      ip,
      userAgent,
      status,
      suspicious: Boolean(suspicious),
      summary: String(summary || eventType || 'Security event').slice(0, 300),
      metadata: sanitizeMetadata(metadata),
    });
  } catch (err) {
    console.warn('[audit] Failed to write audit log:', err?.message);
    return null;
  }
}
