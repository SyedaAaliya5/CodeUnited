import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { AssumptionCard } from './AssumptionCard.jsx';
import { AssumptionImpactAnalysis } from './AssumptionImpactAnalysis.jsx';
import { RISK_LEVELS, RISK_META } from './assumptionTheme.js';

export function AssumptionSimulatorModule({
  project,
  isDemo = false,
  onProjectUpdated,
  onJumpToRequirement,
}) {
  const assumptions = useMemo(() => project?.assumptions || [], [project?.assumptions]);
  const [riskFilter, setRiskFilter] = useState('All');
  const [simulating, setSimulating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const filtered = useMemo(
    () =>
      riskFilter === 'All'
        ? assumptions
        : assumptions.filter((a) => a.riskLevel === riskFilter),
    [assumptions, riskFilter]
  );

  const handleSimulate = async () => {
    setSimulating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.simulateAssumptions(project.id);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Hidden assumptions simulated.');
    } catch (err) {
      setError(err.message || 'Unable to simulate assumptions.');
    } finally {
      setSimulating(false);
    }
  };

  const handleUpdate = async (assumptionId, payload) => {
    setBusyId(assumptionId);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.updateAssumption(project.id, assumptionId, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Assumption updated.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not update assumption.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="assumption-sim-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="assumption-sim-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              AI Assumption Simulator
            </h2>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Surface hidden assumptions, simulate best/worst-case impact on cost, time, complexity,
            and scope, and confirm or reject each assumption before kickoff.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={simulating || !project?.originalRequest}
          onClick={handleSimulate}
        >
          {simulating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : assumptions.length > 0 ? (
            <RefreshCw className="h-3.5 w-3.5" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-emerald-border" />
          )}
          {simulating
            ? 'Simulating...'
            : assumptions.length > 0
              ? 'Re-run Simulator'
              : 'Simulate Assumptions'}
        </Button>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {/* Impact Analysis Summary */}
      <AssumptionImpactAnalysis assumptions={assumptions} />

      {/* Risk Filter Pills */}
      {assumptions.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => setRiskFilter('All')}
            aria-pressed={riskFilter === 'All'}
            className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
              riskFilter === 'All'
                ? 'border-forest-900 bg-forest-900 text-white'
                : 'border-border-subtle bg-surface text-ink-secondary hover:border-forest-700/35'
            }`}
          >
            <p className="text-[11px] font-medium opacity-80">All Assumptions</p>
            <p className="font-display text-xl font-bold tabular-nums">{assumptions.length}</p>
          </button>

          {RISK_LEVELS.map((level) => {
            const meta = RISK_META[level];
            const count = assumptions.filter((a) => a.riskLevel === level).length;
            const active = riskFilter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter((prev) => (prev === level ? 'All' : level))}
                aria-pressed={active}
                className={`rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${meta.tileBg} ${meta.cardBorder} ${
                  active ? 'ring-2 ring-forest-900/20' : ''
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${meta.dotColor}`} />
                  <p className="text-[11px] font-semibold text-forest-900">{meta.label}</p>
                </div>
                <p className={`font-display text-xl font-bold tabular-nums ${meta.countText}`}>
                  {count}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Assumption Cards */}
      {assumptions.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">No hidden assumptions simulated yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Simulate Assumptions</strong> to identify unspoken risks based on the
            client request and extracted requirements.
          </p>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-6 text-center text-xs text-ink-muted">
          No {riskFilter.toLowerCase()} risk assumptions found.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <AssumptionCard
              key={item.id}
              assumption={item}
              onUpdate={handleUpdate}
              isBusy={busyId === item.id}
              onJumpToRequirement={onJumpToRequirement}
            />
          ))}
        </div>
      )}
    </section>
  );
}
