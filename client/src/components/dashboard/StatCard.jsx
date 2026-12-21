import { Card } from '../common/index.js';

export function StatCard({ icon, label, value, description, tone = 'forest' }) {
  const Icon = icon;
  const iconTone =
    tone === 'emerald'
      ? 'bg-emerald-soft text-emerald-hover border-emerald-border'
      : tone === 'amber'
        ? 'bg-status-amber-bg text-status-amber-text border-status-amber-border'
        : 'bg-surface-ivory text-forest-800 border-border-subtle';

  return (
    <Card interactive className="flex h-full flex-col justify-between p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-secondary">{label}</p>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>

      <div className="mt-4">
        <p className="font-display text-3xl font-bold tracking-tight tabular-nums text-forest-900">
          {value}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{description}</p>
      </div>
    </Card>
  );
}
