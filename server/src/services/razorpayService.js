import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export function getRazorpayPublicStatus() {
  return {
    provider: 'razorpay',
    mode: env.razorpay.mode,
    configured: env.razorpay.isConfigured,
    webhookConfigured: env.razorpay.webhookConfigured,
    // Publishable key ID is safe for Razorpay Checkout ONLY (secret is NEVER returned)
    ...(env.razorpay.isConfigured ? { keyId: env.razorpay.keyId } : {}),
  };
}

/**
 * Creates an official Razorpay order via REST API using Basic Auth.
 * Secret credentials stay exclusively on the backend.
 */
export async function createRazorpayOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  if (!env.razorpay.isConfigured) {
    throw new ApiError(
      503,
      'Razorpay payment gateway is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (test mode) in server/.env to enable online payments.',
      null,
      'PAYMENT_NOT_CONFIGURED'
    );
  }

  const authHeader = Buffer.from(
    `${env.razorpay.keyId}:${env.razorpay.keySecret}`
  ).toString('base64');

  const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountPaise),
      currency,
      receipt: String(receipt).slice(0, 40),
      notes,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.id) {
    throw new ApiError(
      502,
      payload?.error?.description || 'Unable to create Razorpay payment order.',
      null,
      'RAZORPAY_ORDER_FAILED'
    );
  }

  return payload;
}

/**
 * Verifies Razorpay Checkout payment signature using HMAC-SHA256 & timingSafeEqual.
 */
export function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
  keySecret = env.razorpay.keySecret,
}) {
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expectedHex = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const submittedBuf = Buffer.from(String(signature).trim(), 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== submittedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, submittedBuf);
}

/**
 * Verifies Razorpay webhook signature against the raw request body.
 */
export function verifyWebhookSignature(
  rawBody,
  signature,
  webhookSecret = env.razorpay.webhookSecret
) {
  if (!webhookSecret || !rawBody || !signature) return false;
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const submittedBuf = Buffer.from(String(signature).trim(), 'hex');
  if (expectedBuf.length === 0 || expectedBuf.length !== submittedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, submittedBuf);
}
