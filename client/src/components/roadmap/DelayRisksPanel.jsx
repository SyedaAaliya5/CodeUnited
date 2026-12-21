import { AlertOctagon, CheckCircle2, Lightbulb } from 'lucide-react';
import { Card } from '../common/index.js';
import { TASK_STATUS_STYLES } from './roadmapTheme.js';

export function DelayRisksPanel({ delayRisks = [] }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-ivory px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <AlertOctagon
            className={`h-4.5 w-4.5 ${delayRisks.length > 0 ? 'text-red-500' : 'text-emerald-brand'}`}
          />
          <div>
            <h3 className="font-display text-base font-semibold text-forest-900">
              Delay Risk Detection &amp; Suggestions
            </h3>
            <p className="text-xs text-ink-muted">
              Flags blocked, overdue, or high-risk tasks that could slip the delivery timeline.
            </p>
          </div>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            delayRisks.length > 0
              ? 'border-red-300 bg-red-100 text-red-800'
              : 'border-emerald-300 bg-emerald-100 text-emerald-800'
          }`}
        >
          {delayRisks.length} flagged
        </span>
      </div>

      <div className="p-5 sm:p-6">
        {delayRisks.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <p>No blocked, overdue, or delay-risk tasks detected right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {delayRisks.map((risk) => (
              <div
                key={risk.taskId}
                className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50/45 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-forest-900">{risk.taskTitle}</p>
                    <p className="text-[11px] text-ink-muted">
                      {risk.phaseName} &middot; {risk.assignee || 'Unassigned'}
                      {risk.deadline ? ` · Due ${risk.deadline}` : ''}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      risk.isOverdue
                        ? 'border-red-300 bg-red-100 text-red-800'
                        : TASK_STATUS_STYLES[risk.status] || ''
                    }`}
                  >
                    {risk.isOverdue ? 'Overdue' : risk.status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-red-900/90">{risk.reason}</p>

                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-surface p-2.5 text-xs text-ink-secondary">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong className="text-forest-900">Suggestion:</strong> {risk.suggestion}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
