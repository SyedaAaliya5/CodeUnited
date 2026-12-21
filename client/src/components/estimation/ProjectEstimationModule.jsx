import {
  Calculator,
  Clock,
  Download,
  Gauge,
  IndianRupee,
  Loader2,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card, StatusBadge } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { downloadEstimationReport, formatInr } from '../../utils/formatInr.js';
import { CostBreakdownChart } from './CostBreakdownChart.jsx';
import { EstimationControls } from './EstimationControls.jsx';
import { EstimationFactorsCard } from './EstimationFactorsCard.jsx';
import { EstimationScenarios } from './EstimationScenarios.jsx';
import { TimelineGanttChart } from './TimelineGanttChart.jsx';

export function ProjectEstimationModule({ project, isDemo = false, onProjectUpdated }) {
  const estimation = project?.estimation || null;
  const [generating, setGenerating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.generateEstimation(
        project.id,
        estimation
          ? {
              hourlyRateInr: estimation.hourlyRateInr,
              teamSize: estimation.teamSize,
              selectedScenario: estimation.selectedScenario,
            }
          : {}
      );
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Indicative cost & timeline estimate updated from latest project data.');
    } catch (err) {
      setError(err.message || 'Unable to generate estimate.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdate = async (overrides) => {
    setUpdating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.updateEstimation(project.id, overrides);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Estimate recalculated and saved.');
    } catch (err) {
      setError(err.message || 'Could not recalculate estimate.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section aria-labelledby="estimation-heading" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="estimation-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              Project Cost &amp; Time Estimation
            </h2>
            <StatusBadge tone="amber">Indicative Estimate</StatusBadge>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Indicative planning budget in Indian Rupees (₹) and phased development timeline based on
            your current requirements and assumptions—not a guaranteed quote.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {estimation && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => downloadEstimationReport(project, estimation)}
            >
              <Download className="h-3.5 w-3.5" />
              Download Report
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={generating || !project?.originalRequest}
            onClick={handleGenerate}
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : estimation ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Calculator className="h-3.5 w-3.5 text-emerald-border" />
            )}
            {generating
              ? 'Calculating...'
              : estimation
                ? 'Recalculate from Scope'
                : 'Generate Estimate'}
          </Button>
        </div>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {!estimation ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">
            No cost &amp; time estimate generated yet.
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Generate Estimate</strong> to compute an indicative INR (₹) budget,
            6-category cost breakdown, 3 budget scenarios, and interactive Gantt timeline.
          </p>
        </Card>
      ) : (
        <>
          {/* 5 Core KPI Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Estimated Total Cost</span>
                <IndianRupee className="h-4 w-4 text-emerald-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-forest-900">
                {formatInr(estimation.totalCostInr)}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                ~{estimation.totalHours} hrs at {formatInr(estimation.hourlyRateInr)}/hr
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Development Duration</span>
                <Clock className="h-4 w-4 text-emerald-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-forest-900">
                {estimation.durationWeeks} weeks
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                Includes {estimation.uncertaintyBufferPct}% uncertainty buffer
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Team Members</span>
                <Users className="h-4 w-4 text-emerald-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-forest-900">
                {estimation.teamSize}
              </p>
              <p className="mt-1 truncate text-[11px] text-ink-muted">
                {(estimation.requiredRoles || []).join(', ')}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Expected Complexity</span>
                <Gauge className="h-4 w-4 text-emerald-brand" />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-forest-900">
                {estimation.complexity}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {(estimation.requiredSkills || []).length} key technical skills
              </p>
            </Card>
          </div>

          {/* Required Skills & Team Chips */}
          <Card className="p-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Required Team Roles
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(estimation.requiredRoles || []).map((role) => (
                    <span
                      key={role}
                      className="rounded-lg border border-border-subtle bg-surface-ivory px-2.5 py-1 text-xs font-medium text-forest-900"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Required Technical Skills
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(estimation.requiredSkills || []).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-emerald-border bg-emerald-soft px-2.5 py-1 text-xs font-medium text-emerald-hover"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* 3 Budget Scenarios */}
          <div>
            <h3 className="mb-3 font-display text-sm font-semibold text-forest-900">
              Estimation Scenarios
            </h3>
            <EstimationScenarios
              scenarios={estimation.scenarios}
              selectedScenario={estimation.selectedScenario}
              disabled={updating}
              onSelect={(selectedScenario) => handleUpdate({ selectedScenario })}
            />
          </div>

          {/* Editable Rate / Team / Duration Controls */}
          <EstimationControls
            estimation={estimation}
            saving={updating}
            onApply={handleUpdate}
          />

          {/* Cost Breakdown & Gantt Timeline */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <CostBreakdownChart
                costBreakdown={estimation.costBreakdown}
                totalCostInr={estimation.totalCostInr}
                totalHours={estimation.totalHours}
              />
            </div>
            <div className="xl:col-span-7">
              <TimelineGanttChart
                timelinePhases={estimation.timelinePhases}
                durationWeeks={estimation.durationWeeks}
              />
            </div>
          </div>

          {/* Influencing Factors & AI Explanation */}
          <EstimationFactorsCard
            factors={estimation.factors}
            explanation={estimation.explanation}
            generatedBy={estimation.generatedBy}
          />
        </>
      )}
    </section>
  );
}
