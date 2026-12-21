import mongoose from 'mongoose';
import { env } from './env.js';

const CONNECTION_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;
let connectPromise = null;
let reconnectTimer = null;
let manualDisconnect = false;
let lastConnectedAt = null;
let lastDisconnectedAt = null;
let lastErrorCode = null;
let reconnectAttempt = 0;

/**
 * Redacts any credentials or query parameters embedded in MongoDB URIs
 * so logs and errors never leak usernames, passwords, or cluster tokens.
 */
export function sanitizeMongoErrorMessage(message) {
  if (typeof message !== 'string') return 'Database connection error.';
  return message
    .replace(/mongodb(\+srv)?:\/\/[^/\s]+/gi, 'mongodb$1://***:***@<host>')
    .replace(/password=[^&\s]+/gi, 'password=***')
    .trim();
}

function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect() {
  if (manualDisconnect || !env.mongodbUri || reconnectTimer) {
    return;
  }

  reconnectAttempt += 1;
  const delay = Math.min(env.db.retryDelayMs * Math.pow(2, reconnectAttempt - 1), 30000);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (!manualDisconnect && mongoose.connection.readyState === 0) {
      connectDatabase({ retries: 1 }).catch(() => {
        // Error is already logged safely inside connectDatabase
      });
    }
  }, delay);
  reconnectTimer.unref?.();
}

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    lastConnectedAt = new Date().toISOString();
    lastErrorCode = null;
    reconnectAttempt = 0;
    clearReconnectTimer();
    console.info('[db] MongoDB connected.');
  });

  mongoose.connection.on('reconnected', () => {
    lastConnectedAt = new Date().toISOString();
    lastErrorCode = null;
    reconnectAttempt = 0;
    clearReconnectTimer();
    console.info('[db] MongoDB reconnected.');
  });

  mongoose.connection.on('error', (err) => {
    lastErrorCode = err?.code || err?.name || 'DB_ERROR';
    console.error('[db] MongoDB connection error:', sanitizeMongoErrorMessage(err?.message));
  });

  mongoose.connection.on('disconnected', () => {
    lastDisconnectedAt = new Date().toISOString();
    console.warn('[db] MongoDB disconnected.');
    if (!manualDisconnect && env.mongodbUri) {
      scheduleReconnect();
    }
  });
}

function isLocalMongoUri(uri = '') {
  return /^mongodb:\/\/(127\.0\.0\.1|localhost|\[\:\:1\])(:|\/|$)/i.test(uri.trim());
}

function buildConnectionOptions(uri = env.mongodbUri) {
  const options = {
    serverSelectionTimeoutMS: env.db.serverSelectionTimeoutMS,
    socketTimeoutMS: 45000,
    maxPoolSize: env.db.maxPoolSize,
    minPoolSize: env.db.minPoolSize,
    maxIdleTimeMS: 30000,
    heartbeatFrequencyMS: 10000,
    retryWrites: true,
    autoIndex: !env.isProduction,
  };

  // Enforce TLS for remote MongoDB connections in production (mongodb+srv enables TLS by default)
  if (env.isProduction && !isLocalMongoUri(uri) && !/^mongodb\+srv:\/\//i.test(uri)) {
    options.tls = true;
  }

  if (env.db.dbName) {
    options.dbName = env.db.dbName;
  }

  return options;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns safe database status metadata without exposing credentials, URI, or host.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const isConnected = readyState === 1;
  return {
    configured: Boolean(env.mongodbUri),
    state: CONNECTION_STATES[readyState] ?? 'unknown',
    isConnected,
    pool: {
      maxPoolSize: env.db.maxPoolSize,
      minPoolSize: env.db.minPoolSize,
    },
    ...(env.db.dbName ? { dbName: env.db.dbName } : {}),
    ...(lastConnectedAt ? { lastConnectedAt } : {}),
    ...(lastDisconnectedAt ? { lastDisconnectedAt } : {}),
    ...(lastErrorCode ? { lastErrorCode } : {}),
    reconnectScheduled: Boolean(reconnectTimer),
  };
}

/**
 * Single-flight MongoDB connector with connection pooling, bounded retries,
 * safe error logging, and duplicate-connection prevention.
 */
export async function connectDatabase({ uri = env.mongodbUri, retries = env.db.connectRetries } = {}) {
  if (!uri) {
    console.warn(
      '[db] MONGODB_URI is not set. Real authentication routes will return 503 DB_UNAVAILABLE until configured; Demo Mode remains available.'
    );
    return false;
  }

  // Already connected — reuse existing pooled connection
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  // Connection already in progress — share the same promise
  if (connectPromise) {
    return connectPromise;
  }

  manualDisconnect = false;
  clearReconnectTimer();
  mongoose.set('strictQuery', true);
  registerConnectionListeners();

  const totalAttempts = Math.max(1, Number(retries) || 1);

  connectPromise = (async () => {
    let lastError = null;

    for (let attempt = 1; attempt <= totalAttempts; attempt += 1) {
      try {
        await mongoose.connect(uri, buildConnectionOptions(uri));
        return true;
      } catch (err) {
        lastError = err;
        lastErrorCode = err?.code || err?.name || 'DB_CONNECT_ERROR';
        console.error(
          `[db] Connection attempt ${attempt}/${totalAttempts} failed: ${sanitizeMongoErrorMessage(err?.message)}`
        );

        if (attempt < totalAttempts) {
          const backoffMs = Math.min(env.db.retryDelayMs * attempt, 10000);
          await wait(backoffMs);
        }
      }
    }

    if (env.isProduction) {
      throw new Error(
        `Unable to connect to MongoDB after ${totalAttempts} attempts (${lastErrorCode || 'DB_CONNECT_ERROR'}).`
      );
    }

    scheduleReconnect();
    return false;
  })();

  try {
    return await connectPromise;
  } finally {
    connectPromise = null;
  }
}

/**
 * Waits up to `timeoutMs` for MongoDB to become connected (readyState === 1).
 */
export async function waitForDatabase(timeoutMs = env.db.serverSelectionTimeoutMS) {
  if (mongoose.connection.readyState === 1) return true;
  if (!env.mongodbUri) return false;

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve(false);
    }, timeoutMs);

    const onConnected = () => {
      cleanup();
      resolve(true);
    };

    const cleanup = () => {
      clearTimeout(timer);
      mongoose.connection.off('connected', onConnected);
      mongoose.connection.off('reconnected', onConnected);
    };

    mongoose.connection.once('connected', onConnected);
    mongoose.connection.once('reconnected', onConnected);
  });
}

export async function disconnectDatabase() {
  manualDisconnect = true;
  clearReconnectTimer();
  connectPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
