import { Reveal, SectionHeading } from '../common/index.js';
import { HOW_IT_WORKS_STEPS } from '../../data/landingContent.js';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-border-subtle bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="How It Works"
            title="From rough inquiry to signed-off plan in four steps."
            description="A repeatable discovery workflow that fits right between your client's first message and your team's kickoff meeting."
          />
        </Reveal>

        <div className="relative mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Subtle connecting guide line on desktop */}
          <div
            className="pointer-events-none absolute top-9 right-[12%] left-[12%] hidden h-px bg-border-subtle lg:block"
            aria-hidden="true"
          />

          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <Reveal key={step.number} delay={index * 80} className="relative">
              <div className="flex h-full flex-col rounded-2xl border border-border-subtle bg-canvas/70 p-6 transition-all duration-200 hover:border-emerald-brand/35 hover:bg-surface hover:shadow-[var(--shadow-card-hover)]">
                <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 font-display text-sm font-bold text-emerald-border shadow-xs">
                  {step.number}
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-forest-900">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
