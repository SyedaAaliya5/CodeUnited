import { CheckCircle2 } from 'lucide-react';

export function ProfileCompletionBar({ percentage = 0, missingItems = [] }) {
  const safePct = Math.max(0, Math.min(100, Math.round(percentage)));
  const isComplete = safePct >= 100;

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-forest-900">Profile Completion</span>
          {isComplete && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-border bg-emerald-soft px-2 py-0.5 text-[11px] font-semibold text-emerald-hover">
              <CheckCircle2 className="h-3 w-3" /> Complete
            </span>
          )}
        </div>
        <span className="font-display text-lg font-bold tabular-nums text-forest-900">
          {safePct}%
        </span>
      </div>

      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={safePct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completion percentage"
      >
        <div
          className="h-full rounded-full bg-emerald-brand transition-all duration-300 ease-out"
          style={{ width: `${safePct}%` }}
        />
      </div>

      {missingItems.length > 0 ? (
        <p className="mt-2.5 text-xs text-ink-muted">
          Next up: <span className="font-medium text-ink-secondary">{missingItems.join(' · ')}</span>
        </p>
      ) : (
        <p className="mt-2.5 text-xs text-emerald-hover">
          All required and optional details are filled in.
        </p>
      )}
    </div>
  );
}
