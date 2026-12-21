import { BarChart3, Clock, Cpu, DollarSign, Layers } from 'lucide-react';
import { Card } from '../common/index.js';
import { RISK_LEVELS, RISK_META } from './assumptionTheme.js';

export function AssumptionImpactAnalysis({ assumptions = [] }) {
  const total = assumptions.length;
  const counts = {
    High: assumptions.filter((a) => a.riskLevel === 'High').length,
    Medium: assumptions.filter((a) => a.riskLevel === 'Medium').length,
    Low: assumptions.filter((a) => a.riskLevel === 'Low').length,
  };

  const confirmed = assumptions.filter((a) => a.status === 'confirmed').length;
  const rejected = assumptions.filter((a) => a.status === 'rejected').length;
  const modified = assumptions.filter((a) => a.status === 'modified').length;
  const pending = assumptions.filter((a) => a.status === 'pending').length;

  const openHighRisk = assumptions.filter(
    (a) => a.riskLevel === 'High' && (a.status === 'pending' || a.status === 'rejected')
  ).length;
  const openMediumRisk = assumptions.filter(
    (a) => a.riskLevel === 'Medium' && a.status === 'pending'
  ).length;

  let posture = {
    label: 'Low Exposure',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    note: 'Most assumptions are either low risk or verified with your team.',
  };

  if (total === 0) {
    posture = {
      label: 'Not Simulated',
      className: 'bg-surface-muted text-ink-secondary border-border-subtle',
      note: 'Run the assumption simulator to assess risk posture.',
    };
  } else if (openHighRisk >= 1) {
    posture = {
      label: 'Elevated Risk',
      className: 'bg-red-100 text-red-800 border-red-300',
      note: `${openHighRisk} high-risk assumption${openHighRisk === 1 ? ' is' : 's are'} still pending or rejected—confirm with the client before locking a quote.`,
    };
  } else if (openMediumRisk >= 1) {
    posture = {
      label: 'Moderate Risk',
      className: 'bg-orange-100 text-orange-800 border-orange-300',
      note: `${openMediumRisk} medium-risk assumption${openMediumRisk === 1 ? ' needs' : 's need'} review to avoid mid-sprint rework.`,
    };
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface-ivory px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
            <BarChart3 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-forest-900">
              Assumption Impact Analysis
            </h3>
            <p className="text-xs text-ink-muted">
              Combined risk exposure and potential consequences across your project.
            </p>
          </div>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${posture.className}`}>
          {posture.label}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
        {/* Risk Distribution */}
        <div className="space-y-3 lg:col-span-5">
          <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
            Risk Breakdown
          </p>
          {RISK_LEVELS.map((level) => {
            const meta = RISK_META[level];
            const pct = total === 0 ? 0 : Math.round((counts[level] / total) * 100);
            return (
              <div key={level} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-forest-900">{meta.label}</span>
                  <span className="font-semibold tabular-nums text-ink-secondary">
                    {counts[level]} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          <p className="pt-1 text-xs leading-relaxed text-ink-secondary">{posture.note}</p>
        </div>

        {/* Decision Counts + 4-Axis Impact Summary */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Confirmed', value: confirmed, color: 'text-emerald-700' },
              { label: 'Rejected', value: rejected, color: 'text-red-700' },
              { label: 'Modified', value: modified, color: 'text-orange-700' },
              { label: 'Pending', value: pending, color: 'text-forest-900' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-border-subtle bg-canvas px-3 py-2.5"
              >
                <p className="text-[11px] font-medium text-ink-muted">{stat.label}</p>
                <p className={`mt-0.5 font-display text-xl font-bold tabular-nums ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              {
                icon: DollarSign,
                label: 'Cost Exposure',
                value:
                  openHighRisk > 0
                    ? 'Significant quote variance likely if high-risk items fail.'
                    : 'Controlled—confirm remaining optional items.',
              },
              {
                icon: Clock,
                label: 'Timeline Exposure',
                value:
                  openHighRisk > 0
                    ? 'High potential for multi-day to multi-week schedule slips.'
                    : 'Manageable within normal buffer windows.',
              },
              {
                icon: Cpu,
                label: 'Technical Complexity',
                value:
                  counts.High > 0
                    ? 'Auth, payments, or hosting decisions affect core architecture.'
                    : 'Low architectural uncertainty.',
              },
              {
                icon: Layers,
                label: 'Scope Stability',
                value:
                  rejected > 0
                    ? `${rejected} rejected assumption${rejected === 1 ? '' : 's'} require updated scope boundaries.`
                    : 'Keep confirmed assumptions locked in the project brief.',
              },
            ].map((axis) => {
              const Icon = axis.icon;
              return (
                <div
                  key={axis.label}
                  className="rounded-xl border border-border-subtle bg-canvas/80 p-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-forest-900">
                    <Icon className="h-3.5 w-3.5 text-emerald-brand" />
                    {axis.label}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                    {axis.value}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
