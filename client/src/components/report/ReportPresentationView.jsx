import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '../../utils/formatInr.js';
import { Card } from '../common/index.js';
import { FINAL_STATUS_META } from './reportSections.js';

export function ReportPresentationView({ report }) {
  const s = report.sections || {};
  const cr = report.clarificationReport || {};
  const est = s.costEstimation;
  const rd = s.readinessScore;
  const statusMeta =
    FINAL_STATUS_META[report.projectStatus] || FINAL_STATUS_META['Requires Further Planning'];

  const slides = [
    {
      id: 'cover',
      kicker: 'Project Presentation',
      title: report.title,
      body: (
        <div className="space-y-5">
          {report.logoDataUrl && (
            <img
              src={report.logoDataUrl}
              alt="Brand logo"
              className="max-h-12 max-w-[160px] rounded bg-white p-1.5 object-contain"
            />
          )}
          <p className="text-base text-white/80">
            Prepared by <strong className="text-white">{report.companyName}</strong> for{' '}
            <strong className="text-white">{report.clientName}</strong> &middot; {report.reportDate}
          </p>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-border/40 bg-emerald-brand/25 px-4 py-1.5 text-xs font-bold text-emerald-border">
            {report.projectStatus}
          </span>
        </div>
      ),
      dark: true,
    },
    {
      id: 'summary',
      kicker: 'Slide 02 · Executive Summary',
      title: 'At a Glance',
      body: (
        <div className="space-y-5">
          <p className="text-base leading-relaxed text-ink">{report.executiveSummary}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-[11px] text-ink-muted">Readiness</p>
              <p className="mt-1 font-display text-2xl font-bold text-forest-900">
                {rd ? `${rd.score}/100` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-[11px] text-ink-muted">Confirmed Reqs</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
                {s.requirementClassification?.confirmed?.length ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-[11px] text-ink-muted">Estimated Budget</p>
              <p className="mt-1 font-display text-xl font-bold text-forest-900">
                {est ? formatInr(est.totalCostInr) : 'TBD'}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-canvas p-4">
              <p className="text-[11px] text-ink-muted">Timeline</p>
              <p className="mt-1 font-display text-2xl font-bold text-forest-900">
                {est ? `${est.durationWeeks}w` : 'TBD'}
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'requirements',
      kicker: 'Slide 03 · Scope Breakdown',
      title: 'Confirmed, Unclear & Missing Requirements',
      body: (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              label: 'Confirmed',
              items: s.requirementClassification?.confirmed || [],
              cls: 'border-emerald-200 bg-emerald-50/70 text-emerald-900',
            },
            {
              label: 'Unclear',
              items: s.requirementClassification?.unclear || [],
              cls: 'border-orange-200 bg-orange-50/70 text-orange-950',
            },
            {
              label: 'Missing',
              items: s.requirementClassification?.missing || [],
              cls: 'border-red-200 bg-red-50/70 text-red-950',
            },
          ].map((col) => (
            <div key={col.label} className={`rounded-xl border p-4 ${col.cls}`}>
              <p className="font-display text-sm font-bold">
                {col.label} ({col.items.length})
              </p>
              <ul className="mt-3 space-y-2 text-xs">
                {col.items.slice(0, 5).map((item) => (
                  <li key={item.id}>&bull; {item.title}</li>
                ))}
                {col.items.length === 0 && <li className="italic opacity-70">None</li>}
              </ul>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'budget',
      kicker: 'Slide 04 · Budget & Timeline',
      title: 'Indicative Investment (INR ₹)',
      body: est ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {['minimum', 'recommended', 'premium'].map((k) => {
              const sc = est.scenarios?.[k];
              if (!sc) return null;
              return (
                <div
                  key={k}
                  className={`rounded-xl border p-4 ${
                    k === est.selectedScenario
                      ? 'border-emerald-brand bg-emerald-soft'
                      : 'border-border-subtle bg-canvas'
                  }`}
                >
                  <p className="text-xs font-semibold text-forest-900">{sc.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-forest-900">
                    {formatInr(sc.totalCostInr)}
                  </p>
                  <p className="text-xs text-ink-muted">{sc.durationWeeks} weeks</p>
                </div>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">{est.explanation}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">Generate a cost &amp; time estimate first to populate this slide.</p>
      ),
    },
    {
      id: 'clarification',
      kicker: 'Slide 05 · Client Alignment',
      title: 'Client Clarification Report',
      body: (
        <div className="space-y-3">
          {(cr.questions || []).length === 0 ? (
            <p className="text-sm text-emerald-700">No outstanding client questions right now.</p>
          ) : (
            <ol className="space-y-2.5 text-sm text-ink">
              {cr.questions.slice(0, 6).map((q, idx) => (
                <li
                  key={q}
                  className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50/50 p-3"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-orange-500 text-[11px] font-bold text-white">
                    {idx + 1}
                  </span>
                  <span>{q}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      ),
    },
    {
      id: 'next',
      kicker: 'Slide 06 · Action Plan',
      title: 'Recommended Next Steps',
      body: (
        <div className="space-y-3">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badge}`}>
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
            {report.projectStatus}
          </div>
          <ol className="space-y-2.5 text-sm text-ink">
            {(report.recommendedNextSteps || []).map((n) => (
              <li
                key={n.step}
                className="flex items-start justify-between gap-3 rounded-xl border border-border-subtle bg-canvas p-3.5"
              >
                <span>
                  <strong>
                    {n.step}. {n.action}
                  </strong>
                  <span className="block text-xs text-ink-muted">{n.owner}</span>
                </span>
                <span className="shrink-0 rounded bg-emerald-soft px-2 py-0.5 text-[10px] font-bold text-emerald-hover">
                  {n.priority}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ),
    },
  ];

  const [index, setIndex] = useState(0);
  const current = slides[index];

  return (
    <div className="space-y-4">
      <Card
        className={`flex min-h-[340px] flex-col justify-between p-7 sm:p-10 ${
          current.dark ? 'border-forest-800 bg-forest-900 text-white' : 'bg-surface'
        }`}
      >
        <div>
          <p
            className={`text-xs font-semibold tracking-wider uppercase ${
              current.dark ? 'text-emerald-border' : 'text-emerald-hover'
            }`}
          >
            {current.kicker}
          </p>
          <h3
            className={`mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl ${
              current.dark ? 'text-white' : 'text-forest-900'
            }`}
          >
            {current.title}
          </h3>
          <div className="mt-6">{current.body}</div>
        </div>

        <div
          className={`mt-8 flex items-center justify-between border-t pt-4 text-xs ${
            current.dark
              ? 'border-white/15 text-white/60'
              : 'border-border-subtle text-ink-muted'
          }`}
        >
          <span>{report.companyName}</span>
          <span className="font-semibold tabular-nums">
            Slide {index + 1} of {slides.length}
          </span>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-forest-900 hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous Slide
        </button>

        <div className="flex items-center gap-1.5">
          {slides.map((sl, idx) => (
            <button
              key={sl.id}
              type="button"
              aria-label={`Go to slide ${idx + 1}: ${sl.title}`}
              onClick={() => setIndex(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === index ? 'w-6 bg-emerald-brand' : 'w-2 bg-border-strong hover:bg-emerald-border'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          disabled={index === slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          className="inline-flex items-center gap-1.5 rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-40 cursor-pointer"
        >
          Next Slide
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
