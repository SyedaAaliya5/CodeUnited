import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  extractRequestToken,
  setAuthCookie,
  signAccessToken,
  verifyAccessToken,
} from '../services/authService.js';
import { createDemoSession, deleteDemoSession } from '../services/demoService.js';
import {
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendVerificationOtpEmail,
} from '../services/emailService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateResetToken,
  generateSecureOtp,
  hashOtp,
  hashResetToken,
  safeCompareHex,
} from '../utils/security.js';

function assertDatabaseConnected() {
  if (!getDatabaseStatus().isConnected) {
    throw new ApiError(
      503,
      'Database connection is not available. Configure MONGODB_URI in server/.env and ensure MongoDB is running.',
      null,
      'DB_UNAVAILABLE'
    );
  }
}

export const register = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { name, email, password, termsAccepted } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(
      409,
      'An account with this email address is already registered. Please log in instead.',
      [{ field: 'email', message: 'Email is already registered.' }],
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await User.hashPassword(password);
  const otp = generateSecureOtp();
  const otpExpiresAt = new Date(Date.now() + env.auth.otpExpiresMinutes * 60 * 1000);

  const user = await User.create({
    name,
    email,
    passwordHash,
    termsAccepted,
    termsAcceptedAt: new Date(),
    isEmailVerified: false,
    otp: {
      codeHash: hashOtp(otp),
      expiresAt: otpExpiresAt,
      attempts: 0,
      lastSentAt: new Date(),
    },
  });

  let verificationEmailSent = true;
  let emailWarning = null;

  try {
    await sendVerificationOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      expiresMinutes: env.auth.otpExpiresMinutes,
    });
  } catch (err) {
    verificationEmailSent = false;
    emailWarning = err.message;
    // Allow immediate resend once SMTP credentials are configured
    user.otp.lastSentAt = null;
    await user.save();
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: verificationEmailSent
      ? 'Account created. A 6-digit verification code has been sent to your email.'
      : 'Account created, but the verification email could not be sent yet.',
    data: {
      user: user.toJSON(),
      verificationEmailSent,
      emailWarning,
      expiresMinutes: env.auth.otpExpiresMinutes,
      resendCooldownSeconds: verificationEmailSent ? env.auth.otpResendCooldownSeconds : 0,
    },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { email, otp } = req.body;
  const user = await User.findOne({ email }).select('+otp.codeHash');

  if (!user) {
    throw new ApiError(
      404,
      'No account found with this email address.',
      [{ field: 'email', message: 'Email address is not registered.' }],
      'AUTH_USER_NOT_FOUND'
    );
  }

  if (user.isEmailVerified) {
    throw new ApiError(
      400,
      'This email address is already verified. You can log in now.',
      null,
      'ALREADY_VERIFIED'
    );
  }

  if (!user.otp?.codeHash || !user.otp?.expiresAt) {
    throw new ApiError(
      400,
      'No active verification code found. Please request a new code.',
      null,
      'OTP_MISSING'
    );
  }

  if (user.otp.attempts >= env.auth.otpMaxAttempts) {
    user.otp.codeHash = null;
    user.otp.expiresAt = null;
    await user.save();
    throw new ApiError(
      429,
      'Maximum incorrect verification attempts reached. Please request a new code.',
      null,
      'OTP_ATTEMPTS_EXCEEDED'
    );
  }

  if (Date.now() > new Date(user.otp.expiresAt).getTime()) {
    user.otp.codeHash = null;
    user.otp.expiresAt = null;
    await user.save();
    throw new ApiError(
      400,
      'Your verification code has expired. Please request a new one.',
      null,
      'OTP_EXPIRED'
    );
  }

  const submittedHash = hashOtp(otp);
  const isValid = safeCompareHex(submittedHash, user.otp.codeHash);

  if (!isValid) {
    const nextAttempts = (user.otp.attempts ?? 0) + 1;
    user.otp.attempts = nextAttempts;
    const remaining = Math.max(0, env.auth.otpMaxAttempts - nextAttempts);

    if (remaining === 0) {
      user.otp.codeHash = null;
      user.otp.expiresAt = null;
      await user.save();
      throw new ApiError(
        429,
        'Too many incorrect attempts. This code has been invalidated—please request a new one.',
        null,
        'OTP_ATTEMPTS_EXCEEDED'
      );
    }

    await user.save();
    throw new ApiError(
      400,
      `Incorrect verification code. ${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining.`,
      [{ field: 'otp', message: 'Invalid verification code.' }],
      'OTP_INVALID'
    );
  }

  user.isEmailVerified = true;
  user.emailVerifiedAt = new Date();
  user.lastLoginAt = new Date();
  user.otp = { codeHash: null, expiresAt: null, attempts: 0, lastSentAt: null };
  await user.save();

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion,
    rememberMe: false,
  });

  setAuthCookie(res, token, { rememberMe: false });

  return sendSuccess(res, {
    message: 'Email verified successfully. Welcome to BriefReady AI.',
    data: {
      user: user.toJSON(),
      token,
    },
  });
});

export const resendOtp = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { email } = req.body;
  const user = await User.findOne({ email }).select('+otp.codeHash');

  if (!user) {
    throw new ApiError(
      404,
      'No account found with this email address.',
      [{ field: 'email', message: 'Email address is not registered.' }],
      'AUTH_USER_NOT_FOUND'
    );
  }

  if (user.isEmailVerified) {
    throw new ApiError(
      400,
      'This email address is already verified. Please log in.',
      null,
      'ALREADY_VERIFIED'
    );
  }

  if (!env.email.isConfigured) {
    throw new ApiError(
      503,
      'Email delivery service is not configured yet. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.',
      null,
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  const lastSentAt = user.otp?.lastSentAt ? new Date(user.otp.lastSentAt).getTime() : 0;
  const cooldownMs = env.auth.otpResendCooldownSeconds * 1000;
  const elapsed = Date.now() - lastSentAt;

  if (lastSentAt > 0 && elapsed < cooldownMs) {
    const retryAfterSeconds = Math.ceil((cooldownMs - elapsed) / 1000);
    throw new ApiError(
      429,
      `Please wait ${retryAfterSeconds} seconds before requesting another verification code.`,
      [{ field: 'cooldown', message: String(retryAfterSeconds) }],
      'OTP_COOLDOWN'
    );
  }

  const otp = generateSecureOtp();
  const otpExpiresAt = new Date(Date.now() + env.auth.otpExpiresMinutes * 60 * 1000);

  user.otp = {
    codeHash: hashOtp(otp),
    expiresAt: otpExpiresAt,
    attempts: 0,
    lastSentAt: new Date(),
  };

  await sendVerificationOtpEmail({
    to: user.email,
    name: user.name,
    otp,
    expiresMinutes: env.auth.otpExpiresMinutes,
  });

  await user.save();

  return sendSuccess(res, {
    message: 'A fresh verification code has been sent to your email.',
    data: {
      expiresMinutes: env.auth.otpExpiresMinutes,
      resendCooldownSeconds: env.auth.otpResendCooldownSeconds,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { email, password, rememberMe } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    throw new ApiError(
      401,
      'No account found with this email address.',
      [{ field: 'email', message: 'Email address is not registered.' }],
      'AUTH_USER_NOT_FOUND'
    );
  }

  const passwordValid = await user.comparePassword(password);
  if (!passwordValid) {
    throw new ApiError(
      401,
      'Incorrect password. Please try again.',
      [{ field: 'password', message: 'Incorrect password.' }],
      'AUTH_INVALID_PASSWORD'
    );
  }

  if (!user.isEmailVerified) {
    throw new ApiError(
      403,
      'Please verify your email address before logging in.',
      [{ field: 'email', message: 'Email address not verified.' }],
      'AUTH_EMAIL_NOT_VERIFIED'
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion,
    rememberMe,
  });

  setAuthCookie(res, token, { rememberMe });

  return sendSuccess(res, {
    message: 'Logged in successfully.',
    data: {
      user: user.toJSON(),
      token,
      rememberMe,
    },
  });
});

export const demoLogin = asyncHandler(async (_req, res) => {
  const session = createDemoSession();
  const token = signAccessToken({
    userId: session.user.id,
    role: 'user',
    tokenVersion: 0,
    isDemo: true,
    demoSessionId: session.sessionId,
  });

  setAuthCookie(res, token, { rememberMe: false });

  return sendSuccess(res, {
    message: 'Entered Demo Mode with preloaded sample project data.',
    data: {
      user: session.user.toJSON(),
      token,
      isDemo: true,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = extractRequestToken(req);
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (decoded?.isDemo && decoded?.dsid) {
        deleteDemoSession(decoded.dsid);
      }
    } catch {
      // Ignore invalid/expired tokens during logout
    }
  }
  clearAuthCookie(res);
  return sendSuccess(res, {
    message: 'Logged out successfully.',
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Authenticated session active.',
    data: {
      user: req.user.toJSON(),
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  if (!env.email.isConfigured) {
    throw new ApiError(
      503,
      'Email delivery service is not configured yet. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.',
      null,
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user) {
    const { rawToken, tokenHash } = generateResetToken();
    const expiresAt = new Date(Date.now() + env.auth.resetTokenExpiresMinutes * 60 * 1000);

    user.passwordReset = {
      tokenHash,
      expiresAt,
      requestedAt: new Date(),
    };
    await user.save();

    const resetUrl = `${env.appClientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresMinutes: env.auth.resetTokenExpiresMinutes,
    });
  }

  return sendSuccess(res, {
    message:
      'If an account exists with that email address, a password reset link has been sent.',
    data: {
      expiresMinutes: env.auth.resetTokenExpiresMinutes,
    },
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { token, password } = req.body;
  const tokenHash = hashResetToken(token);

  const user = await User.findOne({
    'passwordReset.tokenHash': tokenHash,
    'passwordReset.expiresAt': { $gt: new Date() },
  }).select('+passwordReset.tokenHash +passwordHash');

  if (!user) {
    throw new ApiError(
      400,
      'This password reset link is invalid or has expired. Please request a new reset link.',
      [{ field: 'token', message: 'Invalid or expired reset token.' }],
      'INVALID_RESET_TOKEN'
    );
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordReset = { tokenHash: null, expiresAt: null, requestedAt: null };
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  clearAuthCookie(res);

  if (env.email.isConfigured) {
    sendPasswordChangedEmail({ to: user.email, name: user.name }).catch((err) => {
      console.warn('[email] Password changed confirmation failed:', err.message);
    });
  }

  return sendSuccess(res, {
    message: 'Your password has been reset successfully. You can now log in with your new password.',
  });
});
