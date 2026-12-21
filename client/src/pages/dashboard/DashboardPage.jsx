import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import {
  ProfileCompletionCard,
  QuickAccessToolsGrid,
  RecentProjectsCard,
  StatCard,
} from '../../components/dashboard/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { billingService } from '../../services/billingService.js';

export function DashboardPage() {
  const { user, updateUser } = useAuth();
  const location = useLocation();
  const profileSavedBanner = Boolean(location.state?.profileSaved);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [summary, setSummary] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const loadSummary = useCallback(
    async (query = '') => {
      setLoading(true);
      setError('');
      try {
        const response = await dashboardService.getSummary(query);
        const payload = response.data;
        setSummary(payload);
        if (payload?.user) {
          updateUser(payload.user);
        }
      } catch (err) {
        setError(err.message || 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
      }
    },
    [updateUser]
  );

  useEffect(() => {
    loadSummary(debouncedQuery);
  }, [debouncedQuery, loadSummary]);

  useEffect(() => {
    billingService
      .getMyBilling()
      .then((res) => setSubscription(res.data?.subscription || null))
      .catch(() => {});
  }, []);

  const stats = summary?.stats || {
    totalProjects: 0,
    completedAnalyses: 0,
    pendingAnalyses: 0,
    savedBriefs: 0,
  };
  const profile = summary?.profile || null;
  const recentProjects = summary?.recentProjects || [];
  const displayName = summary?.user?.name || user?.name || 'there';

  return (
    <DashboardLayout
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      profileIncomplete={Boolean(profile && !profile.isComplete)}
    >
      <div className="space-y-8">
        {profileSavedBanner && (
          <AuthAlert tone="success">
            Your profile has been saved and linked to your BriefReady AI account.
          </AuthAlert>
        )}

        {/* Welcome Header */}
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-forest-800 bg-forest-900 p-6 text-white shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-8">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {displayName}!
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
              Turn unclear client requests into confident project plans.
            </p>
          </div>
          <Button
            to="/projects/new"
            variant="light"
            size="lg"
            className="shrink-0 self-start sm:self-center"
          >
            <Plus className="h-4 w-4 text-emerald-brand" />
            New Project Analysis
          </Button>
        </section>

        {/* Loading & Error states */}
        {loading && !summary ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Loading your workspace...</p>
          </Card>
        ) : error ? (
          <Card className="p-6 sm:p-8">
            <AuthAlert tone="error" title="Could not load dashboard statistics">
              {error}
            </AuthAlert>
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={() => loadSummary(debouncedQuery)}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          </Card>
        ) : (
          <>
            {/* Overview Summary Cards (real MongoDB counts) */}
            <section
              aria-label="Dashboard overview"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <StatCard
                icon={FolderKanban}
                label="Total Projects"
                value={stats.totalProjects}
                description={
                  stats.totalProjects === 0
                    ? 'No projects created yet'
                    : 'All project requests in your workspace'
                }
                tone="forest"
              />
              <StatCard
                icon={CheckCircle2}
                label="Completed Analyses"
                value={stats.completedAnalyses}
                description={
                  stats.completedAnalyses === 0
                    ? 'Completed AI reviews will appear here'
                    : 'Client requests fully analysed'
                }
                tone="emerald"
              />
              <StatCard
                icon={Clock}
                label="Pending Analyses"
                value={stats.pendingAnalyses}
                description={
                  stats.pendingAnalyses === 0
                    ? 'Nothing awaiting review right now'
                    : 'Drafts waiting to finish analysis'
                }
                tone="amber"
              />
              <StatCard
                icon={FileText}
                label="Saved Project Briefs"
                value={stats.savedBriefs}
                description={
                  stats.savedBriefs === 0
                    ? 'Finalize an analysis to save a brief'
                    : 'Structured briefs ready to share'
                }
                tone="forest"
              />
            </section>

            {/* Subscription & Usage Banner */}
            {subscription && (
              <Card className="flex flex-wrap items-center justify-between gap-4 border-emerald-border bg-emerald-tint px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-forest-900">
                      {subscription.planName} Plan
                      <span className="ml-2 text-xs font-medium capitalize text-emerald-hover">
                        ({subscription.status})
                      </span>
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {subscription.analysesLimit === null
                        ? `${subscription.analysesUsed} analyses this month · Custom/Demo limit`
                        : `${subscription.analysesUsed} / ${subscription.analysesLimit} monthly analyses used (${subscription.analysesRemaining} remaining)`}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button to="/billing" variant="secondary" size="sm">
                    Manage Billing
                  </Button>
                  {subscription.planKey === 'free' && (
                    <Button to="/pricing" variant="primary" size="sm">
                      Upgrade Plan
                    </Button>
                  )}
                </div>
              </Card>
            )}

            {/* Recent Projects + Profile Completion */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <RecentProjectsCard
                  projects={recentProjects}
                  searchQuery={debouncedQuery}
                  totalProjects={stats.totalProjects}
                />
              </div>
              <div className="lg:col-span-4">
                <ProfileCompletionCard profile={profile} />
              </div>
            </section>
          </>
        )}

        {/* Quick Access Tools */}
        <QuickAccessToolsGrid />
      </div>
    </DashboardLayout>
  );
}
