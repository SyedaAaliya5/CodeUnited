import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

function createRateLimiter({
  windowMs,
  max,
  code,
  message,
  skipSuccessfulRequests = false,
  keyGenerator,
}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    ...(keyGenerator ? { keyGenerator } : {}),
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

function normalizedIp(req) {
  return ipKeyGenerator(req.ip || req.socket?.remoteAddress || 'unknown');
}

export const generalApiLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 300,
  code: 'RATE_LIMIT_API',
  message: 'Too many API requests from this network. Please slow down and try again.',
});

export const authGeneralLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 60,
  code: 'RATE_LIMIT_AUTH',
  message: 'Too many authentication requests. Please wait a few minutes and try again.',
});

/**
 * Allows at most 5 consecutive failed login attempts per (IP + email) pair
 * within 15 minutes, preventing session-rotation brute-force attempts.
 */
export const loginLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : 'anon';
    return `${normalizedIp(req)}:${email}`;
  },
  code: 'RATE_LIMIT_LOGIN',
  message: 'Too many unsuccessful login attempts. Please wait 15 minutes before trying again.',
});

export const demoLoginLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  max: 20,
  code: 'RATE_LIMIT_DEMO',
  message: 'Too many demo session requests. Please wait a few minutes and try again.',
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
