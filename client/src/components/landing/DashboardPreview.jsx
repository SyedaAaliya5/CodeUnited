import {
  CheckCircle2,
  FileText,
  MessageSquareMore,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  PREVIEW_METRICS,
  PREVIEW_QUESTIONS,
  PREVIEW_REQUIREMENTS,
} from '../../data/landingContent.js';

const BADGE_STYLES = {
  emerald: 'bg-emerald-soft text-emerald-hover border-emerald-border',
  amber: 'bg-status-amber-bg text-status-amber-text border-status-amber-border',
  neutral: 'bg-surface-muted text-ink-secondary border-border-subtle',
};

function ReadinessRing({ score = 84 }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
        <circle cx="44" cy="44" r={radius} fill="none" stroke="#e5e2d9" strokeWidth="7" />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="#059669"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-2xl font-bold text-forest-900">{score}</span>
        <span className="mt-0.5 text-[10px] font-medium tracking-wide text-ink-muted uppercase">
          / 100
        </span>
      </div>
    </div>
  );
}

export function DashboardPreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-5xl rounded-2xl border border-border-subtle bg-surface p-2 shadow-[var(--shadow-mockup)]"
      aria-label="Illustrative product dashboard preview for BriefReady AI"
    >
      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-ivory">
        {/* Window chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-forest-900 px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-bright/80" />
            </div>
            <span className="text-xs font-medium text-white/90">
              Studio Booking Portal &middot; Project Brief
            </span>
          </div>
          <span className="rounded-full border border-emerald-border/25 bg-forest-800 px-2.5 py-0.5 text-[11px] font-medium text-emerald-border">
            Illustrative preview
          </span>
        </div>

        {/* Mockup workspace grid */}
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12">
          {/* Left rail navigation mockup */}
          <div className="hidden flex-col gap-1.5 rounded-xl border border-border-subtle bg-surface p-3 lg:col-span-3 lg:flex">
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              Workspace
            </p>
            {[
              { icon: FileText, label: 'Client Request', active: false },
              { icon: Sparkles, label: 'Requirements', active: true },
              { icon: ShieldAlert, label: 'Risks & Gaps', active: false },
              { icon: MessageSquareMore, label: 'Smart Questions', active: false },
              { icon: Target, label: 'Brief & Scope', active: false },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium ${
                    item.active
                      ? 'bg-emerald-soft text-forest-900 border border-emerald-border/70'
                      : 'text-ink-secondary'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${item.active ? 'text-emerald-brand' : 'text-ink-muted'}`}
                  />
                  {item.label}
                </div>
              );
            })}

            <div className="mt-auto rounded-lg border border-border-subtle bg-surface-ivory p-3">
              <p className="text-[11px] font-semibold text-forest-900">Raw request excerpt</p>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-muted italic">
                &ldquo;Need a clean site where clients can book sessions, pay online, and maybe an
                app later.&rdquo;
              </p>
            </div>
          </div>

          {/* Center structured analysis */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
              {PREVIEW_METRICS.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-border-subtle bg-surface px-3 py-3"
                >
                  <p className="text-[11px] font-medium text-ink-muted">{metric.label}</p>
                  <p className="mt-1 font-display text-lg font-bold text-forest-900 sm:text-xl">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-4">
              <div className="flex items-center justify-between gap-2 pb-3">
                <p className="text-xs font-semibold text-forest-900">Requirement Classification</p>
                <span className="text-[11px] font-medium text-ink-muted">3 sample items</span>
              </div>
              <div className="space-y-2.5">
                {PREVIEW_REQUIREMENTS.map((req) => (
                  <div
                    key={req.text}
                    className="flex flex-col items-start justify-between gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-2.5 sm:flex-row sm:items-center"
                  >
                    <p className="text-xs leading-snug text-ink">{req.text}</p>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${BADGE_STYLES[req.tone]}`}
                    >
                      {req.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface p-4">
              <p className="text-xs font-semibold text-forest-900">Suggested Follow-up Questions</p>
              <ul className="mt-2.5 space-y-2">
                {PREVIEW_QUESTIONS.map((q) => (
                  <li key={q} className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-brand" />
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right readiness card */}
          <div className="flex flex-col gap-4 lg:col-span-3">
            <div className="flex flex-col items-center rounded-xl border border-border-subtle bg-surface p-4 text-center">
              <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Readiness Score
              </p>
              <div className="mt-2">
                <ReadinessRing score={84} />
              </div>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-border bg-emerald-soft px-2.5 py-0.5 text-[11px] font-semibold text-emerald-hover">
                <CheckCircle2 className="h-3 w-3" /> Nearly Ready
              </span>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                Resolve 2 deposit policy questions to finalize scope.
              </p>
            </div>

            <div className="flex-1 rounded-xl border border-border-subtle bg-surface p-4">
              <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Skill-to-Scope
              </p>
              <div className="mt-3 space-y-3">
                {[
                  { label: 'Frontend & UI', pct: 96 },
                  { label: 'API & Payments', pct: 88 },
                  { label: 'Mobile Sync', pct: 45, warn: true },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-ink-secondary">{bar.label}</span>
                      <span className={bar.warn ? 'font-semibold text-status-amber-text' : 'font-semibold text-forest-900'}>
                        {bar.pct}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className={`h-full rounded-full ${bar.warn ? 'bg-amber-500' : 'bg-emerald-brand'}`}
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
