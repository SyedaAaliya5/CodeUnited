import { Check, ClipboardCheck, Loader2 } from 'lucide-react';
import { Card } from '../common/index.js';

export function ValidationChecklistCard({ checklist = [], onToggle, busyKey }) {
  const completedCount = checklist.filter((item) => item.completed).length;
  const total = checklist.length;
  const pct = total === 0 ? 0 : Math.round((completedCount / total) * 100);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-ivory px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
            <ClipboardCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-forest-900">
              Final Validation Checklist
            </h3>
            <p className="text-xs text-ink-muted">
              Auto-verified from live project data—click any item to confirm or reopen manually.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-xs font-bold tabular-nums text-emerald-hover">
          {completedCount} / {total} ({pct}%)
        </span>
      </div>

      <ul className="divide-y divide-border-subtle">
        {checklist.map((item) => {
          const isBusy = busyKey === item.key;
          return (
            <li key={item.key} className="px-5 py-3.5 sm:px-6">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggle(item.key, !item.manualChecked)}
                className="flex w-full items-start justify-between gap-3 text-left disabled:opacity-60 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      item.completed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-border-strong bg-surface'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : item.completed ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : null}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        item.completed ? 'text-forest-900' : 'text-ink-secondary'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{item.detail}</p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    item.autoSatisfied
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : item.manualChecked
                        ? 'border-border-strong bg-surface-ivory text-forest-900'
                        : 'border-orange-200 bg-orange-50 text-orange-800'
                  }`}
                >
                  {item.autoSatisfied
                    ? 'Auto-verified'
                    : item.manualChecked
                      ? 'Confirmed'
                      : 'Pending'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
