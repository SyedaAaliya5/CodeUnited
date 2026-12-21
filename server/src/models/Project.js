import mongoose from 'mongoose';

export const PROJECT_CATEGORIES = [
  'Web Development',
  'Mobile App Development',
  'UI/UX Design',
  'Data Analysis',
  'Artificial Intelligence / Machine Learning',
  'Digital Marketing',
  'Other',
];

export const PROJECT_TYPES = ['Individual', 'Team', 'Not Decided'];

export const EXPECTED_TIMELINES = [
  'Not Decided',
  'Within a Week',
  '1–2 Weeks',
  '1 Month',
  'More Than a Month',
];

export const ANALYSIS_STATUSES = ['draft', 'pending', 'in_progress', 'completed', 'failed'];

export const READINESS_STATUSES = [
  'Not Ready',
  'Needs Improvement',
  'Almost Ready',
  'Ready for Development',
  'Needs Clarification',
  'Nearly Ready',
  'Ready',
  '',
];

export const REQUIREMENT_CLASSIFICATIONS = ['Confirmed', 'Unclear', 'Missing'];

export const CONFIDENCE_LEVELS = ['High', 'Medium', 'Low'];

export const ASSUMPTION_RISK_LEVELS = ['Low', 'Medium', 'High'];

export const ASSUMPTION_STATUSES = ['pending', 'confirmed', 'rejected', 'modified'];

export const HISTORY_ACTIONS = [
  'created',
  'extracted',
  'reclassified',
  'resolved',
  'reopened',
  'evidence_updated',
  'assumption_updated',
];

const requirementItemSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    classification: {
      type: String,
      enum: REQUIREMENT_CLASSIFICATIONS,
      required: true,
    },
    evidenceQuote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    source: {
      type: String,
      default: 'Original Request',
      trim: true,
      maxlength: 100,
    },
    confidenceLevel: {
      type: String,
      enum: CONFIDENCE_LEVELS,
      default: 'Medium',
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 65,
    },
    priority: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolutionNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 600,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const classificationHistorySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    requirementId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
    },
    requirementTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    action: {
      type: String,
      enum: HISTORY_ACTIONS,
      required: true,
    },
    previousClassification: {
      type: String,
      enum: [...REQUIREMENT_CLASSIFICATIONS, ''],
      default: '',
    },
    nextClassification: {
      type: String,
      enum: [...REQUIREMENT_CLASSIFICATIONS, ''],
      default: '',
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    changedBy: {
      type: String,
      default: 'System',
      trim: true,
      maxlength: 100,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const assumptionSimulationSchema = new mongoose.Schema(
  {
    ifCorrect: { type: String, default: '', trim: true, maxlength: 600 },
    ifIncorrect: { type: String, default: '', trim: true, maxlength: 600 },
    overallImpact: { type: String, default: '', trim: true, maxlength: 600 },
    consequences: {
      cost: { type: String, default: '', trim: true, maxlength: 300 },
      time: { type: String, default: '', trim: true, maxlength: 300 },
      complexity: { type: String, default: '', trim: true, maxlength: 300 },
      scope: { type: String, default: '', trim: true, maxlength: 300 },
    },
  },
  { _id: false }
);

const assumptionItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 64 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    explanation: { type: String, default: '', trim: true, maxlength: 800 },
    rationale: { type: String, default: '', trim: true, maxlength: 600 },
    relatedRequirementId: { type: String, default: '', trim: true, maxlength: 64 },
    relatedRequirementTitle: { type: String, default: '', trim: true, maxlength: 160 },
    confidenceLevel: { type: String, enum: CONFIDENCE_LEVELS, default: 'Medium' },
    confidenceScore: { type: Number, min: 0, max: 100, default: 65 },
    riskLevel: { type: String, enum: ASSUMPTION_RISK_LEVELS, default: 'Medium' },
    status: { type: String, enum: ASSUMPTION_STATUSES, default: 'pending' },
    userNote: { type: String, default: '', trim: true, maxlength: 600 },
    simulation: { type: assumptionSimulationSchema, default: () => ({}) },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [140, 'Project name cannot exceed 140 characters'],
    },
    clientName: {
      type: String,
      trim: true,
      maxlength: [100, 'Client name cannot exceed 100 characters'],
      default: '',
    },
    originalRequest: {
      type: String,
      default: '',
      maxlength: [20000, 'Client request cannot exceed 20,000 characters'],
    },
    requestWordCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    category: {
      type: String,
      enum: [...PROJECT_CATEGORIES, ''],
      default: '',
    },
    projectType: {
      type: String,
      enum: PROJECT_TYPES,
      default: 'Not Decided',
    },
    expectedTimeline: {
      type: String,
      enum: EXPECTED_TIMELINES,
      default: 'Not Decided',
    },
    additionalContext: {
      type: String,
      default: '',
      maxlength: [2000, 'Additional context cannot exceed 2,000 characters'],
    },
    analysisStatus: {
      type: String,
      enum: ANALYSIS_STATUSES,
      default: 'draft',
    },
    readinessScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    readinessStatus: {
      type: String,
      enum: READINESS_STATUSES,
      default: '',
    },
    briefSaved: {
      type: Boolean,
      default: false,
    },
    requirements: {
      type: [requirementItemSchema],
      default: [],
    },
    classificationHistory: {
      type: [classificationHistorySchema],
      default: [],
    },
    assumptions: {
      type: [assumptionItemSchema],
      default: [],
    },
    estimation: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    roadmap: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    readiness: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    finalReport: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    idempotencyKey: {
      type: String,
      default: null,
      maxlength: 100,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.status =
          ret.analysisStatus === 'draft'
            ? 'draft'
            : ret.analysisStatus === 'pending'
              ? 'pending_analysis'
              : ret.analysisStatus;
        delete ret._id;
        delete ret.user;
        delete ret.idempotencyKey;
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectSchema.index({ user: 1, createdAt: -1 });
projectSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } },
  }
);

export function countWords(text = '') {
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

/**
 * Dynamically calculates readiness score & label from classified requirements
 * so dashboard counts, cards, and project details stay synchronized.
 */
export function recalculateReadinessFromRequirements(requirements = [], assumptions = []) {
  const hasReqs = Array.isArray(requirements) && requirements.length > 0;
  const hasAssumptions = Array.isArray(assumptions) && assumptions.length > 0;

  if (!hasReqs && !hasAssumptions) {
    return { readinessScore: null, readinessStatus: '' };
  }

  let baseScore = 70;
  if (hasReqs) {
    let earned = 0;
    for (const req of requirements) {
      if (req.classification === 'Confirmed') {
        earned += 1;
      } else if (req.classification === 'Unclear') {
        earned += req.resolved ? 0.9 : 0.45;
      } else if (req.classification === 'Missing') {
        earned += req.resolved ? 0.85 : 0.1;
      }
    }
    baseScore = (earned / requirements.length) * 100;
  }

  // Factor confirmed vs unresolved/rejected high-risk assumptions
  let adjustment = 0;
  if (hasAssumptions) {
    for (const a of assumptions) {
      if (a.status === 'confirmed') {
        adjustment += a.riskLevel === 'High' ? 4 : 2;
      } else if (a.status === 'rejected') {
        adjustment -= a.riskLevel === 'High' ? 6 : a.riskLevel === 'Medium' ? 3 : 1;
      } else if (a.status === 'pending' && a.riskLevel === 'High') {
        adjustment -= 4;
      }
    }
    adjustment = Math.max(-18, Math.min(12, adjustment));
  }

  const score = Math.max(0, Math.min(100, Math.round(baseScore + adjustment)));
  let readinessStatus = 'Not Ready';
  if (score >= 85) readinessStatus = 'Ready';
  else if (score >= 68) readinessStatus = 'Nearly Ready';
  else if (score >= 45) readinessStatus = 'Needs Clarification';

  return { readinessScore: score, readinessStatus };
}

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
