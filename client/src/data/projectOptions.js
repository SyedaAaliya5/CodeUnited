export const PROJECT_CATEGORIES = [
  'Web Development',
  'Mobile App Development',
  'UI/UX Design',
  'Data Analysis',
  'Artificial Intelligence / Machine Learning',
  'Digital Marketing',
  'Other',
];

export const PROJECT_TYPES = [
  { value: 'Individual', label: 'Individual', hint: 'Handled solo' },
  { value: 'Team', label: 'Team', hint: 'Multiple collaborators' },
  { value: 'Not Decided', label: 'Not Decided', hint: 'Decide after analysis' },
];

export const EXPECTED_TIMELINES = [
  'Not Decided',
  'Within a Week',
  '1–2 Weeks',
  '1 Month',
  'More Than a Month',
];

export const MIN_REQUEST_WORDS = 10;
export const MAX_REQUEST_WORDS = 3000;
export const MAX_REQUEST_CHARS = 20000;
export const MAX_CONTEXT_CHARS = 2000;

export const SUBMISSION_GUIDANCE = [
  "Paste the client's original message.",
  'Include all available project details.',
  'Do not worry if the request is incomplete or confusing.',
  'Do not invent missing requirements.',
  'BriefReady AI will help identify unclear and missing information.',
];

export const ANALYSIS_STEP_LABELS = [
  { id: 1, title: 'Submit Request', subtitle: 'Capture original wording' },
  { id: 2, title: 'Analyse Requirements', subtitle: 'Surface gaps & risks' },
  { id: 3, title: 'Review Project Plan', subtitle: 'Finalize clear brief' },
];

export function countWords(text = '') {
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}
