import { Check } from 'lucide-react';
import { formatInr } from '../../utils/formatInr.js';

const SCENARIO_KEYS = ['minimum', 'recommended', 'premium'];

export function EstimationScenarios({ scenarios, selectedScenario, onSelect, disabled }) {
  if (!scenarios) return null;

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      {SCENARIO_KEYS.map((key) => {
        const scenario = scenarios[key];
        if (!scenario) return null;
        const active = selectedScenario === key;
        const isRecommended = key === 'recommended';

        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(key)}
            aria-pressed={active}
            className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer disabled:opacity-60 ${
              active
                ? 'border-emerald-brand bg-emerald-tint shadow-[var(--shadow-card-hover)] ring-2 ring-emerald-brand/25'
                : 'border-border-subtle bg-surface shadow-[var(--shadow-card)] hover:border-emerald-brand/45'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-forest-900">
                  {scenario.label}
                </span>
                {isRecommended ? (
                  <span className="rounded-full border border-emerald-border bg-emerald-soft px-2 py-0.5 text-[10px] font-bold text-emerald-hover uppercase">
                    Recommended
                  </span>
                ) : active ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-brand text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : null}
              </div>

              <p className="mt-3 font-display text-2xl font-bold tabular-nums text-forest-900">
                {formatInr(scenario.totalCostInr)}
              </p>
              <p className="mt-1 text-xs font-medium text-ink-muted">
                ~{scenario.durationWeeks} week{scenario.durationWeeks === 1 ? '' : 's'} &middot;{' '}
                {scenario.bufferPct}% risk buffer
              </p>
            </div>

            <p className="mt-3 border-t border-border-subtle pt-3 text-xs leading-relaxed text-ink-secondary">
              {scenario.note}
            </p>
          </button>
        );
      })}
    </div>
  );
}
