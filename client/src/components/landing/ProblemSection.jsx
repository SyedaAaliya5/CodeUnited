import { Card, Reveal, SectionHeading } from '../common/index.js';
import { PROBLEMS } from '../../data/landingContent.js';

export function ProblemSection() {
  return (
    <section className="border-b border-border-subtle bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="The Challenge"
            title="Incomplete requirements cost more than development time."
            description="Most freelance and agency headaches start before kickoff—hidden inside a two-line email, a rushed discovery call, or an unchallenged assumption."
          />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEMS.map((problem, index) => {
            const Icon = problem.icon;
            return (
              <Reveal key={problem.title} delay={index * 70}>
                <Card interactive className="flex h-full flex-col bg-canvas/60 p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-subtle bg-surface text-forest-800">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-status-amber-border bg-status-amber-bg px-2.5 py-0.5 text-[11px] font-medium text-status-amber-text">
                      {problem.impact}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-forest-900">
                    {problem.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                    {problem.description}
                  </p>
                </Card>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
