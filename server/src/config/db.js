import mongoose from 'mongoose';
import { env } from './env.js';

const CONNECTION_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    configured: Boolean(env.mongodbUri),
    state: CONNECTION_STATES[readyState] ?? 'unknown',
    isConnected: readyState === 1,
  };
}

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn('[db] MONGODB_URI is not set. Server started without a database connection.');
    return false;
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    console.info('[db] MongoDB connected.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected.');
  });

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (err) {
    console.error(`[db] Failed to connect to MongoDB: ${err.message}`);
    if (env.isProduction) {
      throw err;
    }
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
