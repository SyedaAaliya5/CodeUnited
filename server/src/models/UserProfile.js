import mongoose from 'mongoose';

export const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export const EXPERIENCE_LEVELS = [
  'Student / Fresher',
  'Less than 1 year',
  '1–2 years',
  '3–5 years',
  'More than 5 years',
];

export const PROJECT_TYPES = ['Individual', 'Team', 'Both'];

const skillEntrySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    category: {
      type: String,
      default: 'Custom',
      trim: true,
      maxlength: 40,
    },
    proficiency: {
      type: String,
      enum: PROFICIENCY_LEVELS,
      required: [true, 'Proficiency level is required for each skill'],
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const toolEntrySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    isCustom: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const userProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    skills: {
      type: [skillEntrySchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 50,
        message: 'You can select up to 50 skills.',
      },
    },
    tools: {
      type: [toolEntrySchema],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 40,
        message: 'You can select up to 40 tools.',
      },
    },
    experienceLevel: {
      type: String,
      enum: EXPERIENCE_LEVELS,
      required: [true, 'Experience level is required'],
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [500, 'Introduction cannot exceed 500 characters'],
      default: '',
    },
    interests: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 15,
        message: 'You can add up to 15 areas of interest.',
      },
    },
    preferredProjectType: {
      type: String,
      enum: [...PROJECT_TYPES, ''],
      default: '',
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    isComplete: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.userId = ret.user.toString();
        delete ret._id;
        delete ret.user;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export function computeProfileCompletion({
  name = '',
  skills = [],
  tools = [],
  experienceLevel = '',
  bio = '',
  interests = [],
  preferredProjectType = '',
}) {
  let score = 0;

  if (name.trim().length >= 2) score += 15;
  if (skills.length > 0) score += 20;
  if (skills.length > 0 && skills.every((s) => PROFICIENCY_LEVELS.includes(s.proficiency))) {
    score += 20;
  }
  if (EXPERIENCE_LEVELS.includes(experienceLevel)) score += 15;
  if (tools.length > 0) score += 10;
  if (bio.trim().length > 0) score += 10;
  if (interests.length > 0) score += 5;
  if (PROJECT_TYPES.includes(preferredProjectType)) score += 5;

  return Math.min(100, score);
}

export const UserProfile =
  mongoose.models.UserProfile || mongoose.model('UserProfile', userProfileSchema);
