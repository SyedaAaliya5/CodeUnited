import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { generateEstimationWithNarrative } from '../services/estimationService.js';
import { calculateProjectReadiness } from '../services/readinessService.js';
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
    return { project, isDemo: true };
  }

  assertDatabaseConnected();
  const project = await Project.findOne({ _id: req.params.id, user: req.auth.userId });
  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }
  return { project, isDemo: false };
}

function serialize(project, isDemo) {
  return isDemo ? project : project.toJSON();
}

export const generateProjectEstimation = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);

  if (!project.originalRequest || !project.originalRequest.trim()) {
    throw new ApiError(
      400,
      'Add a client request before generating a cost and time estimate.',
      null,
      'REQUEST_EMPTY'
    );
  }

  const estimation = await generateEstimationWithNarrative(project, req.body || {}, isDemo);
  project.estimation = estimation;
  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    trigger: 'estimation_generated',
    generatedBy: isDemo ? 'demo-evaluator' : 'indicative-evaluator',
  });
  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;

  if (isDemo) {
    project.updatedAt = new Date().toISOString();
  } else {
    project.markModified('estimation');
    project.markModified('readiness');
    await project.save();
  }

  return sendSuccess(res, {
    message: 'Indicative cost and timeline estimate generated.',
    data: { project: serialize(project, isDemo), estimation },
  });
});

export const updateProjectEstimation = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const existing = project.estimation || {};

  const overrides = {
    hourlyRateInr: req.body.hourlyRateInr ?? existing.hourlyRateInr,
    teamSize: req.body.teamSize ?? existing.teamSize,
    durationWeeks: req.body.durationWeeks,
    selectedScenario: req.body.selectedScenario ?? existing.selectedScenario,
  };

  const estimation = await generateEstimationWithNarrative(project, overrides, isDemo);
  project.estimation = estimation;
  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    trigger: 'estimation_updated',
    generatedBy: isDemo ? 'demo-evaluator' : 'indicative-evaluator',
  });
  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;

  if (isDemo) {
    project.updatedAt = new Date().toISOString();
  } else {
    project.markModified('estimation');
    project.markModified('readiness');
    await project.save();
  }

  return sendSuccess(res, {
    message: 'Estimate recalculated and saved.',
    data: { project: serialize(project, isDemo), estimation },
  });
});
