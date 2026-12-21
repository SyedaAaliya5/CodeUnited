import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { Button, SectionHeading } from '../common/index.js';
import { formatInr } from '../../utils/formatInr.js';

const PREVIEW_PLANS = [
  {
    key: 'free',
    name: 'Free',
    tagline: 'Try BriefReady AI on early requests.',
    monthly: 0,
    annual: 0,
    features: [
      '3 project analyses / month',
      'Basic requirement extraction',
      'Requirement classification',
      'Basic readiness score',
    ],
    cta: 'Start Free',
    to: '/signup',
  },
  {
    key: 'pro',
    name: 'Professional',
    tagline: 'Recommended for freelancers & consultants.',
    monthly: 499,
    annual: 4790,
    recommended: true,
    features: [
      '30 project analyses / month',
      'Assumption & risk simulation',
      'INR cost & timeline estimation',
      'Roadmap + PDF & DOCX reports',
    ],
    cta: 'Choose Professional',
    to: '/pricing',
  },
  {
    key: 'agency',
    name: 'Agency',
    tagline: 'For growing software development teams.',
    monthly: 1999,
    annual: 19190,
    features: [
      '150 project analyses / month',
      'Up to 10 team seats & workspaces',
      'Advanced reporting & priority support',
      'Multiple project management',
    ],
    cta: 'Choose Agency',
    to: '/pricing',
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'Custom scale, RBAC & integrations.',
    custom: true,
    features: [
      'Custom analysis & team limits',
      'Organisation-level access control',
      'Custom API integrations',
      'Dedicated enterprise support',
    ],
    cta: 'Contact Sales',
    to: '/pricing#enterprise',
  },
];

export function PricingPreviewSection() {
  const [cycle, setCycle] = useState('monthly');

  return (
    <section id="pricing" className="border-t border-border-subtle bg-surface-ivory py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple, transparent INR pricing"
          description="Proposed plans built for Indian freelancers, startups, and agencies. Upgrade, downgrade, or cancel anytime."
        />

        <div className="mt-8 flex justify-center">
          <div className="inline-flex items-center rounded-xl border border-border-subtle bg-surface p-1">
            {['monthly', 'annual'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setCycle(option)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  cycle === option
                    ? 'bg-forest-900 text-white'
                    : 'text-ink-secondary hover:text-forest-900'
                }`}
              >
                {option}
                {option === 'annual' && (
                  <span className="ml-1.5 rounded bg-emerald-soft px-1.5 py-0.5 text-[10px] font-bold text-emerald-hover">
                    Save 20%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PREVIEW_PLANS.map((plan) => (
            <div
              key={plan.key}
              className={`flex h-full flex-col rounded-2xl border p-6 ${
                plan.recommended
                  ? 'border-emerald-brand bg-forest-900 text-white shadow-xl'
                  : 'border-border-subtle bg-surface text-ink'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-display text-lg font-semibold ${plan.recommended ? 'text-white' : 'text-forest-900'}`}>
                  {plan.name}
                </h3>
                {plan.recommended && (
                  <span className="rounded-full bg-emerald-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    Recommended
                  </span>
                )}
              </div>
              <p className={`mt-1 text-xs ${plan.recommended ? 'text-white/75' : 'text-ink-muted'}`}>
                {plan.tagline}
              </p>

              <div className="mt-5">
                {plan.custom ? (
                  <p className="font-display text-2xl font-bold">Custom</p>
                ) : (
                  <p className="font-display text-3xl font-bold tabular-nums">
                    {formatInr(cycle === 'annual' ? plan.annual : plan.monthly)}
                    <span className={`ml-1 text-xs font-normal ${plan.recommended ? 'text-white/70' : 'text-ink-muted'}`}>
                      /{cycle === 'annual' ? 'year' : 'month'}
                    </span>
                  </p>
                )}
              </div>

              <ul className="mt-5 flex-1 space-y-2.5 text-xs">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${plan.recommended ? 'text-emerald-border' : 'text-emerald-brand'}`} />
                    <span className={plan.recommended ? 'text-white/85' : 'text-ink-secondary'}>{f}</span>
                  </li>
                ))}
              </ul>

              <Button
                to={plan.to}
                variant={plan.recommended ? 'light' : 'secondary'}
                size="md"
                className="mt-6 w-full"
              >
                {plan.cta}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-ink-muted">
          Proposed pricing tiers configurable in the Admin Dashboard. Payments run through Razorpay Test Mode during development.
        </p>
      </div>
    </section>
  );
}
