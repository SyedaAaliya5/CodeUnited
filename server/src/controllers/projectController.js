import crypto from 'node:crypto';
import { getDatabaseStatus } from '../config/db.js';
import { ANALYSIS_STATUSES, countWords, Project } from '../models/Project.js';
import { buildDemoProjectAnalysis } from '../services/demoService.js';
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

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listUserProjects = asyncHandler(async (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const briefOnly = req.query.briefOnly === 'true';
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  if (req.auth.isDemo) {
    let items = [...req.demoSession.projects].sort(
      (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
    );
    if (rawQuery) {
      items = items.filter((p) => p.name.toLowerCase().includes(rawQuery.toLowerCase()));
    }
    if (briefOnly) {
      items = items.filter((p) => p.briefSaved);
    }
    if (statusFilter && ANALYSIS_STATUSES.includes(statusFilter)) {
      items = items.filter((p) => p.analysisStatus === statusFilter);
    }
    return sendSuccess(res, {
      message: 'Demo projects loaded.',
      data: {
        projects: items,
        total: items.length,
      },
    });
  }

  assertDatabaseConnected();

  const userId = req.auth.userId;
  const filter = { user: userId };
  if (rawQuery) {
    filter.name = { $regex: escapeRegex(rawQuery), $options: 'i' };
  }
  if (briefOnly) {
    filter.briefSaved = true;
  }
  if (statusFilter && ANALYSIS_STATUSES.includes(statusFilter)) {
    filter.analysisStatus = statusFilter;
  }

  const projects = await Project.find(filter).sort({ updatedAt: -1 }).limit(100);

  return sendSuccess(res, {
    message: 'Projects loaded.',
    data: {
      projects: projects.map((project) => project.toJSON()),
      total: projects.length,
    },
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  if (req.auth.isDemo) {
    const project = req.demoSession.projects.find((p) => p.id === req.params.id);
    if (!project) {
      throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
    }
    return sendSuccess(res, {
      message: 'Demo project loaded.',
      data: { project },
    });
  }

  assertDatabaseConnected();

  const project = await Project.findOne({
    _id: req.params.id,
    user: req.auth.userId,
  });

  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }

  return sendSuccess(res, {
    message: 'Project loaded.',
    data: {
      project: project.toJSON(),
    },
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const {
    mode,
    name,
    clientName,
    originalRequest,
    category,
    projectType,
    expectedTimeline,
    additionalContext,
    idempotencyKey,
  } = req.body;

  const isDraft = mode === 'draft';
  const analysisStatus = isDraft ? 'draft' : 'pending';
  const wordCount = countWords(originalRequest);

  if (req.auth.isDemo) {
    if (idempotencyKey && req.demoSession.idempotencyMap.has(idempotencyKey)) {
      const existing = req.demoSession.projects.find(
        (p) => p.id === req.demoSession.idempotencyMap.get(idempotencyKey)
      );
      if (existing) {
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Project was already saved in this demo session.',
          data: { project: existing, deduplicated: true },
        });
      }
    }

    const nowIso = new Date().toISOString();
    const demoProject = {
      id: `demo-proj-${crypto.randomUUID().slice(0, 8)}`,
      name,
      clientName,
      originalRequest,
      requestWordCount: wordCount,
      category,
      projectType,
      expectedTimeline,
      additionalContext,
      analysisStatus,
      status: isDraft ? 'draft' : 'pending_analysis',
      readinessScore: null,
      readinessStatus: '',
      briefSaved: false,
      requirements: [],
      assumptions: [],
      estimation: null,
      roadmap: null,
      readiness: null,
      finalReport: null,
      classificationHistory: [],
      submittedAt: isDraft ? null : nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      analysis: null,
    };

    req.demoSession.projects.unshift(demoProject);
    if (idempotencyKey) {
      req.demoSession.idempotencyMap.set(idempotencyKey, demoProject.id);
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: isDraft
        ? 'Draft saved in your isolated demo session.'
        : 'Demo project request saved and ready for preview analysis.',
      data: { project: demoProject },
    });
  }

  assertDatabaseConnected();

  const userId = req.auth.userId;

  if (idempotencyKey) {
    const existing = await Project.findOne({ user: userId, idempotencyKey });
    if (existing) {
      return sendSuccess(res, {
        statusCode: 200,
        message: 'Project was already saved.',
        data: {
          project: existing.toJSON(),
          deduplicated: true,
        },
      });
    }
  }

  try {
    const project = await Project.create({
      user: userId,
      name,
      clientName,
      originalRequest,
      requestWordCount: wordCount,
      category,
      projectType,
      expectedTimeline,
      additionalContext,
      analysisStatus,
      submittedAt: isDraft ? null : new Date(),
      idempotencyKey: idempotencyKey || null,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: isDraft
        ? 'Draft saved successfully.'
        : 'Project request submitted and queued for analysis.',
      data: {
        project: project.toJSON(),
      },
    });
  } catch (err) {
    if (err.code === 11000 && idempotencyKey) {
      const existing = await Project.findOne({ user: userId, idempotencyKey });
      if (existing) {
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Project was already saved.',
          data: {
            project: existing.toJSON(),
            deduplicated: true,
          },
        });
      }
    }
    throw err;
  }
});

export const updateProject = asyncHandler(async (req, res) => {
  const {
    mode,
    name,
    clientName,
    originalRequest,
    category,
    projectType,
    expectedTimeline,
    additionalContext,
  } = req.body;

  const isDraft = mode === 'draft';

  if (req.auth.isDemo) {
    const project = req.demoSession.projects.find((p) => p.id === req.params.id);
    if (!project) {
      throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
    }
    if (project.analysisStatus === 'completed') {
      throw new ApiError(
        400,
        'Completed analyses cannot be overwritten from the submission form.',
        null,
        'PROJECT_LOCKED'
      );
    }

    const nowIso = new Date().toISOString();
    project.name = name;
    project.clientName = clientName;
    project.originalRequest = originalRequest;
    project.requestWordCount = countWords(originalRequest);
    project.category = category;
    project.projectType = projectType;
    project.expectedTimeline = expectedTimeline;
    project.additionalContext = additionalContext;
    project.analysisStatus = isDraft ? 'draft' : 'pending';
    project.status = isDraft ? 'draft' : 'pending_analysis';
    if (!isDraft && !project.submittedAt) {
      project.submittedAt = nowIso;
    }
    project.updatedAt = nowIso;

    return sendSuccess(res, {
      message: isDraft
        ? 'Draft updated in your demo session.'
        : 'Demo project submitted and ready for preview analysis.',
      data: { project },
    });
  }

  assertDatabaseConnected();

  const project = await Project.findOne({
    _id: req.params.id,
    user: req.auth.userId,
  });

  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }

  if (project.analysisStatus === 'completed') {
    throw new ApiError(
      400,
      'Completed analyses cannot be overwritten from the submission form.',
      null,
      'PROJECT_LOCKED'
    );
  }

  project.name = name;
  project.clientName = clientName;
  project.originalRequest = originalRequest;
  project.requestWordCount = countWords(originalRequest);
  project.category = category;
  project.projectType = projectType;
  project.expectedTimeline = expectedTimeline;
  project.additionalContext = additionalContext;
  project.analysisStatus = isDraft ? 'draft' : 'pending';
  if (!isDraft && !project.submittedAt) {
    project.submittedAt = new Date();
  }

  await project.save();

  return sendSuccess(res, {
    message: isDraft
      ? 'Draft updated successfully.'
      : 'Project request submitted and queued for analysis.',
    data: {
      project: project.toJSON(),
    },
  });
});

/**
 * Generates an isolated, sample demo analysis for a DEMO session project ONLY.
 * Strictly forbidden for real authenticated accounts.
 */
export const runDemoAnalysis = asyncHandler(async (req, res) => {
  if (!req.auth.isDemo) {
    throw new ApiError(
      403,
      'Sample demo analysis is only available inside Demo Mode.',
      null,
      'DEMO_ONLY_ENDPOINT'
    );
  }

  const project = req.demoSession.projects.find((p) => p.id === req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.', null, 'PROJECT_NOT_FOUND');
  }

  if (!project.originalRequest || countWords(project.originalRequest) < 5) {
    throw new ApiError(
      400,
      'Add a short client request before running the demo analysis preview.',
      null,
      'DEMO_REQUEST_TOO_SHORT'
    );
  }

  const generated = buildDemoProjectAnalysis(project);
  const { __meta, ...analysis } = generated;
  const nowIso = new Date().toISOString();

  project.analysis = analysis;
  project.requirements = __meta.requirements || [];
  project.assumptions = __meta.assumptions || [];
  project.estimation = __meta.estimation || null;
  project.roadmap = __meta.roadmap || null;
  project.readiness = __meta.readiness || null;
  project.finalReport = __meta.finalReport || null;
  project.classificationHistory = [
    ...(__meta.historyEntries || []),
    ...(project.classificationHistory || []),
  ].slice(0, 100);
  project.readinessScore = __meta.score;
  project.readinessStatus = __meta.readinessStatus;
  project.analysisStatus = 'completed';
  project.status = 'completed';
  project.briefSaved = true;
  project.updatedAt = nowIso;

  return sendSuccess(res, {
    message: 'Sample Demo Analysis generated (isolated to this demo session).',
    data: { project },
  });
});
