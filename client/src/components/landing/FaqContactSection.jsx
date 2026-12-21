import { ChevronDown, Mail, MessageSquare, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button, SectionHeading } from '../common/index.js';

const FAQS = [
  {
    q: 'Can I try BriefReady AI without creating an account?',
    a: 'Yes. Click "Continue as Demo User" on the home or login screen to explore sample projects in an isolated Demo Mode session—no registration or credit card required.',
  },
  {
    q: 'How are payments processed in India?',
    a: 'Subscriptions use Razorpay (currently configured in Test Mode during development). All payment signatures and webhooks are verified server-side; BriefReady AI never exposes gateway secret keys.',
  },
  {
    q: 'Are project cost estimates guaranteed quotes?',
    a: 'No. Cost and timeline breakdowns in INR (₹) are indicative planning estimates derived from project scope, risks, and assumptions so you can review and adjust rates before quoting clients.',
  },
  {
    q: 'Can I cancel or downgrade my subscription anytime?',
    a: 'Yes. You can downgrade to Free or schedule cancellation at the end of your current billing cycle directly from your Subscription & Billing dashboard.',
  },
  {
    q: 'How do you keep client project briefs secure?',
    a: 'BriefReady AI uses bcrypt password hashing, optional TOTP two-factor authentication, HttpOnly/SameSite session cookies, role-based access control, NoSQL/XSS protection, and encrypted TOTP secrets at rest.',
  },
];

export function FaqContactSection() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <section id="faq" className="border-t border-border-subtle bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Frequently asked questions"
              description="Everything you need to know about plans, payments, security, and Demo Mode."
            />

            <div className="mt-8 divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-canvas">
              {FAQS.map((item, idx) => {
                const open = openIdx === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenIdx(open ? -1 : idx)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-forest-900 cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <p className="px-5 pb-4 text-sm leading-relaxed text-ink-secondary">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div id="contact" className="lg:col-span-5">
            <div className="rounded-2xl border border-emerald-border bg-forest-900 p-7 text-white shadow-[var(--shadow-card)]">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-border">
                Contact &amp; Support
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold">
                Questions about plans or Enterprise setup?
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">
                Reach out to our team for agency onboarding, custom integration requirements, or
                billing support.
              </p>

              <div className="mt-6 space-y-3 text-sm text-white/85">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-emerald-border" />
                  <span>support@briefready.ai</span>
                </div>
                <div className="flex items-center gap-3">
                  <MessageSquare className="h-4 w-4 text-emerald-border" />
                  <span>Response time: within 1 business day</span>
                </div>
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 text-emerald-border" />
                  <span>Protected by RBAC, 2FA &amp; Razorpay verification</span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button to="/pricing#enterprise" variant="light" size="md">
                  Request Enterprise Quote
                </Button>
                <Button
                  to="/pricing"
                  variant="ghost"
                  size="md"
                  className="text-white hover:bg-white/10 hover:text-white"
                >
                  Compare Plans
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
