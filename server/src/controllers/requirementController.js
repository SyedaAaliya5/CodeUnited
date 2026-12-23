import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import { assertAndRecordAnalysisUsage } from '../middleware/subscriptionMiddleware.js';
import { Project } from '../models/Project.js';
import { calculateProjectReadiness } from '../services/readinessService.js';
import {
  createHistoryEntry,
  extractRequirementsWithLlm,
} from '../services/requirementClassifier.js';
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

function syncProjectReadiness(project, trigger = 'requirements_updated') {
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

export const classifyProjectRequirements = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);

  if (!project.originalRequest || !project.originalRequest.trim()) {
    throw new ApiError(
      400,
      'Add a client request before classifying requirements.',
      null,
      'REQUEST_EMPTY'
    );
  }

  await assertAndRecordAnalysisUsage(req.user, 'requirementClassification');
  await req.user.save();

  const extracted = await extractRequirementsWithLlm(project);

  const newHistory = extracted.map((item) =>
    createHistoryEntry({
      requirementId: item.id,
      requirementTitle: item.title,
      action: 'extracted',
      previousClassification: '',
      nextClassification: item.classification,
      note: 'Automatically extracted and classified from client request.',
      changedBy: 'BriefReady AI Classifier',
    })
  );

  project.requirements = extracted;
  project.classificationHistory = [...newHistory, ...(project.classificationHistory || [])].slice(
    0,
    100
  );
  syncProjectReadiness(project, 'requirements_updated');

  if (project.analysisStatus === 'pending' || project.analysisStatus === 'in_progress') {
    project.analysisStatus = 'completed';
  }

  await project.save();

  return sendSuccess(res, {
    message: `Extracted and classified ${extracted.length} requirements.`,
    data: { project: project.toJSON() },
  });
});

export const addProjectRequirement = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const {
    title,
    description,
    classification,
    evidenceQuote,
    source,
    confidenceLevel,
    confidenceScore,
    priority,
  } = req.body;

  const item = {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    title,
    description,
    classification,
    evidenceQuote,
    source: source || (classification === 'Missing' ? 'Gap Analysis' : 'Manual Entry'),
    confidenceLevel,
    confidenceScore,
    priority,
    resolved: false,
    resolutionNote: '',
    resolvedAt: null,
    updatedAt: new Date(),
  };

  const historyEntry = createHistoryEntry({
    requirementId: item.id,
    requirementTitle: item.title,
    action: 'created',
    previousClassification: '',
    nextClassification: item.classification,
    note: evidenceQuote ? 'Added manually with supporting evidence.' : 'Added manually.',
    changedBy: req.user?.name || 'User',
  });

  project.requirements.unshift(item);
  project.classificationHistory = [
    historyEntry,
    ...(project.classificationHistory || []),
  ].slice(0, 100);
  syncProjectReadiness(project, 'requirements_updated');
  await project.save();

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Requirement added.',
    data: { project: project.toJSON(), requirement: item },
  });
});

export const updateProjectRequirement = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const target = (project.requirements || []).find((r) => r.id === req.params.reqId);

  if (!target) {
    throw new ApiError(404, 'Requirement not found.', null, 'REQUIREMENT_NOT_FOUND');
  }

  const { classification, evidenceQuote, description, note, confidenceLevel, confidenceScore } =
    req.body;
  const previousClassification = target.classification;
  const actor = req.user?.name || 'User';
  const newEntries = [];

  if (classification && classification !== previousClassification) {
    target.classification = classification;
    newEntries.push(
      createHistoryEntry({
        requirementId: target.id,
        requirementTitle: target.title,
        action: 'reclassified',
        previousClassification,
        nextClassification: classification,
        note: note || `Manually changed from ${previousClassification} to ${classification}.`,
        changedBy: actor,
      })
    );
    if (classification === 'Confirmed' && !target.resolved) {
      target.resolved = true;
      target.resolvedAt = new Date();
    }
  }

  if (evidenceQuote !== undefined && evidenceQuote !== target.evidenceQuote) {
    target.evidenceQuote = evidenceQuote;
    if (!target.source || target.source === 'Gap Analysis') {
      target.source = 'Client Clarification';
    }
    if (newEntries.length === 0) {
      newEntries.push(
        createHistoryEntry({
          requirementId: target.id,
          requirementTitle: target.title,
          action: 'evidence_updated',
          previousClassification: target.classification,
          nextClassification: target.classification,
          note: note || 'Supporting evidence updated.',
          changedBy: actor,
        })
      );
    }
  }

  if (description !== undefined) target.description = description;
  if (confidenceLevel !== undefined) target.confidenceLevel = confidenceLevel;
  if (confidenceScore !== undefined) target.confidenceScore = confidenceScore;
  target.updatedAt = new Date();

  if (newEntries.length > 0) {
    project.classificationHistory = [
      ...newEntries,
      ...(project.classificationHistory || []),
    ].slice(0, 100);
  }

  syncProjectReadiness(project, 'requirements_updated');
  await project.save();

  return sendSuccess(res, {
    message: 'Requirement classification updated.',
    data: { project: project.toJSON(), requirement: target },
  });
});

export const toggleResolveRequirement = asyncHandler(async (req, res) => {
  const project = await loadScopedProject(req);
  const target = (project.requirements || []).find((r) => r.id === req.params.reqId);

  if (!target) {
    throw new ApiError(404, 'Requirement not found.', null, 'REQUIREMENT_NOT_FOUND');
  }

  const { resolved, resolutionNote, promoteToConfirmed } = req.body;
  const previousClassification = target.classification;
  const actor = req.user?.name || 'User';

  target.resolved = resolved;
  target.resolvedAt = resolved ? new Date() : null;

  if (resolutionNote) {
    target.resolutionNote = resolutionNote;
    if (resolved && !target.evidenceQuote) {
      target.evidenceQuote = resolutionNote;
      target.source = 'Client Clarification';
    }
  } else if (!resolved) {
    target.resolutionNote = '';
  }

  let nextClassification = target.classification;
  if (resolved && promoteToConfirmed && target.classification !== 'Confirmed') {
    nextClassification = 'Confirmed';
    target.classification = 'Confirmed';
  }

  target.updatedAt = new Date();

  const historyEntry = createHistoryEntry({
    requirementId: target.id,
    requirementTitle: target.title,
    action: resolved ? 'resolved' : 'reopened',
    previousClassification,
    nextClassification,
    note:
      resolutionNote ||
      (resolved
        ? promoteToConfirmed
          ? 'Marked resolved and promoted to Confirmed.'
          : 'Marked as resolved.'
        : 'Reopened for further clarification.'),
    changedBy: actor,
  });

  project.classificationHistory = [
    historyEntry,
    ...(project.classificationHistory || []),
  ].slice(0, 100);

  syncProjectReadiness(project, 'requirements_updated');
  await project.save();

  return sendSuccess(res, {
    message: resolved
      ? promoteToConfirmed
        ? 'Requirement resolved and confirmed.'
        : 'Requirement marked as resolved.'
      : 'Requirement reopened.',
    data: { project: project.toJSON(), requirement: target },
  });
});
