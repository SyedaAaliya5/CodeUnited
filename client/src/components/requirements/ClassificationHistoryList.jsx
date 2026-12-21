import { ArrowRight, History } from 'lucide-react';
import { Card } from '../common/index.js';
import { CLASSIFICATION_META, formatHistoryTime } from './requirementTheme.js';

const ACTION_LABELS = {
  created: 'Added manually',
  extracted: 'Auto-classified',
  reclassified: 'Classification changed',
  resolved: 'Marked resolved',
  reopened: 'Reopened',
  evidence_updated: 'Evidence updated',
};

export function ClassificationHistoryList({ history = [] }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-canvas px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <History className="h-4.5 w-4.5 text-forest-800" />
          <h3 className="font-display text-base font-semibold text-forest-900">
            Classification Change History
          </h3>
        </div>
        <span className="text-xs font-medium tabular-nums text-ink-muted">
          {history.length} update{history.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {history.length === 0 ? (
          <p className="text-xs italic text-ink-muted">
            No classification changes recorded yet. Updates, manual overrides, and resolutions will
            appear here chronologically.
          </p>
        ) : (
          <ol className="space-y-3">
            {history.map((entry) => {
              const prevMeta = entry.previousClassification
                ? CLASSIFICATION_META[entry.previousClassification]
                : null;
              const nextMeta = entry.nextClassification
                ? CLASSIFICATION_META[entry.nextClassification]
                : null;

              return (
                <li
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-canvas/80 p-3.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-forest-900">
                        {entry.requirementTitle}
                      </span>
                      <span className="rounded bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                        {ACTION_LABELS[entry.action] || entry.action}
                      </span>
                    </div>

                    {(prevMeta || nextMeta) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {prevMeta && (
                          <span
                            className={`rounded-full border px-2 py-0.5 font-semibold ${prevMeta.badgeClass}`}
                          >
                            {prevMeta.label}
                          </span>
                        )}
                        {prevMeta && nextMeta && (
                          <ArrowRight className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                        )}
                        {nextMeta && (
                          <span
                            className={`rounded-full border px-2 py-0.5 font-semibold ${nextMeta.badgeClass}`}
                          >
                            {nextMeta.label}
                          </span>
                        )}
                      </div>
                    )}

                    {entry.note && (
                      <p className="text-xs leading-relaxed text-ink-secondary">{entry.note}</p>
                    )}
                  </div>

                  <div className="shrink-0 text-[11px] text-ink-muted sm:text-right">
                    <p className="font-medium text-ink-secondary">{entry.changedBy}</p>
                    <p>{formatHistoryTime(entry.changedAt)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
