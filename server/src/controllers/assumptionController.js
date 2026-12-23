import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { simulateAssumptionsWithLlm } from '../services/assumptionSimulator.js';
import { calculateProjectReadiness } from '../services/readinessService.js';
import { createHistoryEntry } from '../services/requirementClassifier.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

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

function syncReadiness(project, trigger = 'assumptions_updated') {
  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    trigger,
    generatedBy: 'indicative-evaluator',
  });
  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;
  project.markModified('readiness');
}

export const simulateProjectAssumptions = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);

  if (!project.originalRequest || !project.originalRequest.trim()) {
    throw new ApiError(
      400,
      'Add a client request before simulating assumptions.',
      null,
      'REQUEST_EMPTY'
    );
  }

  const simulated = await simulateAssumptionsWithLlm(project);
  project.assumptions = simulated;
  syncReadiness(project);
  await project.save();

  return sendSuccess(res, {
    message: `Identified and simulated ${simulated.length} hidden assumptions.`,
    data: { project: project.toJSON() },
  });
});

export const addProjectAssumption = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const body = req.body;

  const item = {
    id: `asmp-${crypto.randomUUID().slice(0, 8)}`,
    title: body.title,
    explanation: body.explanation,
    rationale: body.rationale,
    relatedRequirementId: '',
    relatedRequirementTitle: body.relatedRequirementTitle,
    confidenceLevel: body.confidenceLevel,
    confidenceScore: body.confidenceScore,
    riskLevel: body.riskLevel,
    status: 'pending',
    userNote: '',
    simulation: {
      ifCorrect: body.ifCorrect || 'Project proceeds along the assumed baseline without rework.',
      ifIncorrect: body.ifIncorrect || 'Scope, timeline, or architecture must be revisited with the client.',
      overallImpact: body.overallImpact || 'Verify with the client before committing to a fixed quote.',
      consequences: {
        cost: body.cost || 'To be estimated if assumption changes.',
        time: body.time || 'Potential schedule slip if uncovered late.',
        complexity: body.complexity || 'Depends on client clarification.',
        scope: body.scope || 'Boundary adjustment may be required.',
      },
    },
    updatedAt: new Date(),
  };

  project.assumptions.unshift(item);
  syncReadiness(project);
  await project.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Assumption added to simulator.',
    data: { project: project.toJSON(), assumption: item },
  });
});

export const updateProjectAssumption = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const target = (project.assumptions || []).find((a) => a.id === req.params.assumptionId);

  if (!target) {
    throw new ApiError(404, 'Assumption not found.', null, 'ASSUMPTION_NOT_FOUND');
  }

  const { status, title, explanation, riskLevel, userNote } = req.body;
  const actor = req.user?.name || 'User';

  if (title !== undefined) target.title = title;
  if (explanation !== undefined) target.explanation = explanation;
  if (riskLevel !== undefined) target.riskLevel = riskLevel;
  if (userNote !== undefined) target.userNote = userNote;
  if (status !== undefined) target.status = status;
  target.updatedAt = new Date();

  const statusText = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Updated';
  const entry = createHistoryEntry({
    requirementId: target.relatedRequirementId || target.id,
    requirementTitle: target.relatedRequirementTitle || target.title,
    action: 'assumption_updated',
    previousClassification: '',
    nextClassification: '',
    note:
      userNote ||
      `Assumption "${target.title}" marked as ${statusText} (${target.riskLevel} Risk).`,
    changedBy: actor,
  });

  project.classificationHistory = [entry, ...(project.classificationHistory || [])].slice(0, 100);
  syncReadiness(project);
  await project.save();

  return sendSuccess(res, {
    message: `Assumption marked as ${statusText}.`,
    data: { project: project.toJSON(), assumption: target },
  });
});
