export function Card({ children, className = '', interactive = false }) {
  return (
    <div
      className={`rounded-2xl border border-border-subtle bg-surface shadow-[var(--shadow-card)] ${
        interactive
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-brand/35 hover:shadow-[var(--shadow-card-hover)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
