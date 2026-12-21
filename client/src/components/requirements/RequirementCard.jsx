import { Check, Loader2, Quote, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import {
  CLASSIFICATION_META,
  CLASSIFICATIONS,
  CONFIDENCE_BAR_COLOR,
} from './requirementTheme.js';

export function RequirementCard({
  requirement,
  onReclassify,
  onToggleResolve,
  busyId,
}) {
  const meta = CLASSIFICATION_META[requirement.classification] || CLASSIFICATION_META.Unclear;
  const Icon = meta.icon;
  const isBusy = busyId === requirement.id;

  const [editingNote, setEditingNote] = useState(false);
  const [selectedClass, setSelectedClass] = useState(requirement.classification);
  const [reasonNote, setReasonNote] = useState('');

  const handleClassSelectChange = async (event) => {
    const nextClass = event.target.value;
    setSelectedClass(nextClass);
    if (nextClass === requirement.classification) {
      setEditingNote(false);
      return;
    }
    setEditingNote(true);
  };

  const handleConfirmReclassify = async () => {
    if (selectedClass === requirement.classification) {
      setEditingNote(false);
      return;
    }
    const ok = await onReclassify(requirement.id, {
      classification: selectedClass,
      note: reasonNote.trim(),
    });
    if (ok) {
      setEditingNote(false);
      setReasonNote('');
    }
  };

  const handleCancelReclassify = () => {
    setSelectedClass(requirement.classification);
    setReasonNote('');
    setEditingNote(false);
  };

  const confidencePct = Math.round(requirement.confidenceScore ?? 65);
  const barColor = CONFIDENCE_BAR_COLOR[requirement.confidenceLevel] || 'bg-orange-500';

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-4 shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-card-hover)]">
      {/* Top row: Title + Status Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-sm font-semibold text-forest-900 sm:text-[15px]">
              {requirement.title}
            </h4>
            {requirement.resolved && requirement.classification !== 'Confirmed' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                <Check className="h-2.5 w-2.5" /> Resolved
              </span>
            )}
          </div>
          {requirement.description && (
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {requirement.description}
            </p>
          )}
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
        >
          <Icon className="h-3.5 w-3.5" />
          {meta.label}
        </span>
      </div>

      {/* Supporting Evidence */}
      <div className="rounded-lg bg-canvas px-3 py-2.5">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
          <Quote className="h-3 w-3" />
          <span>Supporting Evidence &middot; {requirement.source || 'Original Request'}</span>
        </div>
        {requirement.evidenceQuote ? (
          <blockquote
            className={`mt-1.5 border-l-2 pl-2.5 text-xs leading-relaxed text-ink italic ${meta.quoteBorder}`}
          >
            &ldquo;{requirement.evidenceQuote}&rdquo;
          </blockquote>
        ) : (
          <p className="mt-1 text-xs italic text-red-700/80">
            No supporting client statement found in the original request.
          </p>
        )}
        {requirement.resolutionNote && requirement.resolutionNote !== requirement.evidenceQuote && (
          <p className="mt-2 border-t border-border-subtle pt-2 text-xs text-emerald-800">
            <span className="font-semibold">Clarification note:</span> {requirement.resolutionNote}
          </p>
        )}
      </div>

      {/* Confidence Meter + Manual Controls */}
      <div className="flex flex-col gap-3 border-t border-border-subtle pt-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Confidence indicator */}
        <div className="flex items-center gap-2.5 sm:min-w-[180px]">
          <span className="text-[11px] font-medium text-ink-muted whitespace-nowrap">
            Confidence: <strong className="text-ink">{requirement.confidenceLevel}</strong>
          </span>
          <div className="h-1.5 flex-1 min-w-[52px] overflow-hidden rounded-full bg-surface-muted">
            <div
              className={`h-full rounded-full ${barColor}`}
              style={{ width: `${confidencePct}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold tabular-nums text-ink-secondary">
            {confidencePct}%
          </span>
        </div>

        {/* Manual reclassify + resolve actions */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor={`classify-${requirement.id}`}>
            Change classification for {requirement.title}
          </label>
          <select
            id={`classify-${requirement.id}`}
            value={selectedClass}
            disabled={isBusy}
            onChange={handleClassSelectChange}
            className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-forest-900 focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20 disabled:opacity-60 cursor-pointer"
          >
            {CLASSIFICATIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          {requirement.classification !== 'Confirmed' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                onToggleResolve(requirement.id, {
                  resolved: !requirement.resolved,
                  resolutionNote: '',
                  promoteToConfirmed: false,
                })
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer ${
                requirement.resolved
                  ? 'border-border-strong bg-surface text-ink-secondary hover:bg-surface-muted'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              {isBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : requirement.resolved ? (
                <RotateCcw className="h-3 w-3" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              {requirement.resolved ? 'Reopen' : 'Mark Resolved'}
            </button>
          )}
        </div>
      </div>

      {/* Inline reason prompt when manually changing classification */}
      {editingNote && (
        <div className="flex flex-col gap-2 rounded-lg border border-border-strong bg-surface-ivory p-3 sm:flex-row sm:items-center">
          <input
            type="text"
            placeholder={`Optional note for changing to ${selectedClass}...`}
            value={reasonNote}
            onChange={(e) => setReasonNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirmReclassify();
              }
            }}
            className="flex-1 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleConfirmReclassify}
              className="rounded-lg bg-forest-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60 cursor-pointer"
            >
              {isBusy ? 'Saving...' : 'Save Change'}
            </button>
            <button
              type="button"
              onClick={handleCancelReclassify}
              className="rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
