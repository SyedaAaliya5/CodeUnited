import { Check } from 'lucide-react';
import { EXPERIENCE_LEVELS } from '../../data/profileOptions.js';

export function ExperienceSelector({ value, onChange, error }) {
  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        role="radiogroup"
        aria-label="Overall experience level"
      >
        {EXPERIENCE_LEVELS.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer ${
                active
                  ? 'border-emerald-brand bg-emerald-tint shadow-xs ring-1 ring-emerald-brand/30'
                  : 'border-border-subtle bg-canvas/70 hover:border-emerald-brand/40 hover:bg-surface'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-forest-900">
                  {option.value}
                </span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? 'border-emerald-brand bg-emerald-brand text-white'
                      : 'border-border-strong bg-surface'
                  }`}
                  aria-hidden="true"
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs font-medium text-status-red-text">{error}</p>}
    </div>
  );
}
