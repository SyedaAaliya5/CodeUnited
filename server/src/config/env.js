import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always load server/.env relative to this file so scripts work from any cwd
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const booleanString = z
  .union([z.boolean(), z.string()])
  .optional()
  .default('false')
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    return ['true', '1', 'yes'].includes(val.trim().toLowerCase());
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z
    .string()
    .trim()
    .default('/api/v1')
    .transform((val) => (val.startsWith('/') ? val.replace(/\/+$/, '') : `/${val.replace(/\/+$/, '')}`)),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  APP_CLIENT_URL: z.string().trim().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().trim().optional().default(''),
  JWT_SECRET: z.string().trim().min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().trim().default('1d'),
  JWT_REMEMBER_EXPIRES_IN: z.string().trim().default('30d'),
  OTP_EXPIRES_MINUTES: z.coerce.number().int().positive().max(60).default(10),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().min(15).max(600).default(60),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(10).default(5),
  RESET_TOKEN_EXPIRES_MINUTES: z.coerce.number().int().positive().max(120).default(15),
  SMTP_HOST: z.string().trim().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanString,
  SMTP_USER: z.string().trim().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().trim().email().default('no-reply@briefready.ai'),
  EMAIL_FROM_NAME: z.string().trim().default('BriefReady AI'),
  LLM_PROVIDER: z.string().trim().default('openai-compatible'),
  LLM_API_KEY: z.string().trim().optional().default(''),
  LLM_BASE_URL: z.string().trim().url().default('https://api.openai.com/v1'),
  LLM_MODEL: z.string().trim().default('gpt-4o-mini'),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

const rawEnv = parsed.data;

if (rawEnv.NODE_ENV === 'production' && rawEnv.JWT_SECRET.length < 32) {
  console.error('Invalid environment configuration:\n  - JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

const smtpConfigured = Boolean(rawEnv.SMTP_HOST && rawEnv.SMTP_USER && rawEnv.SMTP_PASS);

export const env = Object.freeze({
  nodeEnv: rawEnv.NODE_ENV,
  isProduction: rawEnv.NODE_ENV === 'production',
  isDevelopment: rawEnv.NODE_ENV === 'development',
  isTest: rawEnv.NODE_ENV === 'test',
  port: rawEnv.PORT,
  apiPrefix: rawEnv.API_PREFIX,
  clientOrigins: rawEnv.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  appClientUrl: rawEnv.APP_CLIENT_URL.replace(/\/+$/, ''),
  mongodbUri: rawEnv.MONGODB_URI,
  jwt: Object.freeze({
    secret: rawEnv.JWT_SECRET,
    expiresIn: rawEnv.JWT_EXPIRES_IN,
    rememberExpiresIn: rawEnv.JWT_REMEMBER_EXPIRES_IN,
  }),
  auth: Object.freeze({
    otpExpiresMinutes: rawEnv.OTP_EXPIRES_MINUTES,
    otpResendCooldownSeconds: rawEnv.OTP_RESEND_COOLDOWN_SECONDS,
    otpMaxAttempts: rawEnv.OTP_MAX_ATTEMPTS,
    resetTokenExpiresMinutes: rawEnv.RESET_TOKEN_EXPIRES_MINUTES,
  }),
  email: Object.freeze({
    host: rawEnv.SMTP_HOST,
    port: rawEnv.SMTP_PORT,
    secure: rawEnv.SMTP_SECURE,
    user: rawEnv.SMTP_USER,
    pass: rawEnv.SMTP_PASS,
    fromAddress: rawEnv.EMAIL_FROM,
    fromName: rawEnv.EMAIL_FROM_NAME,
    isConfigured: smtpConfigured,
  }),
  llm: Object.freeze({
    provider: rawEnv.LLM_PROVIDER,
    apiKey: rawEnv.LLM_API_KEY,
    baseUrl: rawEnv.LLM_BASE_URL.replace(/\/+$/, ''),
    model: rawEnv.LLM_MODEL,
    timeoutMs: rawEnv.LLM_TIMEOUT_MS,
    isConfigured: Boolean(rawEnv.LLM_API_KEY),
  }),
});
