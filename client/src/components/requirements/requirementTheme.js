import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';

export const CLASSIFICATIONS = ['Confirmed', 'Unclear', 'Missing'];

export const CLASSIFICATION_META = {
  Confirmed: {
    key: 'Confirmed',
    label: 'Confirmed',
    subtitle: 'Clearly stated and supported by the client.',
    icon: CheckCircle2,
    sectionBg: 'bg-emerald-50/60',
    sectionBorder: 'border-emerald-200',
    headerBg: 'bg-emerald-100/70',
    headerText: 'text-emerald-900',
    accentDot: 'bg-emerald-600',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    quoteBorder: 'border-emerald-500',
    tileActive: 'ring-2 ring-emerald-500/40 border-emerald-400',
    countText: 'text-emerald-700',
    iconColor: 'text-emerald-600',
  },
  Unclear: {
    key: 'Unclear',
    label: 'Unclear',
    subtitle: 'Mentioned but needs further explanation.',
    icon: HelpCircle,
    sectionBg: 'bg-orange-50/65',
    sectionBorder: 'border-orange-200',
    headerBg: 'bg-orange-100/75',
    headerText: 'text-orange-950',
    accentDot: 'bg-orange-500',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    quoteBorder: 'border-orange-400',
    tileActive: 'ring-2 ring-orange-400/50 border-orange-400',
    countText: 'text-orange-600',
    iconColor: 'text-orange-500',
  },
  Missing: {
    key: 'Missing',
    label: 'Missing',
    subtitle: 'Important information that has not been provided.',
    icon: AlertCircle,
    sectionBg: 'bg-red-50/60',
    sectionBorder: 'border-red-200',
    headerBg: 'bg-red-100/70',
    headerText: 'text-red-950',
    accentDot: 'bg-red-500',
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    quoteBorder: 'border-red-400',
    tileActive: 'ring-2 ring-red-400/50 border-red-400',
    countText: 'text-red-600',
    iconColor: 'text-red-500',
  },
};

export const CONFIDENCE_BAR_COLOR = {
  High: 'bg-emerald-600',
  Medium: 'bg-orange-500',
  Low: 'bg-red-500',
};

export function formatHistoryTime(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
