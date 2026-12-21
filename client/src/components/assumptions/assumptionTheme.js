import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

export const RISK_LEVELS = ['High', 'Medium', 'Low'];

export const RISK_META = {
  Low: {
    label: 'Low Risk',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    cardBorder: 'border-emerald-200',
    barColor: 'bg-emerald-600',
    dotColor: 'bg-emerald-600',
    tileBg: 'bg-emerald-50/70',
    countText: 'text-emerald-700',
  },
  Medium: {
    label: 'Medium Risk',
    icon: AlertTriangle,
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    cardBorder: 'border-orange-200',
    barColor: 'bg-orange-500',
    dotColor: 'bg-orange-500',
    tileBg: 'bg-orange-50/75',
    countText: 'text-orange-600',
  },
  High: {
    label: 'High Risk',
    icon: ShieldAlert,
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    cardBorder: 'border-red-200',
    barColor: 'bg-red-500',
    dotColor: 'bg-red-500',
    tileBg: 'bg-red-50/65',
    countText: 'text-red-600',
  },
};

export const ASSUMPTION_STATUS_META = {
  pending: {
    label: 'Pending Review',
    className: 'bg-surface-muted text-ink-secondary border-border-strong',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-50 text-red-800 border-red-300',
  },
  modified: {
    label: 'Modified',
    className: 'bg-orange-50 text-orange-800 border-orange-300',
  },
};
