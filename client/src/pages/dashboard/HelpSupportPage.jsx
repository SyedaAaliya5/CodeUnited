import { ArrowRight, BookOpen, ShieldCheck, UserCog } from 'lucide-react';
import { Button, Card } from '../../components/common/index.js';
import { DashboardLayout } from '../../layouts/index.js';

const FAQS = [
  {
    q: 'Why should I complete my profile before analysing projects?',
    a: 'Your selected skills, proficiency levels, tools, and experience help Skill-to-Scope Matching flag unfamiliar requirements and risks accurately once the AI engine is enabled.',
  },
  {
    q: 'Why are some tools marked "Coming Soon"?',
    a: 'BriefReady AI is being rolled out in stages. Authentication, profile setup, and your dashboard foundation are live—the AI analysis modules will be connected next.',
  },
  {
    q: 'Can I update my skills or name later?',
    a: 'Yes. Open Profile Settings from the sidebar or avatar menu to edit your name, skills, proficiency levels, tools, and optional bio anytime.',
  },
];

export function HelpSupportPage() {
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            Help and Support
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Quick guidance on using your BriefReady AI workspace and account settings.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <BookOpen className="h-5 w-5 text-emerald-brand" />
            <h2 className="mt-3 font-display text-sm font-semibold text-forest-900">
              System Status
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Check API, database, email, and LLM readiness flags.
            </p>
            <Button to="/status" variant="ghost" size="sm" className="mt-3 -ml-3">
              Open Status <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Card>

          <Card className="p-5">
            <UserCog className="h-5 w-5 text-emerald-brand" />
            <h2 className="mt-3 font-display text-sm font-semibold text-forest-900">
              Profile Settings
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Update your skills, proficiency levels, and tools.
            </p>
            <Button to="/profile-setup" variant="ghost" size="sm" className="mt-3 -ml-3">
              Edit Profile <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Card>

          <Card className="p-5">
            <ShieldCheck className="h-5 w-5 text-emerald-brand" />
            <h2 className="mt-3 font-display text-sm font-semibold text-forest-900">
              Account Security
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Your workspace is protected by verified email login and JWT sessions.
            </p>
          </Card>
        </div>

        <Card className="divide-y divide-border-subtle">
          {FAQS.map((item) => (
            <div key={item.q} className="p-6">
              <h3 className="font-display text-sm font-semibold text-forest-900">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.a}</p>
            </div>
          ))}
        </Card>
      </div>
    </DashboardLayout>
  );
}
