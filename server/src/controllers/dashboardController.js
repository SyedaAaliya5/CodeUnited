import { getDatabaseStatus } from '../config/db.js';
import { Project } from '../models/Project.js';
import { UserProfile } from '../models/UserProfile.js';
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

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';

  assertDatabaseConnected();

  const userId = req.auth.userId;

  const recentFilter = { user: userId };
  if (rawQuery) {
    recentFilter.name = { $regex: escapeRegex(rawQuery), $options: 'i' };
  }

  const [
    profile,
    totalProjects,
    completedAnalyses,
    pendingAnalyses,
    savedBriefs,
    recentProjects,
  ] = await Promise.all([
    UserProfile.findOne({ user: userId }),
    Project.countDocuments({ user: userId }),
    Project.countDocuments({ user: userId, analysisStatus: 'completed' }),
    Project.countDocuments({ user: userId, analysisStatus: { $in: ['pending', 'in_progress'] } }),
    Project.countDocuments({ user: userId, briefSaved: true }),
    Project.find(recentFilter).sort({ updatedAt: -1 }).limit(5),
  ]);

  const profileSummary = profile
    ? {
        exists: true,
        completionPercentage: profile.completionPercentage ?? 0,
        isComplete: Boolean(profile.isComplete),
        experienceLevel: profile.experienceLevel || '',
        skillsCount: Array.isArray(profile.skills) ? profile.skills.length : 0,
        toolsCount: Array.isArray(profile.tools) ? profile.tools.length : 0,
      }
    : {
        exists: false,
        completionPercentage: 0,
        isComplete: false,
        experienceLevel: '',
        skillsCount: 0,
        toolsCount: 0,
      };

  return sendSuccess(res, {
    message: 'Dashboard data loaded.',
    data: {
      user: req.user.toJSON(),
      profile: profileSummary,
      stats: {
        totalProjects,
        completedAnalyses,
        pendingAnalyses,
        savedBriefs,
      },
      recentProjects: recentProjects.map((project) => project.toJSON()),
      searchQuery: rawQuery,
    },
  });
});

export const listUserProjects = asyncHandler(async (req, res) => {
  assertDatabaseConnected();

  const userId = req.auth.userId;
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const briefOnly = req.query.briefOnly === 'true';

  const filter = { user: userId };
  if (rawQuery) {
    filter.name = { $regex: escapeRegex(rawQuery), $options: 'i' };
  }
  if (briefOnly) {
    filter.briefSaved = true;
  }

  const projects = await Project.find(filter).sort({ createdAt: -1 }).limit(100);

  return sendSuccess(res, {
    message: 'Projects loaded.',
    data: {
      projects: projects.map((project) => project.toJSON()),
      total: projects.length,
    },
  });
});
