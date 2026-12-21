import { ArrowRight, CheckCircle2, LogOut, ShieldCheck, UserPen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthAlert } from '../components/auth/index.js';
import { BrandLogo, Button, Card, StatusBadge } from '../components/common/index.js';
import { useAuth } from '../hooks/useAuth.js';
import { profileService } from '../services/profileService.js';

export function DashboardPlaceholderPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const justSaved = Boolean(location.state?.profileSaved);

  useEffect(() => {
    let active = true;
    profileService
      .getMyProfile()
      .then((res) => {
        if (!active) return;
        setProfile(res.data?.profile ?? null);
      })
      .catch(() => {
        if (!active) return;
        setProfile(null);
      })
      .finally(() => {
        if (active) setProfileLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2.5">
            <Button to="/profile-setup" variant="ghost" size="sm">
              <UserPen className="h-3.5 w-3.5" />
              Edit Profile
            </Button>
            <Button variant="secondary" size="sm" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? 'Signing out...' : 'Log Out'}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-5 py-14 sm:px-8">
        <Card className="w-full p-8 sm:p-10">
          {justSaved && (
            <AuthAlert tone="success" className="mb-6">
              Your profile has been saved and linked to your BriefReady AI account.
            </AuthAlert>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-6">
            <div>
              <StatusBadge tone="emerald">
                <CheckCircle2 className="h-3 w-3" />
                Verified &amp; Authenticated
              </StatusBadge>
              <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
                Welcome, {user?.name || 'there'}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">{user?.email}</p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-border bg-emerald-soft text-emerald-hover">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </div>

          {profileLoaded && !profile ? (
            <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-status-amber-border bg-status-amber-bg p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-display text-sm font-semibold text-status-amber-text">
                  Complete your profile setup
                </p>
                <p className="mt-1 text-xs leading-relaxed text-status-amber-text/90">
                  Add your skills, proficiency levels, and experience to prepare for skill-to-scope
                  matching.
                </p>
              </div>
              <Button to="/profile-setup" variant="primary" size="sm" className="shrink-0">
                Set Up Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : profile ? (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border-subtle bg-canvas p-4">
                <p className="text-xs font-medium text-ink-muted">Skills Added</p>
                <p className="mt-1 font-display text-xl font-bold text-forest-900">
                  {profile.skills?.length ?? 0}
                </p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-canvas p-4">
                <p className="text-xs font-medium text-ink-muted">Experience</p>
                <p className="mt-1 text-sm font-semibold text-forest-900">
                  {profile.experienceLevel}
                </p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-canvas p-4">
                <p className="text-xs font-medium text-ink-muted">Profile Completion</p>
                <p className="mt-1 font-display text-xl font-bold text-emerald-hover">
                  {profile.completionPercentage ?? 0}%
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-6 rounded-xl border border-border-subtle bg-surface-ivory p-5">
            <h2 className="font-display text-sm font-semibold text-forest-900">
              Dashboard Placeholder
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              Your protected session and profile are active. Full project intake and AI brief
              analysis features will be built in subsequent steps.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}
