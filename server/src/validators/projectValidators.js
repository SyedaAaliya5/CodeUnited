import { z } from 'zod';
import {
  countWords,
  EXPECTED_TIMELINES,
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
} from '../models/Project.js';
import { sanitizePlainText } from '../utils/security.js';

export const MIN_REQUEST_WORDS = 10;
export const MAX_REQUEST_WORDS = 3000;
export const MAX_REQUEST_CHARS = 20000;
export const MAX_CONTEXT_CHARS = 2000;

/**
 * Strips non-printable ASCII control chars while preserving exact newlines,
 * punctuation, quotation marks, and the client's original wording.
 */
function preserveClientText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export const saveProjectSchema = z
  .object({
    mode: z.enum(['draft', 'submit']).default('submit'),
    name: z
      .string({ required_error: 'Project name is required.' })
      .transform(sanitizePlainText)
      .pipe(
        z
          .string()
          .min(2, 'Project name must be at least 2 characters.')
          .max(140, 'Project name cannot exceed 140 characters.')
      ),
    clientName: z
      .string()
      .optional()
      .default('')
      .transform(sanitizePlainText)
      .pipe(z.string().max(100, 'Client name cannot exceed 100 characters.')),
    originalRequest: z
      .string()
      .optional()
      .default('')
      .transform(preserveClientText)
      .pipe(
        z.string().max(MAX_REQUEST_CHARS, `Client request cannot exceed ${MAX_REQUEST_CHARS} characters.`)
      ),
    category: z.enum([...PROJECT_CATEGORIES, '']).optional().default(''),
    projectType: z.enum(PROJECT_TYPES).optional().default('Not Decided'),
    expectedTimeline: z.enum(EXPECTED_TIMELINES).optional().default('Not Decided'),
    additionalContext: z
      .string()
      .optional()
      .default('')
      .transform(preserveClientText)
      .pipe(
        z
          .string()
          .max(MAX_CONTEXT_CHARS, `Additional context cannot exceed ${MAX_CONTEXT_CHARS} characters.`)
      ),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(100)
      .optional(),
  })
  .superRefine((data, ctx) => {
    const words = countWords(data.originalRequest);

    if (words > MAX_REQUEST_WORDS) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['originalRequest'],
        message: `Client request cannot exceed ${MAX_REQUEST_WORDS} words (currently ${words}).`,
      });
    }

    if (data.mode === 'submit') {
      if (!data.originalRequest) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['originalRequest'],
          message: "Please paste your client's original request before submitting.",
        });
      } else if (words < MIN_REQUEST_WORDS) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['originalRequest'],
          message: `Please enter at least ${MIN_REQUEST_WORDS} words so your request has enough context (currently ${words}).`,
        });
      }
    }
  });
