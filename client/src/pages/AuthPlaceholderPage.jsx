import { ArrowLeft, LockKeyhole, UserPlus } from 'lucide-react';
import { Button, Card, StatusBadge } from '../components/common/index.js';
import { BRAND } from '../data/landingContent.js';
import { LandingLayout } from '../layouts/index.js';

export function AuthPlaceholderPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const Icon = isSignup ? UserPlus : LockKeyhole;

  return (
    <LandingLayout>
      <section className="flex min-h-[calc(100vh-14rem)] items-center justify-center bg-canvas px-5 py-16 sm:px-8">
        <Card className="w-full max-w-lg p-8 text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-border bg-emerald-soft text-forest-900">
            <Icon className="h-5 w-5 text-emerald-brand" />
          </div>

          <div className="mt-5 flex justify-center">
            <StatusBadge tone="amber">Coming in next step</StatusBadge>
          </div>

          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            {isSignup ? 'Create your workspace' : 'Sign in to BriefReady AI'}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {isSignup
              ? 'Account registration and workspace onboarding are reserved for the authentication milestone. This route is wired and ready.'
              : 'JWT-powered sign-in is reserved for the authentication milestone. This route is wired and ready.'}
          </p>

          <p className="mt-2 text-xs font-medium text-ink-muted">{BRAND.tagline}</p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button to="/" variant="primary" size="md" className="w-full sm:w-auto">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
            <Button
              to={isSignup ? '/login' : '/get-started'}
              variant="secondary"
              size="md"
              className="w-full sm:w-auto"
            >
              {isSignup ? 'Go to Login' : 'Go to Get Started'}
            </Button>
          </div>
        </Card>
      </section>
    </LandingLayout>
  );
}
