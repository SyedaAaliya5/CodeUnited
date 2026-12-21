import { Check, CheckCircle2, ClipboardList, Loader2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Card } from '../common/index.js';
import { CLASSIFICATION_META } from './requirementTheme.js';

export function MissingInfoChecklist({ requirements = [], onToggleResolve, busyId }) {
  const checklistItems = requirements.filter(
    (r) => r.classification === 'Missing' || r.classification === 'Unclear'
  );
  const resolvedCount = checklistItems.filter((r) => r.resolved).length;
  const total = checklistItems.length;
  const progressPct = total === 0 ? 100 : Math.round((resolvedCount / total) * 100);

  const [activeId, setActiveId] = useState(null);
  const [note, setNote] = useState('');
  const [promote, setPromote] = useState(true);

  const handleResolveSubmit = async (reqId) => {
    const ok = await onToggleResolve(reqId, {
      resolved: true,
      resolutionNote: note.trim(),
      promoteToConfirmed: promote,
    });
    if (ok) {
      setActiveId(null);
      setNote('');
      setPromote(true);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-ivory px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
            <ClipboardList className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-forest-900">
              Missing Information Checklist
            </h3>
            <p className="text-xs text-ink-muted">
              Track and resolve every Missing and Unclear requirement as the client answers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold tabular-nums text-forest-900">
            {resolvedCount} / {total} resolved
          </span>
          <div className="h-2 w-24 overflow-hidden rounded-full bg-border-subtle">
            <div
              className="h-full rounded-full bg-emerald-brand transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {checklistItems.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <p>
              All extracted requirements are currently <strong>Confirmed</strong>. No open missing
              or unclear items remain.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {checklistItems.map((item) => {
              const meta = CLASSIFICATION_META[item.classification];
              const isBusy = busyId === item.id;
              const isExpanding = activeId === item.id;

              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    item.resolved
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : item.classification === 'Missing'
                        ? 'border-red-200 bg-red-50/30'
                        : 'border-orange-200 bg-orange-50/30'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          item.resolved
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-border-strong bg-surface'
                        }`}
                        aria-hidden="true"
                      >
                        {item.resolved && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              item.resolved
                                ? 'text-ink-muted line-through'
                                : 'text-forest-900'
                            }`}
                          >
                            {item.title}
                          </p>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                            {item.description}
                          </p>
                        )}
                        {item.resolutionNote && (
                          <p className="mt-1.5 text-xs font-medium text-emerald-800">
                            Resolution: {item.resolutionNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {item.resolved ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            onToggleResolve(item.id, {
                              resolved: false,
                              resolutionNote: '',
                              promoteToConfirmed: false,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(isExpanding ? null : item.id);
                            setNote('');
                            setPromote(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-border" />
                          {isExpanding ? 'Close' : 'Resolve Item'}
                        </button>
                      )}
                    </div>
                  </div>

                  {isExpanding && !item.resolved && (
                    <div className="mt-3 space-y-2.5 border-t border-border-subtle pt-3">
                      <textarea
                        rows={2}
                        placeholder="Add the client's answer or clarifying details (stored as evidence)..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={promote}
                            onChange={(e) => setPromote(e.target.checked)}
                            className="h-4 w-4 rounded border-border-strong accent-emerald-600 cursor-pointer"
                          />
                          Also move this requirement to <strong>Confirmed</strong>
                        </label>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleResolveSubmit(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                        >
                          {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
