import {
  ArrowRight,
  ChevronDown,
  Loader2,
  LogIn,
  PlayCircle,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthAlert } from '../auth/index.js';
import { Button } from '../common/index.js';
import { BRAND } from '../../data/landingContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardPreview } from './DashboardPreview.jsx';

export function HeroSection() {
  const navigate = useNavigate();
  const { demoLogin, isAuthenticated } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const handleExplore = (event) => {
    event.preventDefault();
    const target = document.getElementById('features');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDemoUser = async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    setDemoError('');
    try {
      await demoLogin();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setDemoError(
        err.message ||
          'Unable to start demo session. Please make sure the backend server is running.'
      );
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-border-subtle bg-canvas pt-10 pb-20 sm:pt-14 sm:pb-24"
    >
      {/* Subtle architectural dot grid & soft emerald ambient highlight */}
      <div className="bg-subtle-grid pointer-events-none absolute inset-0 opacity-55" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-emerald-soft/80 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="animate-hero-in inline-flex items-center gap-2 rounded-full border border-emerald-border bg-surface/90 px-3.5 py-1.5 text-xs font-semibold text-forest-800 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-emerald-brand" />
            <span>{BRAND.tagline}</span>
          </div>

          <h1
            className="animate-hero-in mt-5 font-display text-4xl font-bold tracking-tight text-forest-900 sm:text-5xl lg:text-[54px] lg:leading-[1.1]"
            style={{ animationDelay: '60ms' }}
          >
            Turn Vague Client Requests Into Clear Project Plans.
          </h1>

          <p
            className="animate-hero-in mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg"
            style={{ animationDelay: '120ms' }}
          >
            BriefReady AI helps freelancers and small development teams uncover hidden assumptions,
            ask the right follow-up questions, and finalize a structured, build-ready project brief
            before writing a single line of code.
          </p>
        </div>

        {/* Prominent Dual Access Options — visible immediately on the very first screen */}
        <div
          className="animate-hero-in mx-auto mt-8 max-w-3xl"
          style={{ animationDelay: '180ms' }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Option 1: Login / Sign Up */}
            <div className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-5 text-left shadow-[var(--shadow-card)] transition-all hover:border-forest-700/35 hover:shadow-[var(--shadow-card-hover)]">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-ivory text-forest-900 border border-border-subtle">
                    <LogIn className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      {isAuthenticated ? 'Your Workspace' : 'Login / Sign Up'}
                    </h2>
                    <p className="text-[11px] text-ink-muted">
                      {isAuthenticated
                        ? 'Resume your saved account'
                        : 'For regular users & saved projects'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {isAuthenticated ? (
                  <Button to="/dashboard" variant="primary" size="md" className="w-full">
                    Go to Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <>
                    <Button to="/login" variant="primary" size="md" className="flex-1">
                      Login
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button to="/signup" variant="secondary" size="md" className="flex-1">
                      <UserPlus className="h-3.5 w-3.5" />
                      Sign Up
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Option 2: Continue as Demo User */}
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-border bg-emerald-tint p-5 text-left shadow-[var(--shadow-card)] transition-all hover:border-emerald-brand hover:shadow-[var(--shadow-card-hover)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
                    <PlayCircle className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-forest-900">
                      Try Instantly
                    </h2>
                    <p className="text-[11px] text-ink-secondary">
                      No email, password, or verification
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-border bg-surface px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-hover uppercase">
                  Demo
                </span>
              </div>

              <div className="mt-4">
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  disabled={demoLoading}
                  onClick={handleDemoUser}
                  className="w-full"
                >
                  {demoLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening Demo Dashboard...
                    </>
                  ) : (
                    <>
                      Continue as Demo User
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {demoError && (
            <AuthAlert tone="error" className="mt-3 text-left">
              {demoError}
            </AuthAlert>
          )}

          <div className="mt-4 flex justify-center">
            <a
              href="#features"
              onClick={handleExplore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-forest-900"
            >
              Explore Features
              <ChevronDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Product Dashboard Mockup */}
        <div className="animate-hero-in mt-12 sm:mt-14" style={{ animationDelay: '240ms' }}>
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
