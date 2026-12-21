import { ArrowRight, Download, Loader2, Map, Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { exportRoadmapPdf } from '../../utils/exportRoadmapPdf.js';
import { DelayRisksPanel } from './DelayRisksPanel.jsx';
import { RoadmapProgressTracker } from './RoadmapProgressTracker.jsx';
import { isTaskOverdue, PRIORITY_STYLES, TASK_STATUSES } from './roadmapTheme.js';
import { RoadmapTimelineView } from './RoadmapTimelineView.jsx';
import { TaskCard } from './TaskCard.jsx';
import { TaskFormPanel } from './TaskFormPanel.jsx';

const FILTER_OPTIONS = ['All', ...TASK_STATUSES, 'Overdue'];

export function ProjectRoadmapModule({ project, isDemo = false, onProjectUpdated }) {
  const roadmap = project?.roadmap || null;
  const phases = roadmap?.phases || [];

  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [addingTask, setAddingTask] = useState(false);
  const [addPhaseId, setAddPhaseId] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleGenerate = async (preserveManualEdits = true) => {
    setGenerating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.generateRoadmap(project.id, {
        preserveManualEdits,
      });
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Project roadmap updated.');
    } catch (err) {
      setError(err.message || 'Unable to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddTask = async (payload) => {
    setBusyId('new');
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.addRoadmapTask(project.id, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Task added to roadmap.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not add task.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateTask = async (taskId, payload) => {
    setBusyId(taskId);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.updateRoadmapTask(project.id, taskId, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Task updated and progress synced.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not update task.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setBusyId(taskId);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.deleteRoadmapTask(project.id, taskId);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Task deleted from roadmap.');
    } catch (err) {
      setError(err.message || 'Could not delete task.');
    } finally {
      setBusyId(null);
    }
  };

  const filterTask = (task) => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Overdue') return isTaskOverdue(task);
    return task.status === statusFilter;
  };

  const jumpToPhase = (phaseId) => {
    const el = document.getElementById(`roadmap-${phaseId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section aria-labelledby="roadmap-heading" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="roadmap-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              Project Roadmap &amp; Task Planning
            </h2>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            7-phase execution plan connected to your requirements, assumptions, and INR timeline
            estimate. Regenerating preserves all manual and edited tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {roadmap && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAddPhaseId(phases[0]?.id || '');
                  setAddingTask((prev) => !prev);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => exportRoadmapPdf(project, roadmap)}
              >
                <Download className="h-3.5 w-3.5" />
                Export PDF
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={generating}
            onClick={() => handleGenerate(true)}
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : roadmap ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Map className="h-3.5 w-3.5 text-emerald-border" />
            )}
            {generating
              ? 'Generating...'
              : roadmap
                ? 'Regenerate (Keep Edits)'
                : 'Generate Roadmap'}
          </Button>
        </div>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {!roadmap ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">No project roadmap generated yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Generate Roadmap</strong> to organize your project into 7 structured
            development phases with dependencies, tasks, progress tracking, and delay-risk alerts.
          </p>
        </Card>
      ) : (
        <>
          {addingTask && (
            <TaskFormPanel
              phases={phases}
              initialPhaseId={addPhaseId}
              saving={busyId === 'new'}
              onCancel={() => setAddingTask(false)}
              onSubmit={handleAddTask}
            />
          )}

          {/* Progress Tracker */}
          <RoadmapProgressTracker summary={roadmap.summary} />

          {/* Visual Timeline & Dependencies */}
          <RoadmapTimelineView
            phases={phases}
            totalWeeks={roadmap.totalWeeks}
            onSelectPhase={jumpToPhase}
          />

          {/* Delay Risks & Suggestions */}
          <DelayRisksPanel delayRisks={roadmap.summary?.delayRisks || []} />

          {/* Status Filter Strip */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter roadmap tasks">
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(opt)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-forest-900 bg-forest-900 text-white'
                      : 'border-border-subtle bg-surface text-ink-secondary hover:border-emerald-brand/40 hover:text-forest-900'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {/* All 7 Phase Sections */}
          <div className="space-y-5">
            {phases.map((phase, idx) => {
              const visibleTasks = (phase.tasks || []).filter(filterTask);
              const doneCount = (phase.tasks || []).filter((t) => t.status === 'Completed').length;

              return (
                <Card key={phase.id} className="overflow-hidden">
                  <div
                    id={`roadmap-${phase.id}`}
                    className="scroll-mt-24 border-b border-border-subtle bg-surface-ivory px-5 py-4 sm:px-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-[11px] font-bold tracking-wider text-emerald-hover uppercase">
                            Phase {idx + 1}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[phase.priority] || PRIORITY_STYLES.Medium}`}
                          >
                            {phase.priority} Priority
                          </span>
                          <span className="text-[11px] font-medium text-ink-muted">
                            Week {phase.startWeek} – {phase.endWeek} &middot;{' '}
                            {phase.estimatedDurationLabel}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-display text-base font-semibold text-forest-900">
                          {phase.name}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                          {phase.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs font-semibold tabular-nums text-forest-900">
                          {doneCount} / {(phase.tasks || []).length} done
                        </span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setAddPhaseId(phase.id);
                            setAddingTask(true);
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Task
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 border-t border-border-subtle pt-3 text-[11px] text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <ArrowRight className="h-3 w-3 text-emerald-brand" />
                        <strong className="text-forest-900">Dependencies:</strong>{' '}
                        {phase.dependencies?.length > 0
                          ? phase.dependencies.join(', ')
                          : 'None (Start phase)'}
                      </span>
                      <span>
                        <strong className="text-forest-900">Expected Outcome:</strong>{' '}
                        {phase.expectedOutcome}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 p-4 sm:p-5">
                    {visibleTasks.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border-strong bg-canvas px-4 py-5 text-center text-xs italic text-ink-muted">
                        {statusFilter === 'All'
                          ? 'No tasks in this phase yet.'
                          : `No ${statusFilter.toLowerCase()} tasks in this phase.`}
                      </p>
                    ) : (
                      visibleTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          isBusy={busyId === task.id}
                          onUpdate={handleUpdateTask}
                          onDelete={handleDeleteTask}
                        />
                      ))
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
