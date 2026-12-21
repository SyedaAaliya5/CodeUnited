import { z } from 'zod';
import { getEffectivePlans } from '../config/plans.js';
import { AuditLog } from '../models/AuditLog.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { Project } from '../models/Project.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { recordAuditEvent } from '../services/auditService.js';
import { getActiveDemoSessionCount } from '../services/demoService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['active', 'suspended', 'deactivated']),
  reason: z.string().trim().max(240).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['user', 'admin']),
});

export const updateUserPlanSchema = z.object({
  plan: z.enum(['free', 'pro', 'agency', 'enterprise']),
  status: z.enum(['active', 'trialing', 'canceled', 'expired']).optional().default('active'),
});

export const updateSettingsSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  allowNewRegistrations: z.boolean().optional(),
  demoModeEnabled: z.boolean().optional(),
  requireTwoFactorForAdmins: z.boolean().optional(),
  subscriptionPlans: z
    .array(
      z.object({
        key: z.enum(['free', 'pro', 'agency', 'enterprise']),
        name: z.string().trim().min(2).max(60),
        priceInrMonthly: z.number().min(0).max(1_000_000),
        priceInrAnnual: z.number().min(0).max(10_000_000).optional(),
        monthlyAnalysesLimit: z.number().int().min(0).max(100_000).nullable().optional(),
        maxProjects: z.number().int().min(1).max(100_000).optional(),
        features: z.array(z.string().trim().max(120)).max(20).optional().default([]),
        active: z.boolean().optional().default(true),
      })
    )
    .max(5)
    .optional(),
});

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildMonthlyBuckets() {
  const buckets = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    buckets.push({ key, label, users: 0, projects: 0 });
  }
  return buckets;
}

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);

  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    pendingUsers,
    totalProjects,
    totalAnalyses,
    planCounts,
    recentUsers,
    recentAuditLogs,
    suspiciousCount,
    monthlyUsersAgg,
    monthlyProjectsAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ accountStatus: 'active' }),
    User.countDocuments({ accountStatus: 'suspended' }),
    User.countDocuments({ accountStatus: 'pending_verification' }),
    Project.countDocuments({}),
    Project.countDocuments({
      $or: [
        { analysisStatus: 'completed' },
        { readinessScore: { $ne: null } },
        { 'requirements.0': { $exists: true } },
      ],
    }),
    User.aggregate([
      { $group: { _id: { $ifNull: ['$subscription.plan', 'free'] }, count: { $sum: 1 } } },
    ]),
    User.find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .select('name email role accountStatus isEmailVerified subscription twoFactor.enabled createdAt authMetadata.lastLoginAt'),
    AuditLog.find({}).sort({ createdAt: -1 }).limit(10),
    AuditLog.countDocuments({
      suspicious: true,
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
    User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Project.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const subscriptions = { free: 0, pro: 0, agency: 0, enterprise: 0 };
  for (const row of planCounts) {
    if (row._id in subscriptions) subscriptions[row._id] = row.count;
  }

  const buckets = buildMonthlyBuckets();
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const row of monthlyUsersAgg) {
    if (bucketMap.has(row._id)) bucketMap.get(row._id).users = row.count;
  }
  for (const row of monthlyProjectsAgg) {
    if (bucketMap.has(row._id)) bucketMap.get(row._id).projects = row.count;
  }

  return sendSuccess(res, {
    message: 'Admin overview loaded.',
    data: {
      metrics: {
        totalUsers,
        activeUsers,
        suspendedUsers,
        pendingUsers,
        demoSessions: getActiveDemoSessionCount(),
        totalProjects,
        totalAnalyses,
        suspiciousEvents7d: suspiciousCount,
      },
      subscriptions,
      monthlyUsage: buckets,
      recentUsers: recentUsers.map((u) => u.toJSON()),
      recentAuditLogs: recentAuditLogs.map((l) => l.toJSON()),
    },
  });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const plan = typeof req.query.plan === 'string' ? req.query.plan.trim() : '';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));

  const filter = {};
  if (q) {
    const safe = escapeRegex(q);
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
    ];
  }
  if (['user', 'admin'].includes(role)) filter.role = role;
  if (['pending_verification', 'active', 'suspended', 'deactivated'].includes(status)) {
    filter.accountStatus = status;
  }
  if (['free', 'pro', 'agency', 'enterprise'].includes(plan)) filter['subscription.plan'] = plan;

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Users loaded.',
    data: {
      users: users.map((u) => u.toJSON()),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const getAdminUserDetails = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'USER_NOT_FOUND');
  }

  const [projectCount, activity] = await Promise.all([
    Project.countDocuments({ user: user._id }),
    AuditLog.find({ $or: [{ actor: user._id }, { targetUser: user._id }] })
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  return sendSuccess(res, {
    message: 'User details loaded.',
    data: {
      user: user.toJSON(),
      projectCount,
      activity: activity.map((a) => a.toJSON()),
    },
  });
});

export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus, reason } = req.body;
  if (req.params.id === req.auth.userId && accountStatus !== 'active') {
    throw new ApiError(
      400,
      'You cannot suspend or deactivate your own administrator account.',
      null,
      'CANNOT_SUSPEND_SELF'
    );
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'USER_NOT_FOUND');
  }

  const previousStatus = user.accountStatus;
  user.accountStatus = accountStatus;
  if (accountStatus === 'suspended' || accountStatus === 'deactivated') {
    // Immediately invalidate all active sessions for suspended accounts
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.activeSessions = [];
  }
  await user.save();

  await recordAuditEvent({
    eventType: 'admin_user_status_changed',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: 'admin',
    targetUser: user._id,
    req,
    suspicious: accountStatus === 'suspended',
    summary: `Admin changed account status for ${user.email}: ${previousStatus} → ${accountStatus}.`,
    metadata: { previousStatus, nextStatus: accountStatus, reason: reason || '' },
  });

  return sendSuccess(res, {
    message: `Account status updated to ${accountStatus}.`,
    data: { user: user.toJSON() },
  });
});

export const updateAdminUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (req.params.id === req.auth.userId && role !== 'admin') {
    throw new ApiError(
      400,
      'You cannot remove administrator privileges from your own account.',
      null,
      'CANNOT_DEMOTE_SELF'
    );
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'USER_NOT_FOUND');
  }

  const previousRole = user.role;
  user.role = role;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1; // Force fresh JWT with new role claim
  await user.save();

  await recordAuditEvent({
    eventType: 'admin_user_role_changed',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: 'admin',
    targetUser: user._id,
    req,
    suspicious: true,
    summary: `Admin changed role for ${user.email}: ${previousRole} → ${role}.`,
    metadata: { previousRole, nextRole: role },
  });

  return sendSuccess(res, {
    message: `User role updated to ${role}.`,
    data: { user: user.toJSON() },
  });
});

export const updateAdminUserPlan = asyncHandler(async (req, res) => {
  const { plan, status } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'USER_NOT_FOUND');
  }

  user.subscription = { plan, status, updatedAt: new Date() };
  await user.save();

  await recordAuditEvent({
    eventType: 'admin_user_plan_changed',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: 'admin',
    targetUser: user._id,
    req,
    summary: `Admin updated subscription for ${user.email} to ${plan} (${status}).`,
    metadata: { plan, status },
  });

  return sendSuccess(res, {
    message: 'Subscription plan updated.',
    data: { user: user.toJSON() },
  });
});

export const resetAdminUserTwoFactor = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.', null, 'USER_NOT_FOUND');
  }

  user.twoFactor = {
    enabled: false,
    pendingSecretEnc: null,
    secretEnc: null,
    enabledAt: null,
    recoveryCodes: [],
  };
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.activeSessions = [];
  await user.save();

  await recordAuditEvent({
    eventType: 'admin_user_2fa_reset',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: 'admin',
    targetUser: user._id,
    req,
    suspicious: true,
    summary: `Admin reset 2FA for ${user.email} and invalidated active sessions.`,
  });

  return sendSuccess(res, {
    message: 'Two-factor authentication reset and active sessions cleared.',
    data: { user: user.toJSON() },
  });
});

export const listAdminAuditLogs = asyncHandler(async (req, res) => {
  const suspiciousOnly = req.query.suspicious === 'true';
  const eventType = typeof req.query.eventType === 'string' ? req.query.eventType.trim() : '';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));

  const filter = {};
  if (suspiciousOnly) filter.suspicious = true;
  if (eventType) filter.eventType = eventType;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Audit logs loaded.',
    data: {
      logs: logs.map((l) => l.toJSON()),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  return sendSuccess(res, {
    message: 'Platform settings loaded.',
    data: { settings: settings.toJSON() },
  });
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' });
  if (!settings) {
    settings = new PlatformSetting({ key: 'global' });
  }

  for (const field of [
    'maintenanceMode',
    'allowNewRegistrations',
    'demoModeEnabled',
    'requireTwoFactorForAdmins',
    'subscriptionPlans',
  ]) {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  }
  settings.updatedBy = req.auth.userId;
  await settings.save();

  await recordAuditEvent({
    eventType: 'admin_settings_updated',
    actor: req.auth.userId,
    actorEmail: req.user.email,
    actorRole: 'admin',
    req,
    summary: 'Admin updated platform settings.',
  });

  return sendSuccess(res, {
    message: 'Platform settings saved.',
    data: { settings: settings.toJSON() },
  });
});

export const getAdminBusinessAnalytics = asyncHandler(async (_req, res) => {
  const settings = await PlatformSetting.findOne({ key: 'global' });
  const plans = getEffectivePlans(settings);
  const planPriceMap = new Map(plans.map((p) => [p.key, p]));

  const [
    totalCustomers,
    planAgg,
    canceledCount,
    activePaidUsers,
    txAgg,
    featureUsageAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    User.aggregate([
      {
        $group: {
          _id: { $ifNull: ['$subscription.plan', 'free'] },
          count: { $sum: 1 },
        },
      },
    ]),
    User.countDocuments({
      $or: [
        { 'subscription.status': 'canceled' },
        { 'subscription.cancelAtPeriodEnd': true },
      ],
    }),
    User.find({
      'subscription.plan': { $in: ['pro', 'agency', 'enterprise'] },
      'subscription.status': 'active',
    }).select('subscription'),
    Transaction.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmountInr: { $sum: '$amountInr' },
        },
      },
    ]),
    User.aggregate([
      {
        $group: {
          _id: null,
          requirementClassification: { $sum: { $ifNull: ['$usage.featureUsage.requirementClassification', 0] } },
          assumptionSimulator: { $sum: { $ifNull: ['$usage.featureUsage.assumptionSimulator', 0] } },
          costEstimation: { $sum: { $ifNull: ['$usage.featureUsage.costEstimation', 0] } },
          roadmap: { $sum: { $ifNull: ['$usage.featureUsage.roadmap', 0] } },
          readiness: { $sum: { $ifNull: ['$usage.featureUsage.readiness', 0] } },
          finalReport: { $sum: { $ifNull: ['$usage.featureUsage.finalReport', 0] } },
        },
      },
    ]),
  ]);

  const planDistribution = { free: 0, pro: 0, agency: 0, enterprise: 0 };
  for (const row of planAgg) {
    if (row._id in planDistribution) planDistribution[row._id] = row.count;
  }

  // Real MRR calculated strictly from active paid subscriptions (annual normalized / 12)
  let mrrInr = 0;
  for (const u of activePaidUsers) {
    const planKey = u.subscription?.plan;
    const planDef = planPriceMap.get(planKey);
    if (!planDef) continue;
    if (u.subscription?.billingCycle === 'annual') {
      mrrInr += Math.round((planDef.priceInrAnnual || planDef.priceInrMonthly * 12) / 12);
    } else {
      mrrInr += Number(planDef.priceInrMonthly || 0);
    }
  }
  const arrInr = mrrInr * 12;

  const paidSubscribers =
    planDistribution.pro + planDistribution.agency + planDistribution.enterprise;
  const conversionRate =
    totalCustomers > 0 ? Math.round((paidSubscribers / totalCustomers) * 1000) / 10 : 0;

  const payments = {
    capturedCount: 0,
    capturedRevenueInr: 0,
    failedCount: 0,
    pendingCount: 0,
  };
  for (const row of txAgg) {
    if (row._id === 'captured') {
      payments.capturedCount = row.count;
      payments.capturedRevenueInr = row.totalAmountInr || 0;
    } else if (row._id === 'failed') {
      payments.failedCount = row.count;
    } else if (row._id === 'created' || row._id === 'pending') {
      payments.pendingCount += row.count;
    }
  }

  const rawFeatures = featureUsageAgg?.[0] || {};
  const featureUsage = [
    { key: 'requirementClassification', label: 'Requirement Classification', count: rawFeatures.requirementClassification ?? 0 },
    { key: 'assumptionSimulator', label: 'Assumption Simulator', count: rawFeatures.assumptionSimulator ?? 0 },
    { key: 'costEstimation', label: 'Cost & Time Estimation', count: rawFeatures.costEstimation ?? 0 },
    { key: 'roadmap', label: 'Roadmap & Tasks', count: rawFeatures.roadmap ?? 0 },
    { key: 'readiness', label: 'Readiness Score', count: rawFeatures.readiness ?? 0 },
    { key: 'finalReport', label: 'Final Report', count: rawFeatures.finalReport ?? 0 },
  ].sort((a, b) => b.count - a.count);

  return sendSuccess(res, {
    message: 'Business analytics loaded from live database records.',
    data: {
      totalCustomers,
      paidSubscribers,
      planDistribution,
      mrrInr,
      arrInr,
      conversionRate,
      cancellations: canceledCount,
      payments,
      featureUsage,
    },
  });
});
