import { ArrowRight, ChevronDown, Sparkles, UserPlus } from 'lucide-react';
import { Button } from '../common/index.js';
import { BRAND } from '../../data/landingContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardPreview } from './DashboardPreview.jsx';

export function HeroSection() {
  const { isAuthenticated } = useAuth();

  const handleExplore = (event) => {
    event.preventDefault();
    const target = document.getElementById('features');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

        {/* Primary Account Actions */}
        <div
          className="animate-hero-in mx-auto mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ animationDelay: '180ms' }}
        >
          {isAuthenticated ? (
            <Button to="/dashboard" variant="primary" size="lg">
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button to="/signup" variant="primary" size="lg">
                <UserPlus className="h-4 w-4" />
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/login" variant="secondary" size="lg">
                Login
              </Button>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-center">
          <a
            href="#features"
            onClick={handleExplore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-forest-900"
          >
            Explore Features
            <ChevronDown className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Product Dashboard Mockup */}
        <div className="animate-hero-in mt-12 sm:mt-14" style={{ animationDelay: '240ms' }}>
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
