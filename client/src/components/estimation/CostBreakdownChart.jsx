import { Card } from '../common/index.js';
import { formatInr } from '../../utils/formatInr.js';

const BAR_PALETTE = [
  'bg-forest-900',
  'bg-emerald-700',
  'bg-emerald-500',
  'bg-teal-600',
  'bg-forest-600',
  'bg-emerald-400',
];

export function CostBreakdownChart({ costBreakdown = [], totalCostInr = 0, totalHours = 0 }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas px-5 py-4 sm:px-6">
        <div>
          <h3 className="font-display text-base font-semibold text-forest-900">
            Cost Breakdown (INR ₹)
          </h3>
          <p className="text-xs text-ink-muted">
            Distribution across design, engineering, integrations, and launch.
          </p>
        </div>
        <span className="font-display text-sm font-bold tabular-nums text-forest-900">
          {formatInr(totalCostInr)}
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* Stacked horizontal proportion bar */}
        <div
          className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface-muted"
          role="img"
          aria-label="Cost distribution stacked bar"
        >
          {costBreakdown.map((item, idx) => (
            <div
              key={item.key}
              title={`${item.label}: ${formatInr(item.costInr)} (${item.percentage}%)`}
              className={`${BAR_PALETTE[idx % BAR_PALETTE.length]} transition-all duration-300`}
              style={{ width: `${item.percentage}%` }}
            />
          ))}
        </div>

        {/* Itemized list */}
        <div className="space-y-3">
          {costBreakdown.map((item, idx) => (
            <div
              key={item.key}
              className="grid grid-cols-12 items-center gap-3 rounded-xl border border-border-subtle bg-canvas/70 px-3.5 py-2.5"
            >
              <div className="col-span-6 flex items-center gap-2.5 sm:col-span-5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${BAR_PALETTE[idx % BAR_PALETTE.length]}`}
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-semibold text-forest-900">{item.label}</span>
              </div>

              <div className="hidden sm:col-span-3 sm:block">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full rounded-full ${BAR_PALETTE[idx % BAR_PALETTE.length]}`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>

              <div className="col-span-2 text-right text-[11px] tabular-nums text-ink-muted">
                {item.hours}h
              </div>

              <div className="col-span-4 text-right text-xs font-bold tabular-nums text-forest-900 sm:col-span-2">
                {formatInr(item.costInr)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle pt-3 text-xs">
          <span className="font-medium text-ink-secondary">Total productive effort</span>
          <span className="font-semibold tabular-nums text-forest-900">
            {totalHours} hours &middot; {formatInr(totalCostInr)}
          </span>
        </div>
      </div>
    </Card>
  );
}
