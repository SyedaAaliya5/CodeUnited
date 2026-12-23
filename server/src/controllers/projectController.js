import { getDatabaseStatus } from '../config/db.js';
import { ANALYSIS_STATUSES, countWords, Project } from '../models/Project.js';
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
  assertDatabaseConnected();

  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const briefOnly = req.query.briefOnly === 'true';
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  const filter = { user: req.auth.userId };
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
  assertDatabaseConnected();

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
  assertDatabaseConnected();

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
