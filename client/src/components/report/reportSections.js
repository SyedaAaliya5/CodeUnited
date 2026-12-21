export const REPORT_SECTION_OPTIONS = [
  { key: 'overview', label: 'Project Overview' },
  { key: 'clientRequirements', label: 'Client Requirements' },
  { key: 'requirementClassification', label: 'Confirmed, Unclear & Missing' },
  { key: 'evidenceTracking', label: 'Evidence Tracking' },
  { key: 'assumptionAnalysis', label: 'Assumption Analysis' },
  { key: 'riskAssessment', label: 'Risk Assessment' },
  { key: 'costEstimation', label: 'Project Cost Estimation (₹)' },
  { key: 'developmentTimeline', label: 'Development Timeline' },
  { key: 'skillsAndResources', label: 'Technical Skills & Resources' },
  { key: 'projectRoadmap', label: 'Project Roadmap' },
  { key: 'taskPlanning', label: 'Task Planning' },
  { key: 'readinessScore', label: 'Project Readiness Score' },
  { key: 'clientClarification', label: 'Client Clarification Report' },
  { key: 'finalRecommendations', label: 'Final Recommendations' },
  { key: 'nextSteps', label: 'Recommended Next Steps' },
];

export const FINAL_STATUS_META = {
  'Ready for Development': {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    banner: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    dot: 'bg-emerald-600',
  },
  'Needs Client Clarification': {
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    banner: 'bg-orange-50 border-orange-200 text-orange-950',
    dot: 'bg-orange-500',
  },
  'Requires Further Planning': {
    badge: 'bg-red-100 text-red-800 border-red-300',
    banner: 'bg-red-50 border-red-200 text-red-950',
    dot: 'bg-red-500',
  },
};
