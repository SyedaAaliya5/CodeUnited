import { z } from 'zod';
import { User } from '../models/User.js';
import { recordAuditEvent } from '../services/auditService.js';
import {
  buildOtpAuthUri,
  decryptSecret,
  encryptSecret,
  findMatchingRecoveryCodeIndex,
  generateQrCodeDataUrl,
  generateRecoveryCodes,
  generateTotpSecret,
  verifyTotpCode,
} from '../services/totpService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const setupTwoFactorSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
});

export const verifySetupTwoFactorSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app.'),
});

export const disableTwoFactorSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  code: z.string().trim().min(6, 'Enter a 6-digit authenticator code or recovery code.').max(20),
});

export const regenerateRecoveryCodesSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
});

export const getTwoFactorStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select('+twoFactor.recoveryCodes');
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const codes = user.twoFactor?.recoveryCodes || [];
  return sendSuccess(res, {
    message: 'Two-factor authentication status loaded.',
    data: {
      enabled: Boolean(user.twoFactor?.enabled),
      enabledAt: user.twoFactor?.enabledAt || null,
      recoveryCodesRemaining: codes.filter((c) => !c.usedAt).length,
    },
  });
});

export const setupTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select(
    '+passwordHash +twoFactor.pendingSecretEnc +twoFactor.secretEnc'
  );
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const validPassword = await user.comparePassword(req.body.currentPassword);
  if (!validPassword) {
    await recordAuditEvent({
      eventType: '2fa_setup_reauth_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      suspicious: true,
      summary: 'Failed password reauthentication during 2FA setup.',
    });
    throw new ApiError(401, 'Current password is incorrect.', null, 'AUTH_INVALID_PASSWORD');
  }

  if (user.twoFactor?.enabled) {
    throw new ApiError(
      400,
      'Two-factor authentication is already enabled on this account.',
      null,
      '2FA_ALREADY_ENABLED'
    );
  }

  const secret = generateTotpSecret();
  const otpAuthUri = buildOtpAuthUri({ secret, email: user.email });
  const qrCodeDataUrl = await generateQrCodeDataUrl(otpAuthUri);

  user.twoFactor = {
    ...(user.twoFactor?.toObject?.() ?? {}),
    enabled: false,
    pendingSecretEnc: encryptSecret(secret),
  };
  await user.save();

  await recordAuditEvent({
    eventType: '2fa_setup_initiated',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: 'User initiated TOTP 2FA setup.',
  });

  // Return QR code & setup key strictly during the setup response; never stored in plaintext
  return sendSuccess(res, {
    message: 'Scan the QR code in your authenticator app and enter a 6-digit code to verify.',
    data: {
      qrCodeDataUrl,
      manualEntryKey: secret,
    },
  });
});

export const verifyTwoFactorSetup = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select(
    '+twoFactor.pendingSecretEnc +twoFactor.secretEnc +twoFactor.recoveryCodes'
  );
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  if (!user.twoFactor?.pendingSecretEnc) {
    throw new ApiError(
      400,
      'No pending 2FA setup found. Please start setup again.',
      null,
      '2FA_SETUP_MISSING'
    );
  }

  const pendingSecret = decryptSecret(user.twoFactor.pendingSecretEnc);
  if (!pendingSecret || !verifyTotpCode(pendingSecret, req.body.code)) {
    await recordAuditEvent({
      eventType: '2fa_setup_verify_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      summary: 'Invalid TOTP code entered while verifying 2FA setup.',
    });
    throw new ApiError(
      400,
      'Invalid 6-digit code. Make sure your device time is synced and try again.',
      [{ field: 'code', message: 'Invalid authenticator code.' }],
      'INVALID_2FA_CODE'
    );
  }

  const { plainCodes, hashedEntries } = generateRecoveryCodes();
  user.twoFactor = {
    enabled: true,
    pendingSecretEnc: null,
    secretEnc: encryptSecret(pendingSecret),
    enabledAt: new Date(),
    recoveryCodes: hashedEntries,
  };
  await user.save();

  await recordAuditEvent({
    eventType: '2fa_enabled',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: 'Two-factor authentication enabled with 8 recovery codes.',
  });

  return sendSuccess(res, {
    message: 'Two-factor authentication is now enabled. Save your recovery codes securely.',
    data: {
      enabled: true,
      enabledAt: user.twoFactor.enabledAt,
      recoveryCodes: plainCodes, // Returned ONCE at generation time only
      recoveryCodesRemaining: plainCodes.length,
    },
  });
});

export const disableTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select(
    '+passwordHash +twoFactor.secretEnc +twoFactor.recoveryCodes'
  );
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const validPassword = await user.comparePassword(req.body.currentPassword);
  if (!validPassword) {
    throw new ApiError(401, 'Current password is incorrect.', null, 'AUTH_INVALID_PASSWORD');
  }

  if (!user.twoFactor?.enabled || !user.twoFactor?.secretEnc) {
    throw new ApiError(400, 'Two-factor authentication is not enabled.', null, '2FA_NOT_ENABLED');
  }

  const secret = decryptSecret(user.twoFactor.secretEnc);
  const totpValid = verifyTotpCode(secret, req.body.code);
  const recoveryIdx = totpValid
    ? -1
    : findMatchingRecoveryCodeIndex(user.twoFactor.recoveryCodes || [], req.body.code);

  if (!totpValid && recoveryIdx === -1) {
    await recordAuditEvent({
      eventType: '2fa_disable_failed',
      actor: user._id,
      actorEmail: user.email,
      actorRole: user.role,
      req,
      status: 'failure',
      suspicious: true,
      summary: 'Failed 2FA verification while attempting to disable 2FA.',
    });
    throw new ApiError(
      400,
      'Invalid authenticator code or recovery code.',
      [{ field: 'code', message: 'Invalid verification code.' }],
      'INVALID_2FA_CODE'
    );
  }

  user.twoFactor = {
    enabled: false,
    pendingSecretEnc: null,
    secretEnc: null,
    enabledAt: null,
    recoveryCodes: [],
  };
  await user.save();

  await recordAuditEvent({
    eventType: '2fa_disabled',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: 'Two-factor authentication disabled by user.',
  });

  return sendSuccess(res, {
    message: 'Two-factor authentication has been disabled.',
    data: { enabled: false, recoveryCodesRemaining: 0 },
  });
});

export const regenerateRecoveryCodes = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select(
    '+passwordHash +twoFactor.recoveryCodes'
  );
  if (!user) {
    throw new ApiError(404, 'User account not found.', null, 'AUTH_USER_NOT_FOUND');
  }

  const validPassword = await user.comparePassword(req.body.currentPassword);
  if (!validPassword) {
    throw new ApiError(401, 'Current password is incorrect.', null, 'AUTH_INVALID_PASSWORD');
  }

  if (!user.twoFactor?.enabled) {
    throw new ApiError(400, 'Enable 2FA before regenerating recovery codes.', null, '2FA_NOT_ENABLED');
  }

  const { plainCodes, hashedEntries } = generateRecoveryCodes();
  user.twoFactor.recoveryCodes = hashedEntries;
  await user.save();

  await recordAuditEvent({
    eventType: '2fa_recovery_codes_regenerated',
    actor: user._id,
    actorEmail: user.email,
    actorRole: user.role,
    req,
    summary: 'User regenerated all 8 2FA recovery codes.',
  });

  return sendSuccess(res, {
    message: 'New recovery codes generated. Previous recovery codes are no longer valid.',
    data: {
      recoveryCodes: plainCodes,
      recoveryCodesRemaining: plainCodes.length,
    },
  });
});
