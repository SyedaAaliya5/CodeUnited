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
  MONGODB_URI: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => val === '' || /^mongodb(\+srv)?:\/\//i.test(val),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  MONGODB_DB_NAME: z.string().trim().optional().default(''),
  MONGODB_MAX_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  MONGODB_MIN_POOL_SIZE: z.coerce.number().int().min(0).max(50).default(2),
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(5000),
  MONGODB_CONNECT_RETRIES: z.coerce.number().int().min(1).max(10).default(3),
  MONGODB_RETRY_DELAY_MS: z.coerce.number().int().min(200).max(30000).default(2000),
  JWT_SECRET: z.string().trim().min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().trim().default('1d'),
  JWT_REMEMBER_EXPIRES_IN: z.string().trim().default('30d'),
  COOKIE_SECURE: z.enum(['auto', 'true', 'false']).default('auto'),
  COOKIE_SAME_SITE: z.enum(['auto', 'strict', 'lax', 'none']).default('auto'),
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
  MSG91_AUTH_KEY: z.string().trim().optional().default(''),
  MSG91_TEMPLATE_ID: z.string().trim().optional().default(''),
  MSG91_SENDER_ID: z.string().trim().optional().default(''),
  MSG91_DEFAULT_COUNTRY_CODE: z.string().trim().default('91'),
  WHATSAPP_ACCESS_TOKEN: z.string().trim().optional().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().trim().optional().default(''),
  WHATSAPP_TEMPLATE_NAME: z.string().trim().optional().default(''),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().trim().default('en_US'),
  WHATSAPP_API_VERSION: z.string().trim().default('v21.0'),
  LLM_PROVIDER: z.string().trim().default('openai-compatible'),
  LLM_API_KEY: z.string().trim().optional().default(''),
  LLM_BASE_URL: z.string().trim().url().default('https://api.openai.com/v1'),
  LLM_MODEL: z.string().trim().default('gpt-4o-mini'),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  RAZORPAY_MODE: z.enum(['test', 'live']).default('test'),
  RAZORPAY_KEY_ID: z.string().trim().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().trim().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().trim().optional().default(''),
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

function isRealValue(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !/^(your[_\s-]|replace_with|yourgmail@gmail\.com|example@|changeme)/i.test(trimmed);
}

const smtpConfigured = Boolean(
  isRealValue(rawEnv.SMTP_HOST) && isRealValue(rawEnv.SMTP_USER) && isRealValue(rawEnv.SMTP_PASS)
);
const msg91Configured = Boolean(
  isRealValue(rawEnv.MSG91_AUTH_KEY) && isRealValue(rawEnv.MSG91_TEMPLATE_ID)
);
const whatsappConfigured = Boolean(
  isRealValue(rawEnv.WHATSAPP_ACCESS_TOKEN) &&
    isRealValue(rawEnv.WHATSAPP_PHONE_NUMBER_ID) &&
    isRealValue(rawEnv.WHATSAPP_TEMPLATE_NAME)
);

const cookieSameSite =
  rawEnv.COOKIE_SAME_SITE === 'auto'
    ? rawEnv.NODE_ENV === 'production'
      ? 'strict'
      : 'lax'
    : rawEnv.COOKIE_SAME_SITE;

const cookieSecure =
  rawEnv.COOKIE_SECURE === 'auto'
    ? rawEnv.NODE_ENV === 'production' || cookieSameSite === 'none'
    : rawEnv.COOKIE_SECURE === 'true';

if (cookieSameSite === 'none' && !cookieSecure) {
  console.error(
    'Invalid environment configuration:\n  - COOKIE_SECURE must be true when COOKIE_SAME_SITE=none.'
  );
  process.exit(1);
}

if (rawEnv.MONGODB_MIN_POOL_SIZE > rawEnv.MONGODB_MAX_POOL_SIZE) {
  console.error(
    'Invalid environment configuration:\n  - MONGODB_MIN_POOL_SIZE cannot exceed MONGODB_MAX_POOL_SIZE.'
  );
  process.exit(1);
}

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
  db: Object.freeze({
    uri: rawEnv.MONGODB_URI,
    dbName: rawEnv.MONGODB_DB_NAME || undefined,
    maxPoolSize: rawEnv.MONGODB_MAX_POOL_SIZE,
    minPoolSize: rawEnv.MONGODB_MIN_POOL_SIZE,
    serverSelectionTimeoutMS: rawEnv.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    connectRetries: rawEnv.MONGODB_CONNECT_RETRIES,
    retryDelayMs: rawEnv.MONGODB_RETRY_DELAY_MS,
  }),
  jwt: Object.freeze({
    secret: rawEnv.JWT_SECRET,
    expiresIn: rawEnv.JWT_EXPIRES_IN,
    rememberExpiresIn: rawEnv.JWT_REMEMBER_EXPIRES_IN,
  }),
  cookie: Object.freeze({
    secure: cookieSecure,
    sameSite: cookieSameSite,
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
  sms: Object.freeze({
    provider: 'msg91',
    authKey: rawEnv.MSG91_AUTH_KEY,
    templateId: rawEnv.MSG91_TEMPLATE_ID,
    senderId: rawEnv.MSG91_SENDER_ID,
    defaultCountryCode: rawEnv.MSG91_DEFAULT_COUNTRY_CODE.replace(/\D/g, '') || '91',
    isConfigured: msg91Configured,
  }),
  whatsapp: Object.freeze({
    provider: 'whatsapp-cloud-api',
    accessToken: rawEnv.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: rawEnv.WHATSAPP_PHONE_NUMBER_ID,
    templateName: rawEnv.WHATSAPP_TEMPLATE_NAME,
    templateLanguage: rawEnv.WHATSAPP_TEMPLATE_LANGUAGE,
    apiVersion: rawEnv.WHATSAPP_API_VERSION,
    isConfigured: whatsappConfigured,
  }),
  llm: Object.freeze({
    provider: rawEnv.LLM_PROVIDER,
    apiKey: rawEnv.LLM_API_KEY,
    baseUrl: rawEnv.LLM_BASE_URL.replace(/\/+$/, ''),
    model: rawEnv.LLM_MODEL,
    timeoutMs: rawEnv.LLM_TIMEOUT_MS,
    isConfigured: Boolean(rawEnv.LLM_API_KEY),
  }),
  razorpay: Object.freeze({
    mode: rawEnv.RAZORPAY_MODE,
    keyId: rawEnv.RAZORPAY_KEY_ID,
    keySecret: rawEnv.RAZORPAY_KEY_SECRET,
    webhookSecret: rawEnv.RAZORPAY_WEBHOOK_SECRET,
    isConfigured: Boolean(rawEnv.RAZORPAY_KEY_ID && rawEnv.RAZORPAY_KEY_SECRET),
    webhookConfigured: Boolean(rawEnv.RAZORPAY_WEBHOOK_SECRET),
  }),
});
