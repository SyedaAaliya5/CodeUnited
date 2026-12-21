import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import {
  csrfOriginGuard,
  enforceHttpsInProduction,
  errorHandler,
  generalApiLimiter,
  notFound,
  preventNoSqlInjection,
  redactUrlForLogs,
} from './middleware/index.js';
import apiRouter from './routes/index.js';

const app = express();

// Hide framework signature header
app.disable('x-powered-by');

// Trust first proxy when deployed behind a reverse proxy (rate limiting + secure cookies)
if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Enforce HTTPS in production deployments
app.use(enforceHttpsInProduction);

// Security headers via Helmet with strict CSP, HSTS (prod), frame-ancestors, and Referrer-Policy
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", ...env.clientOrigins],
        upgradeInsecureRequests: env.isProduction ? [] : null,
      },
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: env.isProduction
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
);

// Additional defense-in-depth browser permissions header
app.use((_req, res, next) => {
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  next();
});

app.use(cors(corsOptions));
app.use(cookieParser());
app.use(
  express.json({
    limit: '1mb',
    verify(req, _res, buf) {
      if (req.originalUrl?.includes('/billing/webhook')) {
        req.rawBody = buf.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Reject NoSQL operators and prototype-pollution keys across body, query, and params
app.use(preventNoSqlInjection);

// Defense-in-depth CSRF origin verification for cookie-authenticated mutations
app.use(csrfOriginGuard);

// Redact sensitive query params (`token`, `otp`, `password`, `email`) from request logs
morgan.token('safe-url', (req) => redactUrlForLogs(req.originalUrl || req.url));
if (!env.isTest) {
  app.use(
    morgan(
      env.isProduction
        ? ':remote-addr - [:date[clf]] ":method :safe-url HTTP/:http-version" :status :res[content-length] ":referrer"'
        : ':method :safe-url :status :response-time ms - :res[content-length]'
    )
  );
}

// Root metadata endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'BriefReady AI API',
    tagline: 'From Vague Requests to Perfect Project Plans',
    health: `${env.apiPrefix}/health`,
  });
});

// Rate-limited versioned API routes
app.use(env.apiPrefix, generalApiLimiter, apiRouter);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
