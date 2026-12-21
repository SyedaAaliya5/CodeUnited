import { Router } from 'express';
import {
  demoLogin,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  register,
  resendOtp,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js';
import {
  authGeneralLimiter,
  emailActionLimiter,
  loginLimiter,
  otpVerifyLimiter,
  registerLimiter,
  requireAuth,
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

router.post('/register', registerLimiter, validateRequest(registerSchema), register);
router.post('/verify-email', otpVerifyLimiter, validateRequest(verifyEmailSchema), verifyEmail);
router.post('/resend-otp', emailActionLimiter, validateRequest(resendOtpSchema), resendOtp);
router.post('/login', loginLimiter, validateRequest(loginSchema), login);
router.post('/demo', loginLimiter, demoLogin);
router.post('/logout', logout);
router.get('/me', requireAuth, getCurrentUser);
router.post(
  '/forgot-password',
  emailActionLimiter,
  validateRequest(forgotPasswordSchema),
  forgotPassword
);
router.post(
  '/reset-password',
  otpVerifyLimiter,
  validateRequest(resetPasswordSchema),
  resetPassword
);

export default router;
