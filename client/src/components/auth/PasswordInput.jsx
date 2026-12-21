import { Eye, EyeOff, Lock } from 'lucide-react';
import { useState } from 'react';

export function PasswordInput({
  id,
  label,
  error,
  hint,
  className = '',
  showLeadingIcon = true,
  ...props
}) {
  const [visible, setVisible] = useState(false);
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
        {showLeadingIcon && (
          <Lock
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId || hintId}
          className={`w-full rounded-xl border bg-surface py-2.5 pr-11 text-sm text-ink placeholder:text-ink-muted/75 transition-all focus:outline-none focus:ring-2 ${
            showLeadingIcon ? 'pl-10' : 'pl-3.5'
          } ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
              : 'border-border-strong focus:border-emerald-brand focus:ring-emerald-brand/20'
          }`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-forest-900 cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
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
