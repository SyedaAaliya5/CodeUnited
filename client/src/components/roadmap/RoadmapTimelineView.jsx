import { ArrowRight, GitBranch } from 'lucide-react';
import { Card } from '../common/index.js';
import { PRIORITY_STYLES } from './roadmapTheme.js';

const BAR_COLORS = [
  'bg-forest-900',
  'bg-emerald-700',
  'bg-emerald-500',
  'bg-teal-600',
  'bg-forest-600',
  'bg-orange-500',
  'bg-emerald-600',
];

export function RoadmapTimelineView({ phases = [], totalWeeks = 4, onSelectPhase }) {
  const span = Math.max(1, Number(totalWeeks) || 4);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4.5 w-4.5 text-emerald-brand" />
          <div>
            <h3 className="font-display text-base font-semibold text-forest-900">
              Visual Roadmap &amp; Dependencies
            </h3>
            <p className="text-xs text-ink-muted">
              Ordered across {span} week{span === 1 ? '' : 's'}—click any phase to jump straight to
              its tasks.
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto p-5 sm:p-6">
        <div className="min-w-[600px] space-y-2.5">
          <div className="grid grid-cols-12 items-center gap-3 pb-1 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            <div className="col-span-4">Phase &amp; Dependencies</div>
            <div className="col-span-8 flex justify-between">
              <span>W1</span>
              <span>W{Math.max(2, Math.ceil(span / 2))}</span>
              <span>W{span}</span>
            </div>
          </div>

          {phases.map((phase, idx) => {
            const leftPct = Math.max(0, Math.min(92, ((phase.startWeek - 1) / span) * 100));
            const widthPct = Math.max(8, Math.min(100 - leftPct, (phase.durationWeeks / span) * 100));
            const done = (phase.tasks || []).filter((t) => t.status === 'Completed').length;
            const total = (phase.tasks || []).length;

            return (
              <div
                key={phase.id}
                className="grid grid-cols-12 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-emerald-tint/60"
              >
                <div className="col-span-4 min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectPhase?.(phase.id)}
                      className="truncate text-left text-xs font-semibold text-forest-900 hover:text-emerald-hover cursor-pointer"
                    >
                      {idx + 1}. {phase.name}
                    </button>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${PRIORITY_STYLES[phase.priority] || PRIORITY_STYLES.Medium}`}
                    >
                      {phase.priority}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-ink-muted">
                    {phase.dependencies?.length > 0 ? (
                      <>
                        <ArrowRight className="h-2.5 w-2.5 shrink-0" />
                        After: {phase.dependencies.join(', ')}
                      </>
                    ) : (
                      'Kickoff phase (no dependencies)'
                    )}
                  </p>
                </div>

                <div className="relative col-span-8 h-8 rounded-lg bg-surface-muted/80">
                  <button
                    type="button"
                    onClick={() => onSelectPhase?.(phase.id)}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-1 bottom-1 flex items-center justify-center rounded-md px-2 text-[10px] font-semibold text-white transition-all hover:opacity-95 cursor-pointer ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                    title={`${phase.name}: W${phase.startWeek}–W${phase.endWeek} (${done}/${total} tasks done)`}
                  >
                    <span className="truncate">
                      {phase.durationWeeks}w &middot; {done}/{total}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
