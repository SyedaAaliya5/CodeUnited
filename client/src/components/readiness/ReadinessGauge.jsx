import { getLevelMeta } from './readinessTheme.js';

export function ReadinessGauge({ score = 0, level = 'Needs Improvement' }) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const meta = getLevelMeta(level);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-44 w-44 items-center justify-center">
        <svg
          className="h-44 w-44 -rotate-90"
          viewBox="0 0 160 160"
          role="img"
          aria-label={`Readiness score ${safeScore} out of 100, ${level}`}
        >
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#e5e2d9" strokeWidth="13" />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={meta.stroke}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-4xl font-bold tabular-nums text-forest-900">
            {safeScore}
          </span>
          <span className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
            out of 100
          </span>
        </div>
      </div>

      <span className={`mt-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badge}`}>
        {level}
      </span>

      <div className="mt-4 grid w-full grid-cols-2 gap-1.5 text-[10px] text-ink-muted sm:grid-cols-4">
        {[
          { label: '0–39', name: 'Not Ready', dot: 'bg-red-500' },
          { label: '40–59', name: 'Needs Work', dot: 'bg-orange-500' },
          { label: '60–79', name: 'Almost', dot: 'bg-amber-500' },
          { label: '80–100', name: 'Ready', dot: 'bg-emerald-600' },
        ].map((band) => (
          <div key={band.label} className="flex items-center justify-center gap-1 rounded bg-canvas py-1">
            <span className={`h-1.5 w-1.5 rounded-full ${band.dot}`} />
            <span className="font-medium">{band.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
