import crypto from 'node:crypto';
import { z } from 'zod';
import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { recordAuditEvent } from '../services/auditService.js';
import {
  clearAuthCookie,
  extractRequestToken,
  setAuthCookie,
  signAccessToken,
  signTwoFactorChallengeToken,
  verifyAccessToken,
  verifyTwoFactorChallengeToken,
} from '../services/authService.js';
import {
  decryptSecret,
  findMatchingRecoveryCodeIndex,
  verifyTotpCode,
} from '../services/totpService.js';
import { strongPasswordSchema } from '../validators/authValidators.js';
import {
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendVerificationOtpEmail,
} from '../services/emailService.js';
import {
  deliverVerificationOtp,
  getOtpChannelStatus,
  maskDestination,
} from '../services/otpDeliveryService.js';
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

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const ACCOUNT_LOCK_MINUTES = 15;
const MAX_ACTIVE_SESSIONS = 10;

export const verifyTwoFactorLoginSchema = z.object({
  challengeToken: z.string().trim().min(20, 'Challenge token is required.'),
  code: z.string().trim().min(6, 'Enter a 6-digit authenticator code or recovery code.').max(20),
  isRecoveryCode: z.boolean().optional().default(false),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match.',
  });

function recordUserSession(user, { jti, ip, ua, rememberMe }) {
  const expiresAt = new Date(
    Date.now() + (rememberMe ? 30 : 1) * 24 * 60 * 60 * 1000
  );
  const existing = Array.isArray(user.activeSessions) ? user.activeSessions : [];
  const next = [
    { jti, ip, userAgent: ua, createdAt: new Date(), lastSeenAt: new Date(), expiresAt },
    ...existing.filter((s) => s.jti !== jti && (!s.expiresAt || new Date(s.expiresAt) > new Date())),
  ].slice(0, MAX_ACTIVE_SESSIONS);
  user.activeSessions = next;
}

function getClientMeta(req) {
  const ip = typeof req.ip === 'string' ? req.ip.slice(0, 64) : null;
  const ua = typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 256) : null;
  return { ip, ua };
}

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

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
      accountStatus: 'pending_verification',
      termsAccepted,
      termsAcceptedAt: new Date(),
      isEmailVerified: false,
      otp: {
        codeHash: hashOtp(otp),
        expiresAt: otpExpiresAt,
        attempts: 0,
        lastSentAt: new Date(),
      },
      authMetadata: {
        passwordChangedAt: new Date(),
      },
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(
        409,
        'An account with this email address is already registered. Please log in instead.',
        [{ field: 'email', message: 'Email is already registered.' }],
        'EMAIL_ALREADY_EXISTS'
      );
    }
    throw err;
  }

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
  const user = await User.findOne({ email }).select('+otp.codeHash +otp.destination');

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

  const now = new Date();
  const { ip, ua } = getClientMeta(req);
  const verifiedChannel = user.otp?.channel || 'email';
  if ((verifiedChannel === 'sms' || verifiedChannel === 'whatsapp') && user.otp?.destination) {
    user.phone = user.otp.destination;
  }
  user.isEmailVerified = true;
  user.emailVerifiedAt = now;
  user.accountStatus = 'active';
  user.lastLoginAt = now;
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    lastLoginAt: now,
    lastLoginIp: ip,
    lastLoginUserAgent: ua,
    failedLoginAttempts: 0,
    lockUntil: null,
    loginCount: (user.authMetadata?.loginCount ?? 0) + 1,
  };
  user.otp = { codeHash: null, channel: 'email', destination: null, expiresAt: null, attempts: 0, lastSentAt: null };
  await user.save();

  await recordAuditEvent({
    eventType: 'account_verified',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `Account verified via ${verifiedChannel.toUpperCase()} OTP.`,
    metadata: { channel: verifiedChannel },
  });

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

export const getOtpChannels = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    message: 'OTP delivery channel status loaded.',
    data: {
      channels: getOtpChannelStatus(),
      expiresMinutes: env.auth.otpExpiresMinutes,
      maxAttempts: env.auth.otpMaxAttempts,
      resendCooldownSeconds: env.auth.otpResendCooldownSeconds,
    },
  });
});

export const resendOtp = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { email, channel = 'email', mobile = '' } = req.body;
  const user = await User.findOne({ email }).select('+otp.codeHash +otp.destination');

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
      'This account is already verified. Please log in.',
      null,
      'ALREADY_VERIFIED'
    );
  }

  const channelStatus = getOtpChannelStatus()[channel];
  if (!channelStatus || !channelStatus.available) {
    const errorCode =
      channel === 'sms'
        ? 'SMS_SERVICE_NOT_CONFIGURED'
        : channel === 'whatsapp'
          ? 'WHATSAPP_SERVICE_NOT_CONFIGURED'
          : 'EMAIL_SERVICE_NOT_CONFIGURED';
    throw new ApiError(
      503,
      channelStatus?.reason || 'Selected OTP delivery method is currently unavailable.',
      [{ field: 'channel', message: `${channelStatus?.label || channel} delivery is not configured.` }],
      errorCode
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

  // Dispatch first via the real provider — never claim success or burn cooldown if delivery fails
  const delivery = await deliverVerificationOtp({
    channel,
    user,
    mobile,
    otp,
    expiresMinutes: env.auth.otpExpiresMinutes,
  });

  user.otp = {
    codeHash: hashOtp(otp),
    channel: delivery.channel,
    destination: delivery.destination,
    expiresAt: otpExpiresAt,
    attempts: 0,
    lastSentAt: new Date(),
  };

  await user.save();

  const masked = maskDestination(delivery.channel, delivery.destination);

  await recordAuditEvent({
    eventType: 'otp_sent',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `Verification OTP dispatched via ${delivery.channel.toUpperCase()} (${masked}).`,
    metadata: { channel: delivery.channel, destination: masked },
  });

  return sendSuccess(res, {
    message: `A 6-digit verification code has been sent via ${channelStatus.label} to ${masked}.`,
    data: {
      channel: delivery.channel,
      maskedDestination: masked,
      expiresMinutes: env.auth.otpExpiresMinutes,
      maxAttempts: env.auth.otpMaxAttempts,
      resendCooldownSeconds: env.auth.otpResendCooldownSeconds,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { email, password, rememberMe } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    await recordAuditEvent({
      eventType: 'login_failed',
      actorEmail: email,
      actorRole: 'anonymous',
      req,
      status: 'failure',
      summary: `Login attempt with unregistered email (${email}).`,
    });
    throw new ApiError(
      401,
      'No account found with this email address.',
      [{ field: 'email', message: 'Email address is not registered.' }],
      'AUTH_USER_NOT_FOUND'
    );
  }

  if (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated') {
    await recordAuditEvent({
      eventType: 'login_blocked_suspended',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'blocked',
      suspicious: true,
      summary: `Suspended/deactivated account attempted login (${user.email}).`,
    });
    throw new ApiError(
      403,
      'Your account is currently disabled. Please contact support for assistance.',
      null,
      'AUTH_ACCOUNT_DISABLED'
    );
  }

  if (user.isAccountLocked()) {
    const minutesLeft = Math.max(
      1,
      Math.ceil((new Date(user.authMetadata.lockUntil).getTime() - Date.now()) / 60000)
    );
    await recordAuditEvent({
      eventType: 'login_blocked_locked',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'blocked',
      suspicious: true,
      summary: `Locked account login attempt (${user.email}).`,
    });
    throw new ApiError(
      423,
      `Too many failed login attempts. Please try again in ${minutesLeft} ${minutesLeft === 1 ? 'minute' : 'minutes'}.`,
      null,
      'AUTH_ACCOUNT_LOCKED'
    );
  }

  const passwordValid = await user.comparePassword(password);
  if (!passwordValid) {
    const nextFailed = (user.authMetadata?.failedLoginAttempts ?? 0) + 1;
    const shouldLock = nextFailed >= MAX_FAILED_LOGIN_ATTEMPTS;
    user.authMetadata = {
      ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
      failedLoginAttempts: shouldLock ? 0 : nextFailed,
      lockUntil: shouldLock ? new Date(Date.now() + ACCOUNT_LOCK_MINUTES * 60 * 1000) : null,
    };
    await user.save();

    await recordAuditEvent({
      eventType: shouldLock ? 'account_locked' : 'login_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      suspicious: shouldLock || nextFailed >= 3,
      summary: shouldLock
        ? `Account locked after ${MAX_FAILED_LOGIN_ATTEMPTS} failed login attempts (${user.email}).`
        : `Incorrect password attempt (${nextFailed}/${MAX_FAILED_LOGIN_ATTEMPTS}) for ${user.email}.`,
    });

    if (shouldLock) {
      throw new ApiError(
        423,
        `Account temporarily locked after ${MAX_FAILED_LOGIN_ATTEMPTS} failed login attempts. Please try again in ${ACCOUNT_LOCK_MINUTES} minutes or reset your password.`,
        null,
        'AUTH_ACCOUNT_LOCKED'
      );
    }

    throw new ApiError(
      401,
      'Incorrect password. Please try again.',
      [{ field: 'password', message: 'Incorrect password.' }],
      'AUTH_INVALID_PASSWORD'
    );
  }

  if (!user.isEmailVerified || user.accountStatus === 'pending_verification') {
    throw new ApiError(
      403,
      'Please verify your email address before logging in.',
      [{ field: 'email', message: 'Email address not verified.' }],
      'AUTH_EMAIL_NOT_VERIFIED'
    );
  }

  // Require second factor challenge when TOTP 2FA is enabled
  if (user.twoFactor?.enabled) {
    const challengeToken = signTwoFactorChallengeToken({
      userId: user._id.toString(),
      rememberMe,
    });
    return sendSuccess(res, {
      message: 'Enter the 6-digit code from your authenticator app to complete sign-in.',
      data: {
        requires2FA: true,
        challengeToken,
        rememberMe,
      },
    });
  }

  const now = new Date();
  const { ip, ua } = getClientMeta(req);
  const jti = crypto.randomUUID();
  user.lastLoginAt = now;
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    lastLoginAt: now,
    lastLoginIp: ip,
    lastLoginUserAgent: ua,
    failedLoginAttempts: 0,
    lockUntil: null,
    loginCount: (user.authMetadata?.loginCount ?? 0) + 1,
  };
  recordUserSession(user, { jti, ip, ua, rememberMe });
  await user.save();

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion,
    rememberMe,
    jti,
  });

  setAuthCookie(res, token, { rememberMe });

  await recordAuditEvent({
    eventType: 'login_success',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `User signed in (${user.email}).`,
  });

  return sendSuccess(res, {
    message: 'Logged in successfully.',
    data: {
      user: user.toJSON(),
      token,
      rememberMe,
    },
  });
});

export const verifyTwoFactorLogin = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const { challengeToken, code, isRecoveryCode } = req.body;
  let decoded;
  try {
    decoded = verifyTwoFactorChallengeToken(challengeToken);
  } catch {
    throw new ApiError(
      401,
      'Your two-factor verification window has expired. Please sign in again.',
      null,
      '2FA_CHALLENGE_EXPIRED'
    );
  }

  const user = await User.findById(decoded.sub).select(
    '+twoFactor.secretEnc +twoFactor.recoveryCodes'
  );
  if (!user) {
    throw new ApiError(401, 'Account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  if (user.accountStatus === 'suspended' || user.accountStatus === 'deactivated') {
    throw new ApiError(
      403,
      'Your account is currently disabled.',
      null,
      'AUTH_ACCOUNT_DISABLED'
    );
  }

  if (!user.twoFactor?.enabled || !user.twoFactor?.secretEnc) {
    throw new ApiError(400, 'Two-factor authentication is not active.', null, '2FA_NOT_ENABLED');
  }

  let verified = false;
  let usedRecovery = false;

  if (isRecoveryCode) {
    const matchIdx = findMatchingRecoveryCodeIndex(user.twoFactor.recoveryCodes || [], code);
    if (matchIdx !== -1) {
      user.twoFactor.recoveryCodes[matchIdx].usedAt = new Date();
      verified = true;
      usedRecovery = true;
    }
  } else {
    const secret = decryptSecret(user.twoFactor.secretEnc);
    verified = Boolean(secret && verifyTotpCode(secret, code));
  }

  if (!verified) {
    await recordAuditEvent({
      eventType: '2fa_login_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      suspicious: true,
      summary: `Invalid ${isRecoveryCode ? 'recovery' : 'TOTP'} code during login for ${user.email}.`,
    });
    throw new ApiError(
      401,
      isRecoveryCode
        ? 'Invalid or already-used recovery code.'
        : 'Incorrect 6-digit authenticator code. Please try again.',
      [{ field: 'code', message: 'Verification code is invalid.' }],
      'INVALID_2FA_CODE'
    );
  }

  const now = new Date();
  const { ip, ua } = getClientMeta(req);
  const rememberMe = Boolean(decoded.rememberMe);
  const jti = crypto.randomUUID();
  user.lastLoginAt = now;
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    lastLoginAt: now,
    lastLoginIp: ip,
    lastLoginUserAgent: ua,
    failedLoginAttempts: 0,
    lockUntil: null,
    loginCount: (user.authMetadata?.loginCount ?? 0) + 1,
  };
  recordUserSession(user, { jti, ip, ua, rememberMe });
  await user.save();

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.role,
    tokenVersion: user.tokenVersion,
    rememberMe,
    jti,
  });

  setAuthCookie(res, token, { rememberMe });

  await recordAuditEvent({
    eventType: usedRecovery ? '2fa_recovery_code_used' : '2fa_login_success',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    suspicious: usedRecovery,
    summary: usedRecovery
      ? `User signed in using a one-time 2FA recovery code (${user.email}).`
      : `User completed 2FA sign-in (${user.email}).`,
  });

  return sendSuccess(res, {
    message: usedRecovery
      ? 'Signed in with recovery code. Consider regenerating your recovery codes soon.'
      : 'Two-factor verification complete. Welcome back!',
    data: {
      user: user.toJSON(),
      token,
      rememberMe,
      usedRecoveryCode: usedRecovery,
    },
  });
});

export const listSessions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const sessions = (user.activeSessions || [])
    .filter((s) => !s.expiresAt || new Date(s.expiresAt) > new Date())
    .map((s) => ({
      jti: s.jti,
      current: s.jti === req.auth.jti,
      ip: s.ip || 'Unknown',
      userAgent: s.userAgent || 'Unknown device',
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      expiresAt: s.expiresAt,
    }));

  return sendSuccess(res, {
    message: 'Active sessions loaded.',
    data: { sessions },
  });
});

export const revokeAllSessions = asyncHandler(async (req, res) => {
  assertDatabaseConnected();
  const user = await User.findById(req.auth.userId);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.activeSessions = [];
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    lastLogoutAt: new Date(),
  };
  await user.save();
  clearAuthCookie(res);

  await recordAuditEvent({
    eventType: 'sessions_revoked_all',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: `User logged out from all active sessions (${user.email}).`,
  });

  return sendSuccess(res, {
    message: 'All active sessions have been revoked. Please sign in again.',
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  assertDatabaseConnected();
  const user = await User.findById(req.auth.userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const valid = await user.comparePassword(req.body.currentPassword);
  if (!valid) {
    await recordAuditEvent({
      eventType: 'password_change_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      suspicious: true,
      summary: 'Failed current password check during password change.',
    });
    throw new ApiError(401, 'Current password is incorrect.', null, 'AUTH_INVALID_PASSWORD');
  }

  user.passwordHash = await User.hashPassword(req.body.newPassword);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.activeSessions = [];
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    passwordChangedAt: new Date(),
  };
  await user.save();
  clearAuthCookie(res);

  await recordAuditEvent({
    eventType: 'password_changed',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: 'User changed password and invalidated prior sessions.',
  });

  return sendSuccess(res, {
    message: 'Password updated successfully. Please sign in again with your new password.',
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = extractRequestToken(req);
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (decoded?.sub && getDatabaseStatus().isConnected) {
        await User.findByIdAndUpdate(decoded.sub, {
          $inc: { tokenVersion: 1 },
          $set: { 'authMetadata.lastLogoutAt': new Date() },
        });
      }
    } catch {
      // Ignore invalid/expired tokens during logout and still clear the cookie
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
  user.authMetadata = {
    ...(user.authMetadata?.toObject?.() ?? user.authMetadata ?? {}),
    passwordChangedAt: new Date(),
    failedLoginAttempts: 0,
    lockUntil: null,
  };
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
