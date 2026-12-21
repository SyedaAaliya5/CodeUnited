import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../services/roadmapService.js';
import { sanitizePlainText } from '../utils/security.js';

function cleanText(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

const isoDateOptional = z
  .string()
  .optional()
  .default('')
  .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: 'Deadline must be in YYYY-MM-DD format.',
  });

export const generateRoadmapSchema = z.object({
  preserveManualEdits: z.boolean().optional().default(true),
});

export const createTaskSchema = z.object({
  phaseId: z.string({ required_error: 'Phase is required.' }).trim().min(1),
  title: z
    .string({ required_error: 'Task title is required.' })
    .transform(sanitizePlainText)
    .pipe(z.string().min(2, 'Task title must be at least 2 characters.').max(160)),
  description: z
    .string()
    .optional()
    .default('')
    .transform(cleanText)
    .pipe(z.string().max(500)),
  assignee: z
    .string()
    .optional()
    .default('Unassigned')
    .transform(sanitizePlainText)
    .pipe(z.string().max(80)),
  deadline: isoDateOptional,
  status: z.enum(TASK_STATUSES).optional().default('Not Started'),
  priority: z.enum(TASK_PRIORITIES).optional().default('Medium'),
  estimatedHours: z.coerce.number().min(1).max(200).optional().default(4),
});

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
      .pipe(z.string().min(2).max(160).optional()),
    description: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : cleanText(v)))
      .pipe(z.string().max(500).optional()),
    assignee: z
      .string()
      .optional()
      .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
      .pipe(z.string().max(80).optional()),
    deadline: z
      .string()
      .optional()
      .refine((v) => v === undefined || v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), {
        message: 'Deadline must be in YYYY-MM-DD format.',
      }),
    status: z.enum(TASK_STATUSES).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    estimatedHours: z.coerce.number().min(1).max(200).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Provide at least one task field to update.',
  });
