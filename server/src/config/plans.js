export const DEFAULT_SUBSCRIPTION_PLANS = [
  {
    key: 'free',
    name: 'Free',
    tagline: 'Try BriefReady AI on early client requests.',
    priceInrMonthly: 0,
    priceInrAnnual: 0,
    monthlyAnalysesLimit: 3,
    teamSeats: 1,
    recommended: false,
    customPricing: false,
    active: true,
    featureFlags: {
      requirementClassification: true,
      basicReport: true,
      assumptionSimulator: false,
      costEstimation: false,
      roadmap: false,
      docxExport: false,
      teamWorkspace: false,
      orgAccessControl: false,
    },
    features: [
      '3 project analyses per month',
      'Basic requirement extraction',
      'Basic requirement classification',
      'Limited AI-generated reports',
      'Basic project readiness score',
    ],
  },
  {
    key: 'pro',
    name: 'Professional',
    tagline: 'For freelancers and consultants quoting with confidence.',
    priceInrMonthly: 499,
    priceInrAnnual: 4790, // ~20% annual savings
    monthlyAnalysesLimit: 30,
    teamSeats: 1,
    recommended: true,
    customPricing: false,
    active: true,
    featureFlags: {
      requirementClassification: true,
      basicReport: true,
      assumptionSimulator: true,
      costEstimation: true,
      roadmap: true,
      docxExport: true,
      teamWorkspace: false,
      orgAccessControl: false,
    },
    features: [
      '30 project analyses per month',
      'Complete AI requirement analysis',
      'Assumption and risk simulation',
      'Project cost and time estimation (INR ₹)',
      'Development roadmap & task planning',
      'Project readiness assessment',
      'PDF and DOCX report exports',
      'Project history',
    ],
  },
  {
    key: 'agency',
    name: 'Agency',
    tagline: 'Built for small & medium software development teams.',
    priceInrMonthly: 1999,
    priceInrAnnual: 19190, // ~20% annual savings
    monthlyAnalysesLimit: 150,
    teamSeats: 10,
    recommended: false,
    customPricing: false,
    active: true,
    featureFlags: {
      requirementClassification: true,
      basicReport: true,
      assumptionSimulator: true,
      costEstimation: true,
      roadmap: true,
      docxExport: true,
      teamWorkspace: true,
      orgAccessControl: false,
    },
    features: [
      '150 project analyses per month',
      'Multiple team members (up to 10 seats)',
      'Shared project workspaces',
      'Advanced project analysis',
      'Team collaboration',
      'Multiple project management',
      'Advanced branded reporting',
      'Priority support',
    ],
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom scale, governance, and dedicated support.',
    priceInrMonthly: 0,
    priceInrAnnual: 0,
    monthlyAnalysesLimit: null, // Custom limit
    teamSeats: null,
    recommended: false,
    customPricing: true,
    active: true,
    featureFlags: {
      requirementClassification: true,
      basicReport: true,
      assumptionSimulator: true,
      costEstimation: true,
      roadmap: true,
      docxExport: true,
      teamWorkspace: true,
      orgAccessControl: true,
    },
    features: [
      'Custom analysis limits & team capacity',
      'Organisation-level access control',
      'Advanced administration & audit logs',
      'Custom API integrations',
      'Dedicated enterprise support',
    ],
  },
];

export const PLAN_KEYS = ['free', 'pro', 'agency', 'enterprise'];

export function getEffectivePlans(settings = null) {
  const customList = Array.isArray(settings?.subscriptionPlans)
    ? settings.subscriptionPlans
    : [];
  const customMap = new Map(customList.map((p) => [p.key, p]));

  return DEFAULT_SUBSCRIPTION_PLANS.map((base) => {
    const override = customMap.get(base.key);
    if (!override) return { ...base };
    return {
      ...base,
      name: override.name || base.name,
      priceInrMonthly:
        typeof override.priceInrMonthly === 'number' ? override.priceInrMonthly : base.priceInrMonthly,
      priceInrAnnual:
        typeof override.priceInrAnnual === 'number' ? override.priceInrAnnual : base.priceInrAnnual,
      monthlyAnalysesLimit:
        override.monthlyAnalysesLimit !== undefined
          ? override.monthlyAnalysesLimit
          : override.maxProjects !== undefined
            ? override.maxProjects
            : base.monthlyAnalysesLimit,
      features:
        Array.isArray(override.features) && override.features.length > 0
          ? override.features
          : base.features,
      active: override.active !== undefined ? Boolean(override.active) : base.active,
    };
  });
}

export function findPlanByKey(planKey, settings = null) {
  const plans = getEffectivePlans(settings);
  return plans.find((p) => p.key === planKey) || plans[0];
}
