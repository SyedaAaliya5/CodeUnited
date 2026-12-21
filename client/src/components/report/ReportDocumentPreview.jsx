import { AlertCircle, CheckCircle2, MessageSquareWarning } from 'lucide-react';
import { formatInr } from '../../utils/formatInr.js';
import { Card, StatusBadge } from '../common/index.js';
import { FINAL_STATUS_META } from './reportSections.js';

export function ReportDocumentPreview({ report }) {
  const inc = report.includedSections || {};
  const s = report.sections || {};
  const cr = report.clarificationReport || {};
  const est = s.costEstimation;
  const rd = s.readinessScore;
  const statusMeta =
    FINAL_STATUS_META[report.projectStatus] || FINAL_STATUS_META['Requires Further Planning'];

  return (
    <Card className="overflow-hidden border-border-strong shadow-[var(--shadow-card-hover)]">
      {/* Document Cover Header */}
      <div className="bg-forest-900 px-6 py-8 text-white sm:px-9">
        {report.logoDataUrl && (
          <img
            src={report.logoDataUrl}
            alt="Company logo"
            className="mb-4 max-h-12 max-w-[160px] rounded-md bg-white p-1.5 object-contain"
          />
        )}
        <p className="text-[11px] font-bold tracking-widest text-emerald-border uppercase">
          {report.companyName} &middot; Final Project Report
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {report.title}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75">
          <span>
            Client: <strong className="text-white">{report.clientName}</strong>
          </span>
          <span>
            Date: <strong className="text-white">{report.reportDate}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {report.projectStatus}
          </span>
        </div>
      </div>

      <div className="divide-y divide-border-subtle px-6 py-6 sm:px-9">
        {/* Executive Summary */}
        <section className="pb-6">
          <h3 className="font-display text-base font-semibold text-forest-900">Executive Summary</h3>
          <p className="mt-2.5 rounded-xl border border-emerald-border bg-emerald-tint p-4 text-sm leading-relaxed text-ink">
            {report.executiveSummary}
          </p>
        </section>

        {/* Project Overview */}
        {inc.overview !== false && (
          <section className="py-6">
            <h3 className="font-display text-base font-semibold text-forest-900">Project Overview</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { k: 'Category', v: s.overview?.category },
                { k: 'Project Type', v: s.overview?.projectType },
                { k: 'Expected Timeline', v: s.overview?.expectedTimeline },
                {
                  k: 'Readiness Score',
                  v:
                    s.overview?.readinessScore !== null && s.overview?.readinessScore !== undefined
                      ? `${s.overview.readinessScore}/100`
                      : '—',
                },
              ].map((item) => (
                <div key={item.k} className="rounded-xl border border-border-subtle bg-canvas p-3.5">
                  <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                    {item.k}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-forest-900">{item.v || '—'}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Client Requirements */}
        {inc.clientRequirements !== false && (
          <section className="py-6">
            <h3 className="font-display text-base font-semibold text-forest-900">
              Client Requirements (Original Statement)
            </h3>
            <blockquote className="mt-3 whitespace-pre-wrap rounded-xl border-l-4 border-emerald-brand bg-canvas px-4 py-3 text-xs leading-relaxed text-ink italic">
              {s.clientRequirements?.originalRequest || 'No original request recorded.'}
            </blockquote>
            {s.clientRequirements?.additionalContext && (
              <p className="mt-2.5 text-xs text-ink-secondary">
                <strong className="text-forest-900">Additional Context:</strong>{' '}
                {s.clientRequirements.additionalContext}
              </p>
            )}
          </section>
        )}

        {/* Requirement Classification */}
        {inc.requirementClassification !== false && (
          <section className="py-6">
            <h3 className="font-display text-base font-semibold text-forest-900">
              Confirmed, Unclear &amp; Missing Requirements
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                {
                  title: 'Confirmed',
                  list: s.requirementClassification?.confirmed || [],
                  cls: 'border-emerald-200 bg-emerald-50/60 text-emerald-900',
                },
                {
                  title: 'Unclear',
                  list: s.requirementClassification?.unclear || [],
                  cls: 'border-orange-200 bg-orange-50/60 text-orange-950',
                },
                {
                  title: 'Missing',
                  list: s.requirementClassification?.missing || [],
                  cls: 'border-red-200 bg-red-50/60 text-red-950',
                },
              ].map((col) => (
                <div key={col.title} className={`rounded-xl border p-4 ${col.cls}`}>
                  <p className="text-xs font-bold">
                    {col.title} ({col.list.length})
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {col.list.map((r) => (
                      <li key={r.id}>&bull; {r.title}</li>
                    ))}
                    {col.list.length === 0 && <li className="italic opacity-70">None</li>}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Evidence Tracking */}
        {inc.evidenceTracking !== false && (s.evidenceTracking || []).length > 0 && (
          <section className="py-6">
            <h3 className="font-display text-base font-semibold text-forest-900">
              Evidence Tracking
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-border-subtle bg-canvas text-[10px] uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5">Requirement</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Supporting Quote</th>
                    <th className="px-3 py-2.5">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {s.evidenceTracking.map((e) => (
                    <tr key={e.id}>
                      <td className="px-3 py-2.5 font-medium text-forest-900">{e.title}</td>
                      <td className="px-3 py-2.5">{e.classification}</td>
                      <td className="px-3 py-2.5 italic text-ink-secondary">
                        {e.evidenceQuote ? `"${e.evidenceQuote}"` : 'No supporting statement'}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">
                        {e.confidenceLevel} ({e.confidenceScore}%)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Assumptions & Risks */}
        {(inc.assumptionAnalysis !== false || inc.riskAssessment !== false) && (
          <section className="py-6 space-y-5">
            {inc.assumptionAnalysis !== false && (s.assumptionAnalysis || []).length > 0 && (
              <div>
                <h3 className="font-display text-base font-semibold text-forest-900">
                  Assumption Analysis
                </h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {s.assumptionAnalysis.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border-subtle bg-canvas p-3"
                    >
                      <div>
                        <p className="font-semibold text-forest-900">{a.title}</p>
                        <p className="mt-0.5 text-ink-secondary">{a.explanation}</p>
                      </div>
                      <StatusBadge
                        tone={
                          a.riskLevel === 'High'
                            ? 'red'
                            : a.riskLevel === 'Medium'
                              ? 'amber'
                              : 'emerald'
                        }
                      >
                        {a.riskLevel} &middot; {a.status}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {inc.riskAssessment !== false && (s.riskAssessment || []).length > 0 && (
              <div>
                <h3 className="font-display text-base font-semibold text-forest-900">
                  Risk Assessment
                </h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {s.riskAssessment.map((r) => (
                    <li
                      key={r.title}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border-subtle bg-canvas p-3"
                    >
                      <div>
                        <p className="font-semibold text-forest-900">{r.title}</p>
                        <p className="mt-0.5 text-ink-secondary">{r.mitigation}</p>
                      </div>
                      <StatusBadge
                        tone={r.severity === 'High' ? 'red' : r.severity === 'Medium' ? 'amber' : 'emerald'}
                      >
                        {r.severity}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Cost Estimation & Timeline */}
        {inc.costEstimation !== false && est && (
          <section className="py-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-forest-900">
                Project Cost Estimation (INR ₹)
              </h3>
              <StatusBadge tone="amber">Indicative Estimate</StatusBadge>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {['minimum', 'recommended', 'premium'].map((k) => {
                const sc = est.scenarios?.[k];
                if (!sc) return null;
                return (
                  <div
                    key={k}
                    className={`rounded-xl border p-3.5 ${
                      k === est.selectedScenario
                        ? 'border-emerald-brand bg-emerald-soft'
                        : 'border-border-subtle bg-canvas'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-forest-900">{sc.label}</p>
                    <p className="mt-1 font-display text-xl font-bold text-forest-900">
                      {formatInr(sc.totalCostInr)}
                    </p>
                    <p className="text-[11px] text-ink-muted">~{sc.durationWeeks} weeks</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Skills & Roadmap */}
        {(inc.skillsAndResources !== false || inc.projectRoadmap !== false) && (
          <section className="py-6 space-y-5">
            {inc.skillsAndResources !== false && (
              <div>
                <h3 className="font-display text-base font-semibold text-forest-900">
                  Required Technical Skills &amp; Resources
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(s.skillsAndResources?.requiredRoles || []).map((r) => (
                    <span
                      key={r}
                      className="rounded-md border border-border-subtle bg-surface-ivory px-2.5 py-1 text-xs font-medium text-forest-900"
                    >
                      {r}
                    </span>
                  ))}
                  {(s.skillsAndResources?.requiredSkills || []).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md border border-emerald-border bg-emerald-soft px-2.5 py-1 text-xs font-medium text-emerald-hover"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {inc.projectRoadmap !== false && (s.projectRoadmap || []).length > 0 && (
              <div>
                <h3 className="font-display text-base font-semibold text-forest-900">
                  Project Roadmap ({s.projectRoadmap.length} Phases)
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {s.projectRoadmap.map((p, idx) => (
                    <div key={p.id} className="rounded-lg border border-border-subtle bg-canvas p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-forest-900">
                          {idx + 1}. {p.name}
                        </strong>
                        <span className="text-ink-muted">
                          W{p.startWeek}–W{p.endWeek}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-secondary">{p.expectedOutcome}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Readiness Score */}
        {inc.readinessScore !== false && rd && (
          <section className="py-6">
            <h3 className="font-display text-base font-semibold text-forest-900">
              Project Readiness Score
            </h3>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-canvas p-4">
              <div>
                <p className="font-display text-2xl font-bold text-forest-900">
                  {rd.score} / 100 &middot; <span className="text-emerald-hover">{rd.level}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{rd.summary}</p>
              </div>
            </div>
          </section>
        )}

        {/* Dedicated Client Clarification Report */}
        {inc.clientClarification !== false && (
          <section className="py-6">
            <div className="rounded-2xl border border-orange-200 bg-orange-50/55 p-5">
              <div className="flex items-center gap-2">
                <MessageSquareWarning className="h-4.5 w-4.5 text-orange-600" />
                <h3 className="font-display text-base font-semibold text-orange-950">
                  Client Clarification Report
                </h3>
              </div>

              {(cr.questions || []).length > 0 ? (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-orange-950">Questions to Ask the Client</p>
                  <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-xs text-ink">
                    {cr.questions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> No open client clarification questions.
                </p>
              )}

              {(cr.missingItems || []).length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-red-900">Missing Project Information</p>
                  <ul className="mt-1 space-y-1 text-xs text-red-900/90">
                    {cr.missingItems.map((m) => (
                      <li key={m.id} className="flex items-start gap-1.5">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          <strong>{m.title}:</strong> {m.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Recommended Next Steps */}
        {inc.nextSteps !== false && (
          <section className="pt-6">
            <h3 className="font-display text-base font-semibold text-forest-900">
              Recommended Next Steps
            </h3>
            <ol className="mt-3 space-y-2.5">
              {(report.recommendedNextSteps || []).map((n) => (
                <li
                  key={n.step}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-forest-900">
                      {n.step}. {n.action}
                    </p>
                    <p className="mt-0.5 text-ink-muted">Owner: {n.owner}</p>
                  </div>
                  <StatusBadge tone={n.priority === 'High' ? 'red' : 'amber'}>
                    {n.priority}
                  </StatusBadge>
                </li>
              ))}
            </ol>
            {report.editedSections?.customNotes && (
              <p className="mt-4 rounded-xl border border-border-subtle bg-surface-ivory p-4 text-xs leading-relaxed text-ink-secondary">
                <strong className="text-forest-900">Notes:</strong> {report.editedSections.customNotes}
              </p>
            )}
          </section>
        )}
      </div>
    </Card>
  );
}
