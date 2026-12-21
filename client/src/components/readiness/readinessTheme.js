export const READINESS_LEVEL_META = {
  'Not Ready': {
    range: '0–39',
    stroke: '#dc2626',
    bar: 'bg-red-500',
    badge: 'bg-red-100 text-red-800 border-red-300',
    text: 'text-red-700',
    bgSoft: 'bg-red-50/70',
    border: 'border-red-200',
  },
  'Needs Improvement': {
    range: '40–59',
    stroke: '#f97316',
    bar: 'bg-orange-500',
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    text: 'text-orange-700',
    bgSoft: 'bg-orange-50/75',
    border: 'border-orange-200',
  },
  'Almost Ready': {
    range: '60–79',
    stroke: '#d97706',
    bar: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    text: 'text-amber-700',
    bgSoft: 'bg-amber-50/70',
    border: 'border-amber-200',
  },
  'Ready for Development': {
    range: '80–100',
    stroke: '#059669',
    bar: 'bg-emerald-600',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    text: 'text-emerald-700',
    bgSoft: 'bg-emerald-50/70',
    border: 'border-emerald-200',
  },
};

export function getLevelMeta(level) {
  return READINESS_LEVEL_META[level] || READINESS_LEVEL_META['Needs Improvement'];
}

export function getBarColorByPct(pct) {
  if (pct >= 80) return 'bg-emerald-600';
  if (pct >= 60) return 'bg-amber-500';
  if (pct >= 40) return 'bg-orange-500';
  return 'bg-red-500';
}
