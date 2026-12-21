import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import {
  computeRoadmapSummary,
  generateProjectRoadmap,
  mergeRoadmapPreservingEdits,
} from '../services/roadmapService.js';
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

async function persistProject(project, isDemo, trigger = 'roadmap_updated') {
  const readiness = calculateProjectReadiness(project, {
    previousReadiness: project.readiness || null,
    trigger,
    generatedBy: isDemo ? 'demo-evaluator' : 'indicative-evaluator',
  });
  project.readiness = readiness;
  project.readinessScore = readiness.score;
  project.readinessStatus = readiness.level;

  if (isDemo) {
    project.updatedAt = new Date().toISOString();
    return project;
  }
  project.markModified('roadmap');
  project.markModified('readiness');
  await project.save();
  return project.toJSON();
}

function findTask(roadmap, taskId) {
  for (const phase of roadmap?.phases || []) {
    const idx = (phase.tasks || []).findIndex((t) => t.id === taskId);
    if (idx !== -1) {
      return { phase, task: phase.tasks[idx], index: idx };
    }
  }
  return null;
}

export const createOrRegenerateRoadmap = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const preserveManualEdits = req.body?.preserveManualEdits !== false;

  const fresh = generateProjectRoadmap(project);
  project.roadmap =
    preserveManualEdits && project.roadmap
      ? mergeRoadmapPreservingEdits(project.roadmap, fresh)
      : fresh;

  const serialized = await persistProject(project, isDemo);

  return sendSuccess(res, {
    message: preserveManualEdits && req.body?.preserveManualEdits !== false
      ? 'Project roadmap updated while preserving your edited and manual tasks.'
      : 'Project roadmap generated.',
    data: { project: serialized, roadmap: project.roadmap },
  });
});

export const addRoadmapTask = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  if (!project.roadmap) {
    project.roadmap = generateProjectRoadmap(project);
  }

  const phase = project.roadmap.phases.find(
    (p) => p.id === req.body.phaseId || p.key === req.body.phaseId
  );
  if (!phase) {
    throw new ApiError(404, 'Roadmap phase not found.', null, 'PHASE_NOT_FOUND');
  }

  const newTask = {
    id: `task-${crypto.randomUUID().slice(0, 8)}`,
    title: req.body.title,
    description: req.body.description,
    assignee: req.body.assignee || 'Unassigned',
    deadline: req.body.deadline,
    status: req.body.status,
    priority: req.body.priority,
    estimatedHours: req.body.estimatedHours,
    source: 'manual',
    isEdited: true,
    delayRisk: req.body.status === 'Blocked' ? 'high' : 'none',
    delayReason: '',
    suggestion: '',
    relatedRequirementId: '',
    updatedAt: new Date().toISOString(),
  };

  phase.tasks.push(newTask);
  project.roadmap.summary = computeRoadmapSummary(project.roadmap);

  const serialized = await persistProject(project, isDemo);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Task added to roadmap.',
    data: { project: serialized, task: newTask },
  });
});

export const updateRoadmapTask = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const found = findTask(project.roadmap, req.params.taskId);

  if (!found) {
    throw new ApiError(404, 'Task not found.', null, 'TASK_NOT_FOUND');
  }

  const { task } = found;
  const fields = ['title', 'description', 'assignee', 'deadline', 'status', 'priority', 'estimatedHours'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field];
    }
  }
  task.isEdited = true;
  task.updatedAt = new Date().toISOString();

  if (task.status === 'Completed') {
    task.delayRisk = 'none';
  } else if (task.status === 'Blocked') {
    task.delayRisk = 'high';
  }

  project.roadmap.summary = computeRoadmapSummary(project.roadmap);
  const serialized = await persistProject(project, isDemo);

  return sendSuccess(res, {
    message: 'Task updated.',
    data: { project: serialized, task },
  });
});

export const deleteRoadmapTask = asyncHandler(async (req, res) => {
  const { project, isDemo } = await loadScopedProject(req);
  const found = findTask(project.roadmap, req.params.taskId);

  if (!found) {
    throw new ApiError(404, 'Task not found.', null, 'TASK_NOT_FOUND');
  }

  found.phase.tasks.splice(found.index, 1);
  project.roadmap.summary = computeRoadmapSummary(project.roadmap);

  const serialized = await persistProject(project, isDemo);

  return sendSuccess(res, {
    message: 'Task deleted from roadmap.',
    data: { project: serialized },
  });
});
