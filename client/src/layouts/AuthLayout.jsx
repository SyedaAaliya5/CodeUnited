import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/common/index.js';
import { BRAND } from '../data/landingContent.js';

export function AuthLayout({ children, panelTitle, panelDescription }) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-12">
      {/* Left branded showcase panel (desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-forest-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="bg-forest-grid pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-emerald-brand/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-border/50"
          >
            <BrandLogo inverted showTagline />
          </Link>
        </div>

        <div className="relative z-10 my-auto max-w-md py-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-border/25 bg-forest-800/80 px-3 py-1 text-xs font-medium text-emerald-border">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{BRAND.tagline}</span>
          </div>

          <h2 className="mt-6 font-display text-3xl font-semibold leading-tight tracking-tight text-white xl:text-[34px]">
            {panelTitle || 'Start every client project with complete clarity.'}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            {panelDescription ||
              'Turn vague messages into classified requirements, smart follow-up questions, and structured briefs your team can build from with confidence.'}
          </p>

          {/* Compact product preview card */}
          <div className="mt-8 rounded-2xl border border-white/12 bg-forest-800/70 p-5 backdrop-blur-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-emerald-border uppercase">
                  Project Readiness
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-white">
                  84 <span className="text-sm font-medium text-white/55">/ 100</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-border/30 bg-emerald-brand/20 px-2.5 py-1 text-xs font-medium text-emerald-border">
                <CheckCircle2 className="h-3.5 w-3.5" /> Nearly Ready
              </span>
            </div>

            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div className="h-full w-[84%] rounded-full bg-emerald-bright" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-white/55">Requirements</p>
                <p className="mt-0.5 font-semibold text-white">6 classified</p>
              </div>
              <div>
                <p className="text-white/55">Smart Questions</p>
                <p className="mt-0.5 font-semibold text-white">2 high-impact</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/60">
          <ShieldCheck className="h-4 w-4 text-emerald-border" />
          <span>Secured with bcrypt hashing, expiring OTPs, and JWT sessions.</span>
        </div>
      </aside>

      {/* Right form column */}
      <div className="flex min-h-screen flex-col lg:col-span-7">
        {/* Top bar (mobile logo + back to home) */}
        <header className="flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
          <Link to="/" className="lg:hidden">
            <BrandLogo size="sm" />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[460px]">{children}</div>
        </main>

        <footer className="px-5 pb-6 text-center text-xs text-ink-muted sm:px-8">
          &copy; {new Date().getFullYear()} {BRAND.name} &middot; {BRAND.description}
        </footer>
      </div>
    </div>
  );
}
