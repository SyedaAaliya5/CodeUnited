import { findPlanByKey, getEffectivePlans } from '../config/plans.js';
import { PlatformSetting } from '../models/PlatformSetting.js';
import { ApiError } from '../utils/ApiError.js';

export function getCurrentPeriodKey(date = new Date()) {
  return date.toISOString().slice(0, 7); // YYYY-MM
}

export async function loadSettingsSafe() {
  try {
    return await PlatformSetting.findOne({ key: 'global' });
  } catch {
    return null;
  }
}

/**
 * Computes active plan + monthly usage snapshot for a user, auto-resetting usage
 * on billing-month rollover and gracefully expiring lapsed paid subscriptions.
 */
export function computeUsageSnapshot(user, settings = null) {
  const plans = getEffectivePlans(settings);
  let activePlanKey = user?.subscription?.plan || 'free';
  let status = user?.subscription?.status || 'active';
  const periodEnd = user?.subscription?.currentPeriodEnd
    ? new Date(user.subscription.currentPeriodEnd)
    : null;

  const isExpired =
    activePlanKey !== 'free' && periodEnd !== null && periodEnd.getTime() < Date.now();
  if (isExpired) {
    activePlanKey = 'free';
    status = 'expired';
  }

  const plan = plans.find((p) => p.key === activePlanKey) || plans[0];
  const currentMonth = getCurrentPeriodKey();
  const usagePeriod = user?.usage?.periodKey || currentMonth;
  const analysesUsed = usagePeriod === currentMonth ? user?.usage?.analysesUsed ?? 0 : 0;
  const limit = plan.monthlyAnalysesLimit;
  const remaining = limit === null ? null : Math.max(0, limit - analysesUsed);

  return {
    planKey: plan.key,
    planName: plan.name,
    billingCycle: user?.subscription?.billingCycle || 'monthly',
    status,
    isExpired,
    cancelAtPeriodEnd: Boolean(user?.subscription?.cancelAtPeriodEnd),
    currentPeriodEnd: user?.subscription?.currentPeriodEnd || null,
    periodKey: currentMonth,
    analysesUsed,
    analysesLimit: limit,
    analysesRemaining: remaining,
    featureFlags: plan.featureFlags,
  };
}

/**
 * Enforces monthly AI analysis quota on real accounts (Demo Mode stays isolated).
 */
export async function assertAndRecordAnalysisUsage(user, featureKey = null) {
  if (!user) return;
  const settings = await loadSettingsSafe();
  const snapshot = computeUsageSnapshot(user, settings);

  if (snapshot.isExpired && user.subscription?.plan !== 'free') {
    user.subscription.plan = 'free';
    user.subscription.status = 'expired';
    user.subscription.cancelAtPeriodEnd = false;
  }

  if (snapshot.analysesLimit !== null && snapshot.analysesUsed >= snapshot.analysesLimit) {
    throw new ApiError(
      403,
      `You have reached your ${snapshot.planName} plan limit of ${snapshot.analysesLimit} analyses this month. Upgrade your plan to continue.`,
      [{ field: 'plan', message: 'Monthly analysis limit reached.' }],
      'PLAN_LIMIT_REACHED'
    );
  }

  const currentMonth = getCurrentPeriodKey();
  const isNewMonth = user.usage?.periodKey !== currentMonth;
  const prevFeatures = user.usage?.featureUsage?.toObject?.() ?? user.usage?.featureUsage ?? {};

  user.usage = {
    periodKey: currentMonth,
    analysesUsed: isNewMonth ? 1 : (user.usage?.analysesUsed ?? 0) + 1,
    lastResetAt: isNewMonth ? new Date() : user.usage?.lastResetAt || new Date(),
    featureUsage: {
      ...prevFeatures,
      ...(featureKey ? { [featureKey]: (prevFeatures[featureKey] ?? 0) + 1 } : {}),
    },
  };
}

/**
 * Middleware verifying the authenticated real user's plan allows a given feature flag.
 */
export function requirePlanFeature(featureKey) {
  return async (req, _res, next) => {
    if (!req.auth || req.auth.isDemo) return next();
    const settings = await loadSettingsSafe();
    const snapshot = computeUsageSnapshot(req.user, settings);
    if (!snapshot.featureFlags?.[featureKey]) {
      const targetPlan = findPlanByKey('pro', settings);
      return next(
        new ApiError(
          403,
          `This feature requires the ${targetPlan.name} plan or higher.`,
          [{ field: 'feature', message: featureKey }],
          'PLAN_FEATURE_LOCKED'
        )
      );
    }
    return next();
  };
}
