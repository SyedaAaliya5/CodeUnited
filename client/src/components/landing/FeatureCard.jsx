export function FeatureCard({ feature }) {
  const Icon = feature.icon;
  const isFeatured = Boolean(feature.featured);

  return (
    <article
      className={`group flex h-full flex-col rounded-2xl border p-6 transition-all duration-200 hover:-translate-y-0.5 ${
        isFeatured
          ? 'border-emerald-border/80 bg-gradient-to-b from-emerald-tint to-surface shadow-[var(--shadow-card)] hover:border-emerald-brand/50 hover:shadow-[var(--shadow-card-hover)] sm:p-7'
          : 'border-border-subtle bg-surface shadow-[var(--shadow-card)] hover:border-emerald-brand/40 hover:shadow-[var(--shadow-card-hover)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
            isFeatured
              ? 'h-12 w-12 bg-forest-900 text-emerald-border group-hover:bg-forest-800'
              : 'h-10 w-10 border border-border-subtle bg-surface-ivory text-forest-800 group-hover:border-emerald-border group-hover:bg-emerald-soft group-hover:text-emerald-hover'
          }`}
        >
          <Icon className={isFeatured ? 'h-5.5 w-5.5' : 'h-5 w-5'} />
        </div>
        {feature.category && (
          <span className="rounded-full border border-border-subtle bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
            {feature.category}
          </span>
        )}
      </div>

      <h3
        className={`mt-5 font-display font-semibold tracking-tight text-forest-900 ${
          isFeatured ? 'text-xl' : 'text-[17px]'
        }`}
      >
        {feature.title}
      </h3>
      <p
        className={`mt-2.5 leading-relaxed text-ink-secondary ${
          isFeatured ? 'text-[15px]' : 'text-sm'
        }`}
      >
        {feature.description}
      </p>

      {isFeatured && feature.metric && (
        <div className="mt-auto pt-5">
          <span className="inline-flex items-center rounded-lg border border-emerald-border bg-surface px-3 py-1.5 text-xs font-semibold text-forest-900 shadow-xs">
            <span className="mr-2 h-1.5 w-1.5 rounded-full bg-emerald-brand" aria-hidden="true" />
            {feature.metric}
          </span>
        </div>
      )}
    </article>
  );
}
