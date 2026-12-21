import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import {
  Project,
  recalculateReadinessFromRequirements,
} from '../models/Project.js';
import {
  simulateAssumptionsWithLlm,
  simulateDeterministicAssumptions,
} from '../services/assumptionSimulator.js';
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
  if (req.auth.isDemo) {
    const project = req.demoSession.projects.find((p) => p.id === req.params.id);
    if (!project) {
      throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
    }
    if (!Array.isArray(project.assumptions)) project.assumptions = [];
    if (!Array.isArray(project.classificationHistory)) project.classificationHistory = [];
    return { project, isDemo: true };
  }

  assertDatabaseConnected();
  const project = await Project.findOne({ _id: req.params.id, user: req.auth.userId });
  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }
  return { project, isDemo: false };
}

function syncReadiness(project, isDemo = false, trigger = 'assumptions_updated') {
  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    trigger,
    generatedBy: isDemo ? 'demo-evaluator' : 'indicative-evaluator',
  });
  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;
  if (!isDemo && typeof project.markModified === 'function') {
    project.markModified('readiness');
  }
}

function serialize(project, isDemo) {
  return isDemo ? project : project.toJSON();
}

export const simulateProjectAssumptions = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);

  if (!project.originalRequest || !project.originalRequest.trim()) {
    throw new ApiError(
      400,
      'Add a client request before simulating assumptions.',
      null,
      'REQUEST_EMPTY'
    );
  }

  const simulated = isDemo
    ? simulateDeterministicAssumptions(project)
    : await simulateAssumptionsWithLlm(project);

  project.assumptions = simulated;
  syncReadiness(project, isDemo);

  if (isDemo) {
    project.updatedAt = new Date().toISOString();
  } else {
    await project.save();
  }

  return sendSuccess(res, {
    message: `Identified and simulated ${simulated.length} hidden assumptions.`,
    data: { project: serialize(project, isDemo) },
  });
});

export const addProjectAssumption = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const body = req.body;
  const nowIso = new Date().toISOString();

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
    updatedAt: nowIso,
  };

  project.assumptions.unshift(item);
  syncReadiness(project, isDemo);

  if (isDemo) {
    project.updatedAt = nowIso;
  } else {
    await project.save();
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Assumption added to simulator.',
    data: { project: serialize(project, isDemo), assumption: item },
  });
});

export const updateProjectAssumption = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const target = (project.assumptions || []).find((a) => a.id === req.params.assumptionId);

  if (!target) {
    throw new ApiError(404, 'Assumption not found.', null, 'ASSUMPTION_NOT_FOUND');
  }

  const { status, title, explanation, riskLevel, userNote } = req.body;
  const nowIso = new Date().toISOString();
  const actor = req.user?.name || 'User';

  if (title !== undefined) target.title = title;
  if (explanation !== undefined) target.explanation = explanation;
  if (riskLevel !== undefined) target.riskLevel = riskLevel;
  if (userNote !== undefined) target.userNote = userNote;
  if (status !== undefined) target.status = status;
  target.updatedAt = isDemo ? nowIso : new Date();

  // Log a cross-module entry in classification history so Requirement Tracking stays synchronized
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
  syncReadiness(project, isDemo);

  if (isDemo) {
    project.updatedAt = nowIso;
  } else {
    await project.save();
  }

  return sendSuccess(res, {
    message: `Assumption marked as ${statusText}.`,
    data: { project: serialize(project, isDemo), assumption: target },
  });
});
