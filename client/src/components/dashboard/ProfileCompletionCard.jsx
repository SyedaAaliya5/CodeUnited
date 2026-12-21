import { ArrowRight, CheckCircle2, UserPen } from 'lucide-react';
import { Button, Card, StatusBadge } from '../common/index.js';

export function ProfileCompletionCard({ profile }) {
  const pct = Math.max(0, Math.min(100, Math.round(profile?.completionPercentage ?? 0)));
  const isSaved = Boolean(profile?.exists && profile?.isComplete);
  const isFullyComplete = isSaved && pct >= 100;

  return (
    <Card className="flex h-full flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-forest-900">Profile Status</h2>
          <StatusBadge tone={isFullyComplete ? 'emerald' : isSaved ? 'emerald' : 'amber'}>
            {isFullyComplete ? 'Complete' : isSaved ? 'Ready' : 'Incomplete'}
          </StatusBadge>
        </div>

        <div className="mt-5 flex items-baseline justify-between">
          <span className="text-xs font-medium text-ink-secondary">Completion</span>
          <span className="font-display text-2xl font-bold tabular-nums text-forest-900">
            {pct}%
          </span>
        </div>

        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completion"
        >
          <div
            className="h-full rounded-full bg-emerald-brand transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {isFullyComplete ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-border bg-emerald-soft p-3.5 text-xs text-emerald-hover">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed">
              Your profile is complete! Your skills, tools, and experience are ready for future
              skill-to-scope matching.
            </p>
          </div>
        ) : isSaved ? (
          <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
            Your core profile is saved ({profile.skillsCount} skill
            {profile.skillsCount === 1 ? '' : 's'} · {profile.experienceLevel}). Add optional bio,
            tools, or interests to reach 100%.
          </p>
        ) : (
          <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
            Complete your skills, proficiency levels, and experience so BriefReady AI can match
            project requirements with your strengths.
          </p>
        )}
      </div>

      <div className="mt-6">
        <Button
          to="/profile-setup"
          variant={isSaved ? 'secondary' : 'primary'}
          size="md"
          className="w-full"
        >
          {isSaved ? (
            <>
              <UserPen className="h-4 w-4" />
              Edit Profile
            </>
          ) : (
            <>
              Complete Profile
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
