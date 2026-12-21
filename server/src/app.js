import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import apiRouter from './routes/index.js';

const app = express();

// Trust first proxy when deployed behind a reverse proxy (rate limiting + secure cookies)
if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Security & HTTP middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (!env.isTest) {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Root metadata endpoint
app.get('/', (_req, res) => {
  res.json({
    name: 'BriefReady AI API',
    tagline: 'From Vague Requests to Perfect Project Plans',
    health: `${env.apiPrefix}/health`,
  });
});

// Versioned API routes
app.use(env.apiPrefix, apiRouter);

// Error handling
app.use(notFound);
app.use(errorHandler);

export default app;
