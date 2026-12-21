import nodemailer from 'nodemailer';
import { env } from './env.js';

let cachedTransporter = null;

export function getEmailStatus() {
  return {
    configured: env.email.isConfigured,
    host: env.email.host || null,
  };
}

export function getMailTransporter() {
  if (!env.email.isConfigured) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }

  return cachedTransporter;
}
