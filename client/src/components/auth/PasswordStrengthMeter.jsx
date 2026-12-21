import { Check } from 'lucide-react';
import { evaluatePasswordStrength } from '../../utils/passwordStrength.js';

const BAR_COLORS = {
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  'emerald-mid': 'bg-emerald-bright',
  emerald: 'bg-emerald-brand',
  neutral: 'bg-surface-muted',
};

const LABEL_COLORS = {
  red: 'text-status-red-text',
  amber: 'text-status-amber-text',
  'emerald-mid': 'text-emerald-hover',
  emerald: 'text-emerald-hover',
  neutral: 'text-ink-muted',
};

export function PasswordStrengthMeter({ password, showChecklist = true }) {
  if (!password) return null;

  const { score, label, tone, results } = evaluatePasswordStrength(password);

  return (
    <div className="mt-2.5 space-y-2.5" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((segment) => (
            <div
              key={segment}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                segment <= score ? BAR_COLORS[tone] : 'bg-surface-muted'
              }`}
            />
          ))}
        </div>
        <span className={`min-w-[46px] text-right text-xs font-semibold ${LABEL_COLORS[tone]}`}>
          {label}
        </span>
      </div>

      {showChecklist && (
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {results.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                rule.met ? 'font-medium text-emerald-hover' : 'text-ink-muted'
              }`}
            >
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                  rule.met
                    ? 'border-emerald-brand bg-emerald-soft text-emerald-hover'
                    : 'border-border-strong bg-surface'
                }`}
                aria-hidden="true"
              >
                {rule.met && <Check className="h-2.5 w-2.5" />}
              </span>
              {rule.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
