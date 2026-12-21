import { Briefcase, Building2, Code2, Compass, Rocket } from 'lucide-react';
import { SectionHeading } from '../common/index.js';

const AUDIENCES = [
  {
    icon: Building2,
    title: 'Software Development Agencies',
    description:
      'Standardize discovery calls across PMs and engineers so every client proposal reflects true scope, risk, and INR pricing.',
  },
  {
    icon: Code2,
    title: 'Freelance Developers',
    description:
      'Stop losing hours to scope creep. Turn rough WhatsApp or email briefs into clear checklists clients sign off on before coding.',
  },
  {
    icon: Rocket,
    title: 'Startups & Founders',
    description:
      'Translate product ideas into structured MVPs with realistic timelines, technical assumptions, and phased roadmaps.',
  },
  {
    icon: Compass,
    title: 'IT Consultants',
    description:
      'Deliver evidence-backed project assessments, risk registers, and executive-ready briefs that speed up stakeholder alignment.',
  },
  {
    icon: Briefcase,
    title: 'Project Managers & Teams',
    description:
      'Bridge the gap between sales promises and engineering delivery with validated requirements and readiness scores.',
  },
];

export function WhoCanUseSection() {
  return (
    <section id="who-can-use" className="border-t border-border-subtle bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Who Can Use It"
          title="Built for teams that refuse to guess on project scope"
          description="Whether you ship solo or lead a 30-person delivery studio, BriefReady AI helps you clarify first and build with confidence."
        />

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border-subtle bg-canvas p-6 transition-all hover:border-emerald-brand/40 hover:shadow-[var(--shadow-card)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-border bg-emerald-tint text-emerald-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-forest-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
