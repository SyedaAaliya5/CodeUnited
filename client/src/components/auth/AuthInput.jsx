export function AuthInput({
  id,
  label,
  type = 'text',
  icon,
  error,
  hint,
  className = '',
  inputClassName = '',
  ...props
}) {
  const Icon = icon;
  const errorId = error ? `${id}-error` : undefined;
  const hintId = !error && hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-forest-900">
          {label}
        </label>
      )}
      <div className="relative mt-1.5">
        {Icon && (
          <Icon
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          type={type}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || hintId}
          className={`w-full rounded-xl border bg-surface py-2.5 text-sm text-ink placeholder:text-ink-muted/75 transition-all focus:outline-none focus:ring-2 ${
            Icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
              : 'border-border-strong focus:border-emerald-brand focus:ring-emerald-brand/20'
          } ${inputClassName}`}
          {...props}
        />
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-status-red-text">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
