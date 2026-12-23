import { z } from 'zod';
import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import {
  buildFinalReport,
  generateFinalReportWithNarrative,
} from '../services/finalReportService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateSafeLogoValue } from '../utils/fileValidation.js';
import { sanitizePlainText } from '../utils/security.js';

function cleanText(val) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export const generateReportSchema = z.object({
  preserveEdits: z.boolean().optional().default(true),
});

export const updateReportSchema = z.object({
  title: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
    .pipe(z.string().min(2).max(160).optional()),
  companyName: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
    .pipe(z.string().max(120).optional()),
  clientName: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : sanitizePlainText(v)))
    .pipe(z.string().max(120).optional()),
  reportDate: z
    .string()
    .optional()
    .refine((v) => v === undefined || v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), {
      message: 'Report date must be in YYYY-MM-DD format.',
    }),
  logoDataUrl: z
    .string()
    .optional()
    .superRefine((v, ctx) => {
      const result = validateSafeLogoValue(v);
      if (!result.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: result.message,
        });
      }
    }),
  includedSections: z.record(z.boolean()).optional(),
  editedSections: z
    .object({
      executiveSummary: z.string().max(2500).transform(cleanText).optional(),
      customNotes: z.string().max(2500).transform(cleanText).optional(),
      nextStepsNote: z.string().max(1200).transform(cleanText).optional(),
    })
    .optional(),
});

function assertDatabaseConnected() {
  if (!getDatabaseStatus().isConnected) {
    throw new ApiError(
      503,
      'Database connection is not available. Configure MONGODB_URI in server/.env and ensure MongoDB is running.',
      null,
      'DB_UNAVAILABLE'
    );
  }
}

async function loadScopedProject(req) {
  assertDatabaseConnected();
  const project = await Project.findOne({ _id: req.params.id, user: req.auth.userId });
  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }
  return project;
}

async function persistProject(project) {
  project.markModified('finalReport');
  await project.save();
  return project.toJSON();
}

export const generateFinalReport = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const preserveEdits = req.body?.preserveEdits !== false;

  const finalReport = await generateFinalReportWithNarrative(project, {
    existingReport: project.finalReport || null,
    preserveEdits,
  });

  project.finalReport = finalReport;
  project.briefSaved = true;

  const serialized = await persistProject(project);

  return sendSuccess(res, {
    message: preserveEdits
      ? 'Final project report refreshed from latest module data (edits preserved).'
      : 'Final project report generated.',
    data: { project: serialized, finalReport },
  });
});

export const updateFinalReport = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);

  const finalReport = buildFinalReport(project, {
    existingReport: project.finalReport || null,
    overrides: req.body || {},
    preserveEdits: true,
    generatedBy: project.finalReport?.generatedBy || 'indicative-compiler',
  });

  project.finalReport = finalReport;
  project.briefSaved = true;

  const serialized = await persistProject(project);

  return sendSuccess(res, {
    message: 'Report customizations saved.',
    data: { project: serialized, finalReport },
  });
});
