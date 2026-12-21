import { rateLimit } from 'express-rate-limit';

function createRateLimiter({ windowMs, max, code, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      return res.status(429).json({
        success: false,
        error: {
          code,
          message,
        },
      });
    },
  });
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const authGeneralLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 60,
  code: 'RATE_LIMIT_AUTH',
  message: 'Too many authentication requests. Please wait a few minutes and try again.',
});

export const loginLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 12,
  code: 'RATE_LIMIT_LOGIN',
  message: 'Too many login attempts. Please wait 15 minutes before trying again.',
});

export const registerLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  code: 'RATE_LIMIT_REGISTER',
  message: 'Too many registration attempts from this network. Please try again later.',
});

export const otpVerifyLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 15,
  code: 'RATE_LIMIT_OTP_VERIFY',
  message: 'Too many verification attempts. Please wait before trying again.',
});

export const emailActionLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 6,
  code: 'RATE_LIMIT_EMAIL_ACTION',
  message: 'Too many email requests. Please wait a few minutes before requesting another email.',
});
