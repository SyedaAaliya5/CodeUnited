import { z } from 'zod';
import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import {
  calculateProjectReadiness,
  evaluateReadinessWithNarrative,
  VALIDATION_CHECKLIST_DEFS,
} from '../services/readinessService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const VALID_KEYS = new Set(VALIDATION_CHECKLIST_DEFS.map((d) => d.key));

export const toggleChecklistSchema = z.object({
  completed: z.boolean({ required_error: 'Completed state is required.' }),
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
  project.markModified('readiness');
  await project.save();
  return project.toJSON();
}

export const evaluateProjectReadiness = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);

  const readiness = await evaluateReadinessWithNarrative(project, {
    previousReadiness: project.readiness || null,
    trigger: 'manual_evaluation',
  });

  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;

  const serialized = await persistProject(project);

  return sendSuccess(res, {
    message: 'Project readiness score recalculated from live project data.',
    data: { project: serialized, readiness },
  });
});

export const toggleReadinessChecklistItem = asyncHandler(async (req, res) => {
  const { itemKey } = req.params;
  if (!VALID_KEYS.has(itemKey)) {
    throw new ApiError(400, 'Invalid validation checklist item.', null, 'INVALID_CHECKLIST_KEY');
  }

  const project = await loadScopedProject(req);

  const manualChecklist = {};
  for (const item of project.readiness?.checklist || []) {
    manualChecklist[item.key] = Boolean(item.manualChecked);
  }
  manualChecklist[itemKey] = req.body.completed;

  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    manualChecklist,
    trigger: 'checklist_updated',
    generatedBy: 'indicative-evaluator',
  });

  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;

  const serialized = await persistProject(project);

  return sendSuccess(res, {
    message: req.body.completed
      ? 'Validation item marked complete and readiness updated.'
      : 'Validation item reopened and readiness updated.',
    data: { project: serialized, readiness },
  });
});
