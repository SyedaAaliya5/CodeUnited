export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { id: 'lower', label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
  { id: 'upper', label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { id: 'number', label: 'One number', test: (v) => /\d/.test(v) },
  { id: 'special', label: 'One special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
];

export function evaluatePasswordStrength(password = '') {
  const results = PASSWORD_RULES.map((rule) => ({
    ...rule,
    met: rule.test(password),
  }));

  const metCount = results.filter((r) => r.met).length;
  const isStrong = metCount === PASSWORD_RULES.length;

  let score = 0;
  let label = '';
  let tone = 'neutral';

  if (password.length === 0) {
    return { results, metCount, score: 0, label: '', tone: 'neutral', isStrong: false };
  }

  if (metCount <= 2) {
    score = 1;
    label = 'Weak';
    tone = 'red';
  } else if (metCount === 3) {
    score = 2;
    label = 'Fair';
    tone = 'amber';
  } else if (metCount === 4) {
    score = 3;
    label = 'Good';
    tone = 'emerald-mid';
  } else {
    score = 4;
    label = 'Strong';
    tone = 'emerald';
  }

  return { results, metCount, score, label, tone, isStrong };
}

export function extractFieldErrors(error) {
  const map = {};
  if (Array.isArray(error?.details)) {
    for (const item of error.details) {
      if (item?.field && item?.message && !map[item.field]) {
        map[item.field] = item.message;
      }
    }
  }
  return map;
}
