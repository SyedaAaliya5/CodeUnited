import {
  Check,
  Clock,
  Cpu,
  DollarSign,
  Edit3,
  Layers,
  Link2,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  ASSUMPTION_STATUS_META,
  RISK_LEVELS,
  RISK_META,
} from './assumptionTheme.js';

const SIM_TABS = [
  { id: 'ifCorrect', label: 'If Correct' },
  { id: 'ifIncorrect', label: 'If Incorrect' },
  { id: 'impact', label: 'Project Impact' },
];

export function AssumptionCard({
  assumption,
  onUpdate,
  isBusy,
  onJumpToRequirement,
}) {
  const risk = RISK_META[assumption.riskLevel] || RISK_META.Medium;
  const statusMeta = ASSUMPTION_STATUS_META[assumption.status] || ASSUMPTION_STATUS_META.pending;
  const RiskIcon = risk.icon;

  const [simOpen, setSimOpen] = useState(false);
  const [simTab, setSimTab] = useState('ifCorrect');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    title: assumption.title,
    explanation: assumption.explanation,
    riskLevel: assumption.riskLevel,
    userNote: assumption.userNote || '',
  });

  const handleSaveModify = async () => {
    const ok = await onUpdate(assumption.id, {
      status: 'modified',
      title: draft.title.trim() || assumption.title,
      explanation: draft.explanation.trim(),
      riskLevel: draft.riskLevel,
      userNote: draft.userNote.trim(),
    });
    if (ok) {
      setEditing(false);
    }
  };

  const consequences = assumption.simulation?.consequences || {};
  const confPct = Math.round(assumption.confidenceScore ?? 65);

  return (
    <article
      className={`rounded-2xl border bg-surface p-5 shadow-[var(--shadow-card)] transition-all hover:shadow-[var(--shadow-card-hover)] ${risk.cardBorder}`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-base font-semibold text-forest-900">
              {assumption.title}
            </h4>
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
            {assumption.explanation}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${risk.badgeClass}`}
        >
          <RiskIcon className="h-3.5 w-3.5" />
          {risk.label}
        </span>
      </div>

      {/* Why AI made this assumption + Related requirement + Confidence */}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-canvas p-4 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            Why this assumption was made
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink">{assumption.rationale}</p>
        </div>

        <div className="md:col-span-3">
          <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            Related Requirement
          </p>
          {assumption.relatedRequirementTitle ? (
            <button
              type="button"
              onClick={() => onJumpToRequirement?.(assumption.relatedRequirementId)}
              className="mt-1 inline-flex items-center gap-1 text-left text-xs font-semibold text-emerald-hover hover:text-forest-900 hover:underline cursor-pointer"
            >
              <Link2 className="h-3 w-3 shrink-0" />
              <span className="line-clamp-2">{assumption.relatedRequirementTitle}</span>
            </button>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">General project scope</p>
          )}
        </div>

        <div className="md:col-span-3">
          <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
            Confidence Level
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div
                className={`h-full rounded-full ${
                  assumption.confidenceLevel === 'High'
                    ? 'bg-emerald-600'
                    : assumption.confidenceLevel === 'Medium'
                      ? 'bg-orange-500'
                      : 'bg-red-500'
                }`}
                style={{ width: `${confPct}%` }}
              />
            </div>
            <span className="text-xs font-semibold tabular-nums text-forest-900">
              {assumption.confidenceLevel} ({confPct}%)
            </span>
          </div>
        </div>
      </div>

      {assumption.userNote && !editing && (
        <p className="mt-3 rounded-lg border border-border-subtle bg-surface-ivory px-3 py-2 text-xs text-ink-secondary">
          <span className="font-semibold text-forest-900">Your note:</span> {assumption.userNote}
        </p>
      )}

      {/* Interactive Simulation Drawer */}
      {simOpen && assumption.simulation && (
        <div className="mt-4 overflow-hidden rounded-xl border border-emerald-border/80 bg-emerald-tint/50">
          <div
            className="flex flex-wrap gap-1.5 border-b border-emerald-border/70 bg-surface/80 p-2.5"
            role="tablist"
            aria-label="Simulation scenarios"
          >
            {SIM_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={simTab === tab.id}
                onClick={() => setSimTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  simTab === tab.id
                    ? 'bg-forest-900 text-white'
                    : 'text-ink-secondary hover:bg-surface-muted hover:text-forest-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {simTab === 'ifCorrect' && (
              <div className="rounded-lg border border-emerald-200 bg-surface p-3.5 text-xs leading-relaxed text-ink">
                <p className="mb-1 font-semibold text-emerald-800">
                  If this assumption is correct:
                </p>
                {assumption.simulation.ifCorrect}
              </div>
            )}

            {simTab === 'ifIncorrect' && (
              <div className="rounded-lg border border-red-200 bg-surface p-3.5 text-xs leading-relaxed text-ink">
                <p className="mb-1 font-semibold text-red-800">
                  If this assumption is incorrect:
                </p>
                {assumption.simulation.ifIncorrect}
              </div>
            )}

            {simTab === 'impact' && (
              <div className="space-y-3">
                <p className="rounded-lg border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink">
                  <strong className="text-forest-900">Overall Project Impact:</strong>{' '}
                  {assumption.simulation.overallImpact}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    { icon: DollarSign, label: 'Project Cost', value: consequences.cost },
                    { icon: Clock, label: 'Development Time', value: consequences.time },
                    { icon: Cpu, label: 'Technical Complexity', value: consequences.complexity },
                    { icon: Layers, label: 'Project Scope', value: consequences.scope },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-border-subtle bg-surface p-3"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-forest-900">
                          <Icon className="h-3.5 w-3.5 text-emerald-brand" />
                          {item.label}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                          {item.value || 'No major impact noted.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline Modify Editor */}
      {editing && (
        <div className="mt-4 space-y-3 rounded-xl border border-border-strong bg-surface-ivory p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-forest-900">Title</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-forest-900">Risk Level</label>
              <select
                value={draft.riskLevel}
                onChange={(e) => setDraft((prev) => ({ ...prev, riskLevel: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
              >
                {RISK_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl} Risk
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-forest-900">Explanation</label>
            <textarea
              rows={2}
              value={draft.explanation}
              onChange={(e) => setDraft((prev) => ({ ...prev, explanation: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-forest-900">Note / Client Update</label>
            <input
              type="text"
              placeholder="Explain why you modified this assumption..."
              value={draft.userNote}
              onChange={(e) => setDraft((prev) => ({ ...prev, userNote: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleSaveModify}
              className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60 cursor-pointer"
            >
              {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-border-subtle pt-3.5">
        <button
          type="button"
          onClick={() => setSimOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-border bg-emerald-soft px-3 py-1.5 text-xs font-semibold text-emerald-hover transition-colors hover:bg-emerald-100 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {simOpen ? 'Hide Simulation' : 'Simulate Scenarios'}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy || assumption.status === 'confirmed'}
            onClick={() => onUpdate(assumption.id, { status: 'confirmed' })}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Confirm
          </button>
          <button
            type="button"
            disabled={isBusy || assumption.status === 'rejected'}
            onClick={() => onUpdate(assumption.id, { status: 'rejected' })}
            className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Reject
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setDraft({
                title: assumption.title,
                explanation: assumption.explanation,
                riskLevel: assumption.riskLevel,
                userNote: assumption.userNote || '',
              });
              setEditing((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest-900 disabled:opacity-50 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Modify
          </button>
        </div>
      </div>
    </article>
  );
}
