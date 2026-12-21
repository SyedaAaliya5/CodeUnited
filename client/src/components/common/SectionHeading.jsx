export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  inverted = false,
  className = '',
}) {
  const alignment = align === 'left' ? 'text-left' : 'text-center mx-auto';

  return (
    <div className={`max-w-2xl ${alignment} ${className}`}>
      {eyebrow && (
        <p
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide uppercase ${
            inverted
              ? 'border-emerald-border/25 bg-forest-800/70 text-emerald-border'
              : 'border-emerald-border bg-emerald-soft text-emerald-hover'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl ${
          inverted ? 'text-white' : 'text-forest-900'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-base leading-relaxed sm:text-[17px] ${
            inverted ? 'text-white/75' : 'text-ink-secondary'
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
