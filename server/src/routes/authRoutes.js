import { Router } from 'express';
import {
  changePassword,
  changePasswordSchema,
  forgotPassword,
  getCurrentUser,
  getOtpChannels,
  listSessions,
  login,
  logout,
  register,
  resendOtp,
  resetPassword,
  revokeAllSessions,
  verifyEmail,
  verifyTwoFactorLogin,
  verifyTwoFactorLoginSchema,
} from '../controllers/authController.js';
import {
  disableTwoFactor,
  disableTwoFactorSchema,
  getTwoFactorStatus,
  regenerateRecoveryCodes,
  regenerateRecoveryCodesSchema,
  setupTwoFactor,
  setupTwoFactorSchema,
  verifySetupTwoFactorSchema,
  verifyTwoFactorSetup,
} from '../controllers/twoFactorController.js';
import {
  authGeneralLimiter,
  emailActionLimiter,
  loginLimiter,
  otpVerifyLimiter,
  registerLimiter,
  requireAuth,
  requireDatabase,
  validateRequest,
} from '../middleware/index.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/authValidators.js';

const router = Router();

// Prevent caching of sensitive authentication responses
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  next();
});

router.use(authGeneralLimiter);

router.get('/otp/channels', getOtpChannels);
router.post('/register', requireDatabase, registerLimiter, validateRequest(registerSchema), register);
router.post('/verify-email', requireDatabase, otpVerifyLimiter, validateRequest(verifyEmailSchema), verifyEmail);
router.post('/send-otp', requireDatabase, emailActionLimiter, validateRequest(resendOtpSchema), resendOtp);
router.post('/resend-otp', requireDatabase, emailActionLimiter, validateRequest(resendOtpSchema), resendOtp);
router.post('/login', requireDatabase, loginLimiter, validateRequest(loginSchema), login);
router.post(
  '/login/2fa',
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(verifyTwoFactorLoginSchema),
  verifyTwoFactorLogin
);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);

// Session management
router.get('/sessions', requireAuth, listSessions);
router.post('/sessions/revoke-all', requireAuth, revokeAllSessions);
router.post(
  '/change-password',
  requireAuth,
  requireDatabase,
  validateRequest(changePasswordSchema),
  changePassword
);

// Two-factor authentication (TOTP)
router.get('/2fa/status', requireAuth, requireDatabase, getTwoFactorStatus);
router.post(
  '/2fa/setup',
  requireAuth,
  requireDatabase,
  validateRequest(setupTwoFactorSchema),
  setupTwoFactor
);
router.post(
  '/2fa/verify-setup',
  requireAuth,
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(verifySetupTwoFactorSchema),
  verifyTwoFactorSetup
);
router.post(
  '/2fa/disable',
  requireAuth,
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(disableTwoFactorSchema),
  disableTwoFactor
);
router.post(
  '/2fa/recovery-codes/regenerate',
  requireAuth,
  requireDatabase,
  validateRequest(regenerateRecoveryCodesSchema),
  regenerateRecoveryCodes
);

router.post(
  '/forgot-password',
  requireDatabase,
  emailActionLimiter,
  validateRequest(forgotPasswordSchema),
  forgotPassword
);
router.post(
  '/reset-password',
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(resetPasswordSchema),
  resetPassword
);

export default router;
