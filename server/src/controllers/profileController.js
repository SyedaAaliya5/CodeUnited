import { getDatabaseStatus } from '../config/db.js';
import { User } from '../models/User.js';
import { computeProfileCompletion, UserProfile } from '../models/UserProfile.js';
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

export const getMyProfile = asyncHandler(async (req, res) => {
  if (req.auth.isDemo) {
    return sendSuccess(res, {
      message: 'Demo profile loaded.',
      data: {
        user: req.demoSession.user.toJSON(),
        profile: req.demoSession.profile,
      },
    });
  }

  assertDatabaseConnected();

  const profile = await UserProfile.findOne({ user: req.auth.userId });

  return sendSuccess(res, {
    message: profile ? 'Profile loaded successfully.' : 'No profile saved yet.',
    data: {
      user: req.user.toJSON(),
      profile: profile ? profile.toJSON() : null,
    },
  });
});

export const upsertMyProfile = asyncHandler(async (req, res) => {
  const { name, skills, tools, experienceLevel, bio, interests, preferredProjectType } = req.body;

  const completionPercentage = computeProfileCompletion({
    name,
    skills,
    tools,
    experienceLevel,
    bio,
    interests,
    preferredProjectType,
  });

  if (req.auth.isDemo) {
    const nowIso = new Date().toISOString();
    req.demoSession.user.name = name;
    req.demoSession.user.profileCompleted = true;
    req.demoSession.user.updatedAt = nowIso;
    req.demoSession.profile = {
      ...req.demoSession.profile,
      skills,
      tools,
      experienceLevel,
      bio,
      interests,
      preferredProjectType,
      completionPercentage,
      isComplete: true,
      updatedAt: nowIso,
    };

    return sendSuccess(res, {
      message: 'Demo profile updated for this session only.',
      data: {
        user: req.demoSession.user.toJSON(),
        profile: req.demoSession.profile,
      },
    });
  }

  assertDatabaseConnected();

  // Update editable user name & completion flag; verified email is never modified here.
  const updatedUser = await User.findByIdAndUpdate(
    req.auth.userId,
    {
      $set: {
        name,
        profileCompleted: true,
      },
    },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw new ApiError(404, 'Authenticated user account not found.', null, 'AUTH_USER_MISSING');
  }

  // Strictly scoped to the authenticated user's ObjectId (prevents duplicates & cross-user edits)
  const profile = await UserProfile.findOneAndUpdate(
    { user: req.auth.userId },
    {
      $set: {
        user: req.auth.userId,
        skills,
        tools,
        experienceLevel,
        bio,
        interests,
        preferredProjectType,
        completionPercentage,
        isComplete: true,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  return sendSuccess(res, {
    message: 'Your profile has been saved successfully.',
    data: {
      user: updatedUser.toJSON(),
      profile: profile.toJSON(),
    },
  });
});
