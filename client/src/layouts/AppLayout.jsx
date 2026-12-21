import { Layers } from 'lucide-react';
import { clientEnv } from '../config/env.js';

export function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-900 text-white">
              <Layers className="h-4 w-4 text-emerald-border" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-forest-900">
                {clientEnv.appName}
              </p>
              <p className="text-xs text-ink-muted">Technical Foundation</p>
            </div>
          </div>

          <span className="rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-secondary">
            v0.1.0 &middot; Setup
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>

      <footer className="border-t border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4 text-xs text-ink-muted">
          <span>{clientEnv.appName} &mdash; From Vague Requests to Perfect Project Plans</span>
          <span>Environment: {clientEnv.isDev ? 'development' : 'production'}</span>
        </div>
      </footer>
    </div>
  );
}
