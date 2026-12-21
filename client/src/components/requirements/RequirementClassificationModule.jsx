import { Loader2, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { AddRequirementForm } from './AddRequirementForm.jsx';
import { ClassificationHistoryList } from './ClassificationHistoryList.jsx';
import { MissingInfoChecklist } from './MissingInfoChecklist.jsx';
import { RequirementCard } from './RequirementCard.jsx';
import { CLASSIFICATION_META, CLASSIFICATIONS } from './requirementTheme.js';

export function RequirementClassificationModule({
  project,
  isDemo = false,
  onProjectUpdated,
}) {
  const requirements = useMemo(() => project?.requirements || [], [project?.requirements]);
  const history = project?.classificationHistory || [];

  const [classifying, setClassifying] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [focusCategory, setFocusCategory] = useState('All');

  const grouped = useMemo(
    () => ({
      Confirmed: requirements.filter((r) => r.classification === 'Confirmed'),
      Unclear: requirements.filter((r) => r.classification === 'Unclear'),
      Missing: requirements.filter((r) => r.classification === 'Missing'),
    }),
    [requirements]
  );

  const visibleCategories =
    focusCategory === 'All' ? CLASSIFICATIONS : [focusCategory];

  const handleClassify = async () => {
    setClassifying(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.classifyRequirements(project.id);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Requirements extracted and classified.');
    } catch (err) {
      setError(err.message || 'Unable to classify requirements right now.');
    } finally {
      setClassifying(false);
    }
  };

  const handleAdd = async (payload) => {
    setAdding(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.addRequirement(project.id, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Requirement added and logged in classification history.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not add requirement.');
      return false;
    } finally {
      setAdding(false);
    }
  };

  const handleReclassify = async (reqId, payload) => {
    setBusyId(reqId);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.updateRequirement(project.id, reqId, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Classification updated and recorded in history.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not update classification.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleResolve = async (reqId, payload) => {
    setBusyId(reqId);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.toggleResolveRequirement(project.id, reqId, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Requirement status updated.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not update resolution status.');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="req-classification-heading" className="space-y-6">
      {/* Module Header & Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="req-classification-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              Requirement Classification &amp; Evidence Tracking
            </h2>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Every extracted requirement is classified as Confirmed (Green), Unclear (Orange), or
            Missing (Red) with supporting evidence and full change history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Requirement
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={classifying || !project?.originalRequest}
            onClick={handleClassify}
          >
            {classifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : requirements.length > 0 ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-emerald-border" />
            )}
            {classifying
              ? 'Classifying...'
              : requirements.length > 0
                ? 'Re-run Classification'
                : 'Extract & Classify'}
          </Button>
        </div>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {showAddForm && (
        <AddRequirementForm
          onAdd={handleAdd}
          onCancel={() => setShowAddForm(false)}
          saving={adding}
        />
      )}

      {/* 3 Visually Distinct Summary Filter Tiles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {CLASSIFICATIONS.map((key) => {
          const meta = CLASSIFICATION_META[key];
          const Icon = meta.icon;
          const count = grouped[key].length;
          const isFocused = focusCategory === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setFocusCategory((prev) => (prev === key ? 'All' : key))}
              aria-pressed={isFocused}
              className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${meta.sectionBg} ${meta.sectionBorder} ${
                isFocused ? meta.tileActive : 'hover:shadow-sm'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${meta.accentDot}`} aria-hidden="true" />
                  <span className={`font-display text-sm font-semibold ${meta.headerText}`}>
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-ink-secondary">{meta.subtitle}</p>
              </div>
              <div className="flex items-center gap-2 pl-3">
                <span className={`font-display text-2xl font-bold tabular-nums ${meta.countText}`}>
                  {count}
                </span>
                <Icon className={`h-5 w-5 ${meta.iconColor}`} />
              </div>
            </button>
          );
        })}
      </div>

      {focusCategory !== 'All' && (
        <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs">
          <span className="text-ink-secondary">
            Showing only <strong className="text-forest-900">{focusCategory}</strong> requirements.
          </span>
          <button
            type="button"
            onClick={() => setFocusCategory('All')}
            className="font-semibold text-emerald-hover hover:underline cursor-pointer"
          >
            Show all 3 categories
          </button>
        </div>
      )}

      {/* Three Visually Distinct Category Sections */}
      {requirements.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">No requirements classified yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Extract &amp; Classify</strong> to automatically extract Confirmed,
            Unclear, and Missing requirements from the client&rsquo;s original request—or add
            requirements manually.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {visibleCategories.map((key) => {
            const meta = CLASSIFICATION_META[key];
            const Icon = meta.icon;
            const items = grouped[key];

            return (
              <div
                key={key}
                className={`overflow-hidden rounded-2xl border ${meta.sectionBorder} ${meta.sectionBg}`}
              >
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5 ${meta.sectionBorder} ${meta.headerBg}`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4.5 w-4.5 ${meta.iconColor}`} />
                    <div>
                      <h3 className={`font-display text-sm font-semibold ${meta.headerText}`}>
                        {meta.label} Requirements
                      </h3>
                      <p className="text-[11px] text-ink-secondary">{meta.subtitle}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${meta.badgeClass}`}
                  >
                    {items.length}
                  </span>
                </div>

                <div className="space-y-3 p-4 sm:p-5">
                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border-strong bg-surface/70 px-4 py-5 text-center text-xs italic text-ink-muted">
                      No {meta.label.toLowerCase()} requirements right now.
                    </p>
                  ) : (
                    items.map((req) => (
                      <RequirementCard
                        key={req.id}
                        requirement={req}
                        onReclassify={handleReclassify}
                        onToggleResolve={handleToggleResolve}
                        busyId={busyId}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Missing Information Checklist */}
      <MissingInfoChecklist
        requirements={requirements}
        onToggleResolve={handleToggleResolve}
        busyId={busyId}
      />

      {/* Change History Audit Trail */}
      <ClassificationHistoryList history={history} />
    </section>
  );
}
