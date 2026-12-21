import { Check } from 'lucide-react';
import { ANALYSIS_STEP_LABELS } from '../../data/projectOptions.js';

/**
 * Displays the 3-stage project analysis workflow.
 * `currentStep`: 1 = Submit Request active, 2 = Step 1 complete & Step 2 pending/active.
 */
export function AnalysisSteps({ currentStep = 1, completedSteps = [] }) {
  return (
    <ol
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      aria-label="Project analysis progress"
    >
      {ANALYSIS_STEP_LABELS.map((step) => {
        const isDone = completedSteps.includes(step.id);
        const isActive = step.id === currentStep && !isDone;

        return (
          <li
            key={step.id}
            aria-current={isActive ? 'step' : undefined}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
              isActive
                ? 'border-emerald-brand bg-emerald-tint shadow-2xs'
                : isDone
                  ? 'border-emerald-border/70 bg-surface'
                  : 'border-border-subtle bg-surface/70'
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isDone
                  ? 'bg-emerald-brand text-white'
                  : isActive
                    ? 'bg-forest-900 text-emerald-border'
                    : 'border border-border-strong bg-surface-muted text-ink-muted'
              }`}
            >
              {isDone ? <Check className="h-3.5 w-3.5" /> : step.id}
            </span>
            <div className="min-w-0 leading-tight">
              <p
                className={`truncate text-xs font-semibold sm:text-[13px] ${
                  isActive || isDone ? 'text-forest-900' : 'text-ink-muted'
                }`}
              >
                {step.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-ink-muted">{step.subtitle}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
