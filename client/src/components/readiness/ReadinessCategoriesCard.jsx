import { Card } from '../common/index.js';
import { getBarColorByPct } from './readinessTheme.js';

export function ReadinessCategoriesCard({ categories = [] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border-subtle bg-canvas px-5 py-4 sm:px-6">
        <h3 className="font-display text-base font-semibold text-forest-900">
          Detailed Evaluation Breakdown
        </h3>
        <p className="text-xs text-ink-muted">
          Weighted across 7 project readiness dimensions totaling 100 points.
        </p>
      </div>

      <div className="divide-y divide-border-subtle">
        {categories.map((cat) => {
          const barClass = getBarColorByPct(cat.percentage);
          return (
            <div key={cat.key} className="space-y-2 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-forest-900">{cat.label}</span>
                <div className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="font-bold text-forest-900">
                    {cat.score} / {cat.maxScore}
                  </span>
                  <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {cat.percentage}%
                  </span>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">{cat.explanation}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
