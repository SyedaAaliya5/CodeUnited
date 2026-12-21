import { llmConfig } from '../config/llm.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Sends a prompt to the configured OpenAI-compatible LLM endpoint and returns
 * a parsed (and optionally Zod-validated) JSON object.
 *
 * All API credentials remain strictly server-side.
 *
 * @template T
 * @param {object} options
 * @param {string} options.systemPrompt
 * @param {string} options.userPrompt
 * @param {import('zod').ZodType<T>} [options.schema] - Optional Zod schema to validate the JSON output.
 * @param {number} [options.temperature=0.2]
 * @param {number} [options.maxTokens=2048]
 * @returns {Promise<{ data: T | Record<string, unknown>, model: string, usage: object | null }>}
 */
export async function generateStructuredJson({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.2,
  maxTokens = 2048,
}) {
  if (!llmConfig.isConfigured) {
    throw new ApiError(
      503,
      'AI service is not configured. Set LLM_API_KEY in server/.env to enable LLM requests.',
      null,
      'LLM_NOT_CONFIGURED'
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), llmConfig.timeoutMs);

  try {
    const response = await fetch(`${llmConfig.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${llmConfig.apiKey}`,
      },
      body: JSON.stringify({
        model: llmConfig.model,
        temperature,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `${systemPrompt}\n\nRespond strictly with a valid JSON object. Do not wrap output in markdown fences.`,
          },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new ApiError(
        502,
        `Upstream LLM request failed (${response.status}).`,
        errorBody ? [{ message: errorBody.slice(0, 300) }] : null,
        'LLM_UPSTREAM_ERROR'
      );
    }

    const payload = await response.json();
    const rawContent = payload?.choices?.[0]?.message?.content;

    if (typeof rawContent !== 'string' || !rawContent.trim()) {
      throw new ApiError(502, 'LLM returned an empty response.', null, 'LLM_EMPTY_RESPONSE');
    }

    let parsedJson;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      throw new ApiError(502, 'LLM response was not valid JSON.', null, 'LLM_INVALID_JSON');
    }

    if (schema) {
      const validation = schema.safeParse(parsedJson);
      if (!validation.success) {
        const issues = validation.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        throw new ApiError(
          502,
          'LLM structured response did not match the expected schema.',
          issues,
          'LLM_SCHEMA_MISMATCH'
        );
      }

      return {
        data: validation.data,
        model: payload?.model ?? llmConfig.model,
        usage: payload?.usage ?? null,
      };
    }

    return {
      data: parsedJson,
      model: payload?.model ?? llmConfig.model,
      usage: payload?.usage ?? null,
    };
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new ApiError(504, 'LLM request timed out.', null, 'LLM_TIMEOUT');
    }
    throw new ApiError(502, 'Failed to communicate with LLM provider.', null, 'LLM_NETWORK_ERROR');
  } finally {
    clearTimeout(timeoutId);
  }
}
