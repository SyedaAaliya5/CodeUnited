import { z } from 'zod';
import {
  ASSUMPTION_RISK_LEVELS,
  ASSUMPTION_STATUSES,
  CONFIDENCE_LEVELS,
} from '../models/Project.js';
import { sanitizePlainText } from '../utils/security.js';

function cleanText(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export const updateAssumptionSchema = z
  .object({
    status: z.enum(ASSUMPTION_STATUSES).optional(),
    title: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
      .pipe(z.string().min(3).max(160).optional()),
    explanation: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : cleanText(v)))
      .pipe(z.string().max(800).optional()),
    riskLevel: z.enum(ASSUMPTION_RISK_LEVELS).optional(),
    userNote: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : cleanText(v)))
      .pipe(z.string().max(600).optional()),
  })
  .refine(
    (data) =>
      data.status !== undefined ||
      data.title !== undefined ||
      data.explanation !== undefined ||
      data.riskLevel !== undefined ||
      data.userNote !== undefined,
    { message: 'Provide at least one assumption field to update.' }
  );

export const createAssumptionSchema = z.object({
  title: z
    .string({ required_error: 'Assumption title is required.' })
    .transform(sanitizePlainText)
    .pipe(z.string().min(3, 'Title must be at least 3 characters.').max(160)),
  explanation: z
    .string({ required_error: 'Detailed explanation is required.' })
    .transform(cleanText)
    .pipe(z.string().min(6, 'Explanation must be at least 6 characters.').max(800)),
  rationale: z
    .string()
    .optional()
    .default('Manually identified during scoping review.')
    .transform(cleanText)
    .pipe(z.string().max(600)),
  relatedRequirementTitle: z
    .string()
    .optional()
    .default('')
    .transform(sanitizePlainText)
    .pipe(z.string().max(160)),
  riskLevel: z.enum(ASSUMPTION_RISK_LEVELS).optional().default('Medium'),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS).optional().default('Medium'),
  confidenceScore: z.coerce.number().min(0).max(100).optional().default(70),
  ifCorrect: z.string().optional().default('').transform(cleanText).pipe(z.string().max(600)),
  ifIncorrect: z.string().optional().default('').transform(cleanText).pipe(z.string().max(600)),
  overallImpact: z.string().optional().default('').transform(cleanText).pipe(z.string().max(600)),
  cost: z.string().optional().default('').transform(cleanText).pipe(z.string().max(300)),
  time: z.string().optional().default('').transform(cleanText).pipe(z.string().max(300)),
  complexity: z.string().optional().default('').transform(cleanText).pipe(z.string().max(300)),
  scope: z.string().optional().default('').transform(cleanText).pipe(z.string().max(300)),
});
