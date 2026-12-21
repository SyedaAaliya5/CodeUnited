import { Router } from 'express';
import {
  changePassword,
  changePasswordSchema,
  demoLogin,
  forgotPassword,
  getCurrentUser,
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
  demoLoginLimiter,
  emailActionLimiter,
  loginLimiter,
  otpVerifyLimiter,
  registerLimiter,
  requireAuth,
  requireDatabase,
  requireNonDemo,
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

router.post('/register', requireDatabase, registerLimiter, validateRequest(registerSchema), register);
router.post('/verify-email', requireDatabase, otpVerifyLimiter, validateRequest(verifyEmailSchema), verifyEmail);
router.post('/resend-otp', requireDatabase, emailActionLimiter, validateRequest(resendOtpSchema), resendOtp);
router.post('/login', requireDatabase, loginLimiter, validateRequest(loginSchema), login);
router.post(
  '/login/2fa',
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(verifyTwoFactorLoginSchema),
  verifyTwoFactorLogin
);
router.post('/demo', demoLoginLimiter, demoLogin);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);

// Session management
router.get('/sessions', requireAuth, listSessions);
router.post('/sessions/revoke-all', requireAuth, revokeAllSessions);
router.post(
  '/change-password',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  validateRequest(changePasswordSchema),
  changePassword
);

// Two-factor authentication (TOTP) — registered non-demo users only
router.get('/2fa/status', requireAuth, requireNonDemo, requireDatabase, getTwoFactorStatus);
router.post(
  '/2fa/setup',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  validateRequest(setupTwoFactorSchema),
  setupTwoFactor
);
router.post(
  '/2fa/verify-setup',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(verifySetupTwoFactorSchema),
  verifyTwoFactorSetup
);
router.post(
  '/2fa/disable',
  requireAuth,
  requireNonDemo,
  requireDatabase,
  otpVerifyLimiter,
  validateRequest(disableTwoFactorSchema),
  disableTwoFactor
);
router.post(
  '/2fa/recovery-codes/regenerate',
  requireAuth,
  requireNonDemo,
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
