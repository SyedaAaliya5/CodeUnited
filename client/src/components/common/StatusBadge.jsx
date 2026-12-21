export function StatusBadge({ tone = 'neutral', children }) {
  const tones = {
    emerald: 'bg-emerald-soft text-emerald-hover border-emerald-border',
    amber: 'bg-status-amber-bg text-status-amber-text border-status-amber-border',
    red: 'bg-status-red-bg text-status-red-text border-status-red-border',
    neutral: 'bg-surface-muted text-ink-secondary border-border-subtle',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone] || tones.neutral}`}
    >
      {children}
    </span>
  );
}
