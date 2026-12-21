import { env } from './env.js';

export const llmConfig = Object.freeze({
  provider: env.llm.provider,
  baseUrl: env.llm.baseUrl,
  apiKey: env.llm.apiKey,
  model: env.llm.model,
  timeoutMs: env.llm.timeoutMs,
  isConfigured: env.llm.isConfigured,
});

export function getLlmStatus() {
  return {
    provider: llmConfig.provider,
    model: llmConfig.model,
    configured: llmConfig.isConfigured,
  };
}
