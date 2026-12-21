import { Briefcase, CheckCircle2, Users } from 'lucide-react';
import { Card, Reveal, SectionHeading } from '../common/index.js';
import { BENEFITS, BRAND } from '../../data/landingContent.js';

const AUDIENCE_ICONS = [Briefcase, Users];

export function BenefitsSection() {
  return (
    <section id="about" className="border-b border-border-subtle bg-surface-ivory py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="About BriefReady AI"
            title="Built for people who ship client work for a living."
            description={`${BRAND.description} Whether you work solo or lead a lean product studio, BriefReady AI brings calm structure to the messiest stage of every project.`}
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {BENEFITS.map((benefit, index) => {
            const Icon = AUDIENCE_ICONS[index] || Briefcase;
            return (
              <Reveal key={benefit.audience} delay={index * 90}>
                <Card interactive className="flex h-full flex-col p-7 sm:p-8">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-xs font-semibold text-emerald-hover">
                    <Icon className="h-3.5 w-3.5" />
                    {benefit.audience}
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight text-forest-900">
                    {benefit.headline}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                    {benefit.description}
                  </p>
                  <ul className="mt-6 space-y-3 border-t border-border-subtle pt-6">
                    {benefit.points.map((point) => (
                      <li key={point} className="flex items-start gap-3 text-sm text-ink">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
