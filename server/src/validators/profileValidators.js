import { z } from 'zod';
import {
  EXPERIENCE_LEVELS,
  PROFICIENCY_LEVELS,
  PROJECT_TYPES,
} from '../models/UserProfile.js';
import { sanitizePlainText } from '../utils/security.js';

const sanitizedShortText = (label, min, max) =>
  z
    .string({ required_error: `${label} is required.` })
    .transform(sanitizePlainText)
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters.`)
        .max(max, `${label} cannot exceed ${max} characters.`)
    );

const skillItemSchema = z.object({
  name: sanitizedShortText('Skill name', 1, 60),
  category: z
    .string()
    .optional()
    .default('Custom')
    .transform((v) => sanitizePlainText(v) || 'Custom')
    .pipe(z.string().max(40)),
  proficiency: z.enum(PROFICIENCY_LEVELS, {
    errorMap: () => ({
      message: 'Please select a proficiency level for every selected skill.',
    }),
  }),
  isCustom: z.boolean().optional().default(false),
});

const toolItemSchema = z.object({
  name: sanitizedShortText('Tool name', 1, 60),
  isCustom: z.boolean().optional().default(false),
});

function dedupeByName(items) {
  const seen = new Set();
  const output = [];
  for (const item of items) {
    const key = item.name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      output.push(item);
    }
  }
  return output;
}

function dedupeStrings(items) {
  const seen = new Set();
  const output = [];
  for (const raw of items) {
    const cleaned = sanitizePlainText(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      output.push(cleaned);
    }
  }
  return output;
}

export const upsertProfileSchema = z.object({
  name: sanitizedShortText('Full name', 2, 100),
  skills: z
    .array(skillItemSchema, { required_error: 'Please select at least one skill.' })
    .min(1, 'Please select at least one skill.')
    .max(50, 'You can select up to 50 skills.')
    .transform(dedupeByName),
  tools: z
    .array(toolItemSchema)
    .max(40, 'You can select up to 40 tools.')
    .optional()
    .default([])
    .transform(dedupeByName),
  experienceLevel: z.enum(EXPERIENCE_LEVELS, {
    errorMap: () => ({ message: 'Please select your experience level.' }),
  }),
  bio: z
    .string()
    .optional()
    .default('')
    .transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/[<>]/g, '').trim())
    .pipe(z.string().max(500, 'Introduction cannot exceed 500 characters.')),
  interests: z
    .array(z.string().max(50, 'Each interest must be 50 characters or fewer.'))
    .max(15, 'You can add up to 15 areas of interest.')
    .optional()
    .default([])
    .transform(dedupeStrings),
  preferredProjectType: z
    .enum([...PROJECT_TYPES, ''])
    .optional()
    .default(''),
});
