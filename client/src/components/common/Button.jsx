import { Link } from 'react-router-dom';

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap';

const VARIANT_CLASSES = {
  primary:
    'bg-forest-900 text-white border border-forest-900 hover:bg-forest-800 shadow-[0_1px_2px_rgba(6,28,21,0.16)] hover:shadow-[0_6px_18px_-6px_rgba(6,28,21,0.32)]',
  accent:
    'bg-emerald-brand text-white border border-emerald-brand hover:bg-emerald-hover shadow-[0_1px_2px_rgba(5,150,105,0.22)] hover:shadow-[0_6px_18px_-6px_rgba(5,150,105,0.4)]',
  secondary:
    'bg-surface text-forest-900 border border-border-strong hover:border-forest-700/35 hover:bg-surface-ivory shadow-[0_1px_2px_rgba(11,46,34,0.04)]',
  ghost: 'bg-transparent text-ink-secondary hover:text-forest-900 hover:bg-surface-muted border border-transparent',
  light:
    'bg-white text-forest-900 border border-white hover:bg-emerald-soft shadow-[0_2px_8px_rgba(0,0,0,0.14)]',
  'outline-light':
    'bg-transparent text-white border border-white/25 hover:bg-white/10 hover:border-white/45',
};

const SIZE_CLASSES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-4.5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  to,
  href,
  className = '',
  ...props
}) {
  const classes = `${BASE_CLASSES} ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
