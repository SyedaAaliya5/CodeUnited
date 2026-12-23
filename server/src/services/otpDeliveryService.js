import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sendVerificationOtpEmail } from './emailService.js';

/**
 * Normalizes a mobile number into digits-only E.164 format (e.g. "919876543210").
 * Adds default country code (91 for India) when a 10-digit local number is provided.
 */
export function normalizeMobileNumber(rawMobile, defaultCountryCode = env.sms.defaultCountryCode) {
  const digits = String(rawMobile || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10 && defaultCountryCode) {
    return `${defaultCountryCode}${digits}`;
  }
  return digits;
}

export function isValidMobileNumber(rawMobile) {
  const normalized = normalizeMobileNumber(rawMobile);
  return /^\d{11,15}$/.test(normalized);
}

/**
 * Masks destination info safely so responses never reveal raw contact data unnecessarily.
 */
export function maskDestination(channel, destination) {
  if (!destination) return '';
  if (channel === 'email') {
    const [local, domain] = String(destination).split('@');
    if (!domain) return '***';
    const prefix = local.slice(0, 2);
    return `${prefix}***@${domain}`;
  }
  const digits = String(destination).replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `+${'*'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

/**
 * Returns safe, public OTP delivery channel availability flags (never exposes credentials).
 */
export function getOtpChannelStatus() {
  return {
    email: {
      channel: 'email',
      label: 'Email',
      provider: 'Gmail SMTP',
      available: env.email.isConfigured,
      reason: env.email.isConfigured
        ? ''
        : 'Email OTP service is not configured. Set real SMTP_HOST, SMTP_USER, and SMTP_PASS (Gmail App Password) in server/.env.',
    },
    sms: {
      channel: 'sms',
      label: 'SMS',
      provider: 'MSG91',
      available: env.sms.isConfigured,
      reason: env.sms.isConfigured
        ? ''
        : 'SMS OTP service (MSG91) is not configured yet. Set MSG91_AUTH_KEY and MSG91_TEMPLATE_ID in server/.env.',
    },
    whatsapp: {
      channel: 'whatsapp',
      label: 'WhatsApp',
      provider: 'WhatsApp Business Cloud API',
      available: env.whatsapp.isConfigured,
      reason: env.whatsapp.isConfigured
        ? ''
        : 'WhatsApp OTP service is not configured yet. Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_TEMPLATE_NAME in server/.env.',
    },
  };
}

/**
 * Sends a 6-digit OTP via MSG91 official v5 OTP API.
 */
export async function sendSmsOtpViaMsg91({ mobile, otp, expiresMinutes }) {
  if (!env.sms.isConfigured) {
    throw new ApiError(
      503,
      'SMS OTP delivery (MSG91) is currently unavailable. Configure MSG91_AUTH_KEY and MSG91_TEMPLATE_ID in server/.env.',
      null,
      'SMS_SERVICE_NOT_CONFIGURED'
    );
  }

  const normalizedMobile = normalizeMobileNumber(mobile);
  if (!isValidMobileNumber(normalizedMobile)) {
    throw new ApiError(
      400,
      'Please enter a valid mobile number including country code (e.g. +919876543210).',
      [{ field: 'mobile', message: 'Invalid mobile number.' }],
      'INVALID_MOBILE'
    );
  }

  const body = {
    template_id: env.sms.templateId,
    mobile: normalizedMobile,
    otp: String(otp),
    otp_expiry: Number(expiresMinutes) || env.auth.otpExpiresMinutes,
  };
  if (env.sms.senderId) {
    body.sender = env.sms.senderId;
  }

  let response;
  try {
    response = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: env.sms.authKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      502,
      'Could not reach the MSG91 SMS gateway. Please try again shortly or choose another delivery method.',
      null,
      'SMS_DELIVERY_FAILED'
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.type === 'error') {
    console.error('[sms] MSG91 delivery rejected:', payload?.message || response.status);
    throw new ApiError(
      502,
      'Failed to deliver SMS verification code via MSG91. Verify your template ID, sender ID, and auth key.',
      null,
      'SMS_DELIVERY_FAILED'
    );
  }

  return { provider: 'msg91', destination: normalizedMobile };
}

/**
 * Sends a 6-digit OTP via the official Meta WhatsApp Business Cloud API.
 */
export async function sendWhatsAppOtpViaCloudApi({ mobile, otp }) {
  if (!env.whatsapp.isConfigured) {
    throw new ApiError(
      503,
      'WhatsApp OTP delivery is currently unavailable. Configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_TEMPLATE_NAME in server/.env.',
      null,
      'WHATSAPP_SERVICE_NOT_CONFIGURED'
    );
  }

  const normalizedMobile = normalizeMobileNumber(mobile);
  if (!isValidMobileNumber(normalizedMobile)) {
    throw new ApiError(
      400,
      'Please enter a valid WhatsApp mobile number including country code (e.g. +919876543210).',
      [{ field: 'mobile', message: 'Invalid WhatsApp mobile number.' }],
      'INVALID_MOBILE'
    );
  }

  const endpoint = `https://graph.facebook.com/${env.whatsapp.apiVersion}/${env.whatsapp.phoneNumberId}/messages`;

  const requestBody = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: normalizedMobile,
    type: 'template',
    template: {
      name: env.whatsapp.templateName,
      language: { code: env.whatsapp.templateLanguage },
      components: [
        {
          type: 'body',
          parameters: [{ type: 'text', text: String(otp) }],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [{ type: 'text', text: String(otp) }],
        },
      ],
    },
  };

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsapp.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  } catch {
    throw new ApiError(
      502,
      'Could not reach the WhatsApp Business Cloud API. Please try again shortly or choose another delivery method.',
      null,
      'WHATSAPP_DELIVERY_FAILED'
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.error) {
    console.error(
      '[whatsapp] Cloud API delivery failed:',
      payload?.error?.message || response.status
    );
    throw new ApiError(
      502,
      'Failed to deliver WhatsApp verification code. Verify your template approval, phone number ID, and access token.',
      null,
      'WHATSAPP_DELIVERY_FAILED'
    );
  }

  return { provider: 'whatsapp-cloud-api', destination: normalizedMobile };
}

/**
 * Dispatches a secure 6-digit OTP through the chosen real provider.
 * Throws a structured ApiError immediately if the channel is not configured.
 */
export async function deliverVerificationOtp({ channel, user, mobile, otp, expiresMinutes }) {
  if (channel === 'email') {
    await sendVerificationOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      expiresMinutes,
    });
    return { channel: 'email', destination: user.email };
  }

  if (channel === 'sms') {
    const result = await sendSmsOtpViaMsg91({ mobile, otp, expiresMinutes });
    return { channel: 'sms', destination: result.destination };
  }

  if (channel === 'whatsapp') {
    const result = await sendWhatsAppOtpViaCloudApi({ mobile, otp });
    return { channel: 'whatsapp', destination: result.destination };
  }

  throw new ApiError(400, 'Unsupported OTP delivery channel.', null, 'INVALID_OTP_CHANNEL');
}
