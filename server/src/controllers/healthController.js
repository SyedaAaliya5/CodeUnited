import { getDatabaseStatus } from '../config/db.js';
import { getEmailStatus } from '../config/email.js';
import { env } from '../config/env.js';
import { getLlmStatus } from '../config/llm.js';
import { getOtpChannelStatus } from '../services/otpDeliveryService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export function getHealth(_req, res) {
  return sendSuccess(res, {
    message: 'BriefReady AI API is running.',
    data: {
      service: 'briefready-ai-api',
      status: 'ok',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      dependencies: {
        database: getDatabaseStatus(),
        email: getEmailStatus(),
        otpChannels: getOtpChannelStatus(),
        llm: getLlmStatus(),
      },
    },
  });
}
