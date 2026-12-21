import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card } from '../common/index.js';

export function ScoreComparisonCard({ readiness }) {
  const current = readiness?.score ?? 0;
  const previous = readiness?.previousScore;
  const hasPrevious = typeof previous === 'number';
  const delta = hasPrevious ? current - previous : 0;
  const history = Array.isArray(readiness?.scoreHistory) ? readiness.scoreHistory : [];

  return (
    <Card className="flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-forest-900">
            Previous vs Current Score
          </h3>
          {hasPrevious && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                delta > 0
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : delta < 0
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-border-strong bg-surface-muted text-ink-secondary'
              }`}
            >
              {delta > 0 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : delta < 0 ? (
                <ArrowDownRight className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              {delta > 0 ? `+${delta}` : delta} pts
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-4">
          <div className="text-center">
            <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              Previous
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink-secondary">
              {hasPrevious ? previous : '—'}
            </p>
          </div>

          <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />

          <div className="text-center">
            <p className="text-[10px] font-semibold tracking-wider text-emerald-hover uppercase">
              Current
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-forest-900">
              {current}
            </p>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="mt-4 border-t border-border-subtle pt-3">
          <p className="mb-2 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            Recent Snapshots
          </p>
          <div className="flex flex-wrap gap-1.5">
            {history.slice(0, 5).map((entry, idx) => (
              <span
                key={`${entry.recordedAt}-${idx}`}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  idx === 0
                    ? 'border-emerald-border bg-emerald-soft text-emerald-hover'
                    : 'border-border-subtle bg-surface-ivory text-ink-secondary'
                }`}
                title={`${entry.level} (${entry.trigger})`}
              >
                {entry.score}
              </span>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
