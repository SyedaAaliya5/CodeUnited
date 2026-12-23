import { ArrowRight } from 'lucide-react';
import { Button, Reveal } from '../common/index.js';
import { BRAND } from '../../data/landingContent.js';

export function FinalCtaSection() {
  return (
    <section className="bg-canvas py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-forest-800 bg-forest-900 px-6 py-14 text-center text-white shadow-[var(--shadow-mockup)] sm:px-12 sm:py-16">
            <div className="bg-forest-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl">
              <p className="inline-flex items-center rounded-full border border-emerald-border/30 bg-forest-800/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-border uppercase">
                {BRAND.tagline}
              </p>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Stop guessing what your client meant. Start every project ready.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/75">
                Create your account or sign in to turn vague client briefs into clear, structured,
                and development-ready project plans.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button to="/signup" variant="accent" size="lg" className="w-full sm:w-auto">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  to="/login"
                  variant="outline-light"
                  size="lg"
                  className="w-full sm:w-auto"
                >
                  Login
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
