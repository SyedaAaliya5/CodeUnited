import { z } from 'zod';
import {
  CONFIDENCE_LEVELS,
  REQUIREMENT_CLASSIFICATIONS,
} from '../models/Project.js';
import { sanitizePlainText } from '../utils/security.js';

function cleanNote(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export const createRequirementSchema = z.object({
  title: z
    .string({ required_error: 'Requirement title is required.' })
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(3, 'Title must be at least 3 characters.')
        .max(160, 'Title cannot exceed 160 characters.')
    ),
  description: z
    .string()
    .optional()
    .default('')
    .transform(cleanNote)
    .pipe(z.string().max(600, 'Description cannot exceed 600 characters.')),
  classification: z.enum(REQUIREMENT_CLASSIFICATIONS, {
    errorMap: () => ({
      message: 'Classification must be Confirmed, Unclear, or Missing.',
    }),
  }),
  evidenceQuote: z
    .string()
    .optional()
    .default('')
    .transform(cleanNote)
    .pipe(z.string().max(1000, 'Supporting evidence cannot exceed 1,000 characters.')),
  source: z
    .string()
    .optional()
    .default('Manual Entry')
    .transform(sanitizePlainText)
    .pipe(z.string().max(100)),
  confidenceLevel: z.enum(CONFIDENCE_LEVELS).optional().default('Medium'),
  confidenceScore: z.coerce.number().min(0).max(100).optional().default(70),
  priority: z.enum(['High', 'Medium', 'Low']).optional().default('Medium'),
});

export const updateRequirementSchema = z
  .object({
    classification: z.enum(REQUIREMENT_CLASSIFICATIONS).optional(),
    evidenceQuote: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : cleanNote(v)))
      .pipe(z.string().max(1000).optional()),
    description: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : cleanNote(v)))
      .pipe(z.string().max(600).optional()),
    note: z
      .string()
      .optional()
      .default('')
      .transform(cleanNote)
      .pipe(z.string().max(500, 'Change note cannot exceed 500 characters.')),
    confidenceLevel: z.enum(CONFIDENCE_LEVELS).optional(),
    confidenceScore: z.coerce.number().min(0).max(100).optional(),
  })
  .refine(
    (data) =>
      data.classification !== undefined ||
      data.evidenceQuote !== undefined ||
      data.description !== undefined ||
      data.confidenceLevel !== undefined,
    { message: 'Provide at least one field to update.' }
  );

export const resolveRequirementSchema = z.object({
  resolved: z.boolean({ required_error: 'Resolved status is required.' }),
  resolutionNote: z
    .string()
    .optional()
    .default('')
    .transform(cleanNote)
    .pipe(z.string().max(600, 'Resolution note cannot exceed 600 characters.')),
  promoteToConfirmed: z.boolean().optional().default(false),
});
