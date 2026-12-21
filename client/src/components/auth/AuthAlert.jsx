import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error: {
    container: 'border-status-red-border bg-status-red-bg text-status-red-text',
    icon: AlertCircle,
  },
  success: {
    container: 'border-emerald-border bg-emerald-soft text-emerald-hover',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-status-amber-border bg-status-amber-bg text-status-amber-text',
    icon: AlertTriangle,
  },
  info: {
    container: 'border-border-strong bg-surface-ivory text-ink-secondary',
    icon: Info,
  },
};

export function AuthAlert({ tone = 'error', title, children, className = '' }) {
  if (!children && !title) return null;
  const config = STYLES[tone] || STYLES.error;
  const Icon = config.icon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${config.container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-xs leading-relaxed' : 'text-[13px]'}>{children}</div>}
      </div>
    </div>
  );
}
