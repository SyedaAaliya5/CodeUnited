import { useState } from 'react';
import { Card } from '../common/index.js';

const PHASE_COLORS = [
  'bg-forest-900',
  'bg-emerald-700',
  'bg-emerald-500',
  'bg-teal-600',
  'bg-orange-500',
  'bg-forest-700',
];

export function TimelineGanttChart({ timelinePhases = [], durationWeeks = 1 }) {
  const [activeKey, setActiveKey] = useState(timelinePhases[0]?.key || null);
  const totalWeeks = Math.max(1, Number(durationWeeks) || 1);
  const weekTicks = Array.from({ length: Math.min(totalWeeks, 16) }, (_, i) => i + 1);
  const activePhase = timelinePhases.find((p) => p.key === activeKey) || timelinePhases[0];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas px-5 py-4 sm:px-6">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-900">
            Development Timeline (Gantt View)
          </h3>
          <p className="text-xs text-ink-muted">
            Click any phase bar to inspect deliverables and hours across the {totalWeeks}-week
            schedule.
          </p>
        </div>
        <span className="rounded-full border border-emerald-border bg-emerald-soft px-2.5 py-0.5 text-xs font-semibold text-emerald-hover">
          {totalWeeks} week{totalWeeks === 1 ? '' : 's'}
        </span>
      </div>

      <div className="overflow-x-auto p-5 sm:p-6">
        <div className="min-w-[540px] space-y-3">
          {/* Week axis header */}
          <div className="grid grid-cols-12 items-center gap-3 pb-1">
            <div className="col-span-4 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              Phase
            </div>
            <div className="col-span-8 flex justify-between text-[10px] font-semibold text-ink-muted">
              {weekTicks.length <= 12 ? (
                weekTicks.map((w) => <span key={w}>W{w}</span>)
              ) : (
                <>
                  <span>W1</span>
                  <span>W{Math.ceil(totalWeeks / 4)}</span>
                  <span>W{Math.ceil(totalWeeks / 2)}</span>
                  <span>W{Math.ceil((totalWeeks * 3) / 4)}</span>
                  <span>W{totalWeeks}</span>
                </>
              )}
            </div>
          </div>

          {/* Gantt bars */}
          {timelinePhases.map((phase, idx) => {
            const leftPct = Math.max(0, Math.min(94, ((phase.startWeek - 1) / totalWeeks) * 100));
            const widthPct = Math.max(
              6,
              Math.min(100 - leftPct, (phase.durationWeeks / totalWeeks) * 100)
            );
            const isActive = activePhase?.key === phase.key;

            return (
              <div
                key={phase.key}
                className={`grid grid-cols-12 items-center gap-3 rounded-xl px-2 py-2 transition-colors ${
                  isActive ? 'bg-emerald-tint' : 'hover:bg-canvas'
                }`}
              >
                <div className="col-span-4 flex items-center justify-between gap-2 pr-1">
                  <button
                    type="button"
                    onClick={() => setActiveKey(phase.key)}
                    className="truncate text-left text-xs font-semibold text-forest-900 hover:text-emerald-hover cursor-pointer"
                  >
                    {phase.label}
                  </button>
                  <span className="shrink-0 text-[10px] tabular-nums text-ink-muted">
                    {phase.durationWeeks}w
                  </span>
                </div>

                <div className="relative col-span-8 h-7 rounded-lg bg-surface-muted/80">
                  <button
                    type="button"
                    onClick={() => setActiveKey(phase.key)}
                    title={`${phase.label}: Week ${phase.startWeek} – Week ${phase.endWeek} (${phase.hours} hrs)`}
                    className={`absolute top-1 bottom-1 rounded-md transition-all cursor-pointer ${
                      PHASE_COLORS[idx % PHASE_COLORS.length]
                    } ${isActive ? 'ring-2 ring-emerald-brand/40 shadow-sm' : 'opacity-90 hover:opacity-100'}`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    aria-label={`${phase.label}, starts week ${phase.startWeek}, lasts ${phase.durationWeeks} weeks`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected phase detail box */}
        {activePhase && (
          <div className="mt-5 rounded-xl border border-emerald-border/75 bg-emerald-tint/65 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-sm font-semibold text-forest-900">
                {activePhase.label}
              </p>
              <span className="font-semibold text-emerald-hover">
                Week {activePhase.startWeek} – {activePhase.endWeek} &middot; ~{activePhase.hours}{' '}
                hrs
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed text-ink-secondary">{activePhase.description}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
