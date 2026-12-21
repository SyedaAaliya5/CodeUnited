import {
  AlertTriangle,
  ArrowRight,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card, StatusBadge } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { exportReadinessPdf } from '../../utils/exportReadinessPdf.js';
import { ReadinessCategoriesCard } from './ReadinessCategoriesCard.jsx';
import { ReadinessGauge } from './ReadinessGauge.jsx';
import { ScoreComparisonCard } from './ScoreComparisonCard.jsx';
import { ValidationChecklistCard } from './ValidationChecklistCard.jsx';

export function ProjectReadinessModule({
  project,
  isDemo = false,
  onProjectUpdated,
  onJumpToTab,
}) {
  const readiness = project?.readiness || null;
  const [evaluating, setEvaluating] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleEvaluate = async () => {
    setEvaluating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.evaluateReadiness(project.id);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Readiness score recalculated from live project data.');
    } catch (err) {
      setError(err.message || 'Could not evaluate readiness.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleToggleChecklist = async (itemKey, completed) => {
    setBusyKey(itemKey);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.toggleReadinessChecklist(
        project.id,
        itemKey,
        completed
      );
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Validation checklist updated.');
    } catch (err) {
      setError(err.message || 'Could not update checklist item.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section aria-labelledby="readiness-heading" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="readiness-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              Project Readiness Score &amp; Final Validation
            </h2>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Real-time evaluation across requirements, assumptions, feasibility, budget, timeline,
            and roadmap. Automatically recalculates whenever project data changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {readiness && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => exportReadinessPdf(project, readiness)}
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={evaluating}
            onClick={handleEvaluate}
          >
            {evaluating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {evaluating ? 'Evaluating...' : readiness ? 'Recalculate Score' : 'Calculate Readiness'}
          </Button>
        </div>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {!readiness ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">Readiness not evaluated yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Calculate Readiness</strong> to score this project across all 7 validation
            dimensions using your real requirements, assumptions, estimates, and roadmap.
          </p>
        </Card>
      ) : (
        <>
          {/* Hero Row: Circular Gauge + Previous vs Current + Final Summary */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="flex items-center justify-center p-6 lg:col-span-4">
              <ReadinessGauge score={readiness.score} level={readiness.level} />
            </Card>

            <div className="flex flex-col gap-5 lg:col-span-8">
              <ScoreComparisonCard readiness={readiness} />

              <Card className="flex-1 border-emerald-border/80 bg-emerald-tint/65 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-900 text-emerald-border">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-forest-900">
                    Final Readiness Summary
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink">{readiness.summary}</p>
                {readiness.cappedByCriticalGap && (
                  <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                    Score is capped below 80 because high-priority missing requirements are still
                    unresolved.
                  </p>
                )}
              </Card>
            </div>
          </div>

          {/* Biggest Blockers + Actionable Recommendations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="p-5 sm:p-6">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <h3 className="font-display text-base font-semibold text-forest-900">
                  Biggest Issues Preventing 100%
                </h3>
              </div>
              {(readiness.blockers || []).length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>No critical blockers remain. The project is ready for development!</span>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {readiness.blockers.map((b) => (
                    <li
                      key={b.title}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-xs font-semibold text-forest-900">{b.title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                          {b.detail}
                        </p>
                      </div>
                      <StatusBadge tone={b.severity === 'High' ? 'red' : b.severity === 'Medium' ? 'amber' : 'neutral'}>
                        {b.severity}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 sm:p-6">
              <h3 className="mb-3 font-display text-base font-semibold text-forest-900">
                Actionable Recommendations
              </h3>
              {(readiness.recommendations || []).length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Everything looks well-prepared. Export the PDF assessment to share with your
                  client or team.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {readiness.recommendations.map((rec) => (
                    <li
                      key={rec.title}
                      className="rounded-xl border border-emerald-border/70 bg-emerald-tint/50 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-forest-900">{rec.title}</p>
                        <span className="rounded bg-emerald-soft px-2 py-0.5 text-[10px] font-bold text-emerald-hover">
                          {rec.impactPoints}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                        {rec.action}
                      </p>
                      {onJumpToTab && rec.targetTab && (
                        <button
                          type="button"
                          onClick={() => onJumpToTab(rec.targetTab)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-hover hover:text-forest-900 cursor-pointer"
                        >
                          Open module <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* 7 Category Breakdown + 7 Final Validation Checklist Items */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ReadinessCategoriesCard categories={readiness.categories} />
            </div>
            <div className="xl:col-span-5">
              <ValidationChecklistCard
                checklist={readiness.checklist}
                onToggle={handleToggleChecklist}
                busyKey={busyKey}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
