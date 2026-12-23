import { z } from 'zod';
import { sanitizePlainText } from '../utils/security.js';

const emailSchema = z
  .string({ required_error: 'Email address is required.' })
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address.')
  .max(254, 'Email address is too long.');

export const strongPasswordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/\d/, 'Password must include at least one number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.');

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Full name is required.' })
      .transform(sanitizePlainText)
      .pipe(
        z
          .string()
          .min(2, 'Full name must be at least 2 characters.')
          .max(100, 'Full name cannot exceed 100 characters.')
      ),
    email: emailSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string({ required_error: 'Please confirm your password.' }),
    termsAccepted: z
      .boolean({ required_error: 'You must accept the Terms and Privacy Policy.' })
      .refine((val) => val === true, {
        message: 'You must accept the Terms and Privacy Policy to continue.',
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const verifyEmailSchema = z.object({
  email: emailSchema,
  otp: z
    .string({ required_error: 'Verification code is required.' })
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be exactly 6 digits.'),
});

export const otpChannelSchema = z.enum(['email', 'sms', 'whatsapp']).default('email');

export const resendOtpSchema = z
  .object({
    email: emailSchema,
    channel: otpChannelSchema,
    mobile: z
      .string()
      .trim()
      .max(20, 'Mobile number is too long.')
      .optional()
      .default(''),
  })
  .superRefine((data, ctx) => {
    if (data.channel === 'sms' || data.channel === 'whatsapp') {
      const digits = (data.mobile || '').replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mobile'],
          message: 'Please enter a valid mobile number (10–15 digits, including country code).',
        });
      }
    }
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password is required.')
    .max(128, 'Password cannot exceed 128 characters.'),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z
      .string({ required_error: 'Reset token is required.' })
      .trim()
      .min(32, 'Reset token is invalid.')
      .max(256, 'Reset token is invalid.'),
    password: strongPasswordSchema,
    confirmPassword: z.string({ required_error: 'Please confirm your new password.' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });
