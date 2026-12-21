import { ArrowRight, Check } from 'lucide-react';
import { Reveal, SectionHeading } from '../common/index.js';
import { SOLUTION_PILLARS } from '../../data/landingContent.js';

export function SolutionSection() {
  return (
    <section className="relative overflow-hidden border-b border-forest-800 bg-forest-900 py-20 text-white sm:py-24">
      <div className="bg-forest-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            inverted
            eyebrow="The BriefReady Approach"
            title="Analyse. Clarify. Plan."
            description="A calm, disciplined three-stage workflow that replaces guesswork with clear alignment before you quote, commit, or start building."
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {SOLUTION_PILLARS.map((pillar, index) => (
            <Reveal key={pillar.title} delay={index * 90} className="relative flex">
              <div className="flex w-full flex-col rounded-2xl border border-white/12 bg-forest-800/60 p-7 backdrop-blur-xs transition-all duration-200 hover:border-emerald-border/40 hover:bg-forest-800/90">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold tracking-widest text-emerald-border uppercase">
                    Stage {pillar.step}
                  </span>
                  {index < SOLUTION_PILLARS.length - 1 && (
                    <ArrowRight
                      className="hidden h-4 w-4 text-emerald-border/60 lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h3 className="mt-4 font-display text-2xl font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="mt-1 text-sm font-medium text-emerald-border/90">{pillar.summary}</p>
                <p className="mt-4 text-sm leading-relaxed text-white/75">{pillar.description}</p>

                <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
                  {pillar.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-white/85">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-brand/25 text-emerald-border">
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
