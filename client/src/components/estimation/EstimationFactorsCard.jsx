import { Sparkles } from 'lucide-react';
import { Card, StatusBadge } from '../common/index.js';

const IMPACT_TONE = {
  High: 'red',
  Medium: 'amber',
  Low: 'emerald',
};

export function EstimationFactorsCard({ factors = [], explanation = '', generatedBy = '' }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Influencing Factors */}
      <Card className="p-5 sm:p-6 lg:col-span-7">
        <h3 className="font-display text-base font-semibold text-forest-900">
          Factors Influencing This Estimate
        </h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Derived live from your Requirement Classification and Assumption Simulator states.
        </p>

        <div className="mt-4 space-y-3">
          {factors.map((factor) => (
            <div
              key={factor.label}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-forest-900">{factor.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                  {factor.detail}
                </p>
              </div>
              <StatusBadge tone={IMPACT_TONE[factor.impact] || 'neutral'}>
                {factor.impact}
              </StatusBadge>
            </div>
          ))}
        </div>
      </Card>

      {/* AI Explanation */}
      <Card className="flex flex-col justify-between border-emerald-border/80 bg-emerald-tint/65 p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-900 text-emerald-border">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="font-display text-sm font-semibold text-forest-900">
                Why This Estimate Is Reasonable
              </h3>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink">{explanation}</p>
        </div>

        <p className="mt-5 border-t border-emerald-border/60 pt-3 text-[11px] text-ink-muted">
          Source:{' '}
          <strong className="text-forest-900">
            {generatedBy === 'ai-llm'
              ? 'LLM-assisted narrative with deterministic INR math'
              : generatedBy === 'demo-calculator'
                ? 'Demo Mode indicative calculator'
                : 'Indicative deterministic calculator'}
          </strong>
        </p>
      </Card>
    </div>
  );
}
