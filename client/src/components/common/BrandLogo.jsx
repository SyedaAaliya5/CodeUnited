import { BRAND } from '../../data/landingContent.js';

export function BrandLogo({ inverted = false, size = 'md', showTagline = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const titleColor = inverted ? 'text-white' : 'text-forest-900';
  const taglineColor = inverted ? 'text-emerald-border/80' : 'text-ink-muted';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex ${iconSize} shrink-0 items-center justify-center rounded-xl ${
          inverted
            ? 'bg-emerald-brand text-white ring-1 ring-emerald-border/30'
            : 'bg-forest-900 text-emerald-border shadow-sm'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <rect
            x="4"
            y="4"
            width="16"
            height="16"
            rx="4"
            stroke="currentColor"
            strokeWidth="1.75"
            opacity="0.45"
          />
          <path
            d="M8.5 9.25H13.5M8.5 12.75H11.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M12.75 15.25L14.5 17L17.5 13.5"
            stroke="#34D399"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-tight">
        <span className={`font-display text-[15px] font-bold tracking-tight ${titleColor}`}>
          {BRAND.name}
        </span>
        {showTagline && <span className={`text-[11px] font-medium ${taglineColor}`}>{BRAND.tagline}</span>}
      </span>
    </span>
  );
}
