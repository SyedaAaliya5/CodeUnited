import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  FolderKanban,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { AnalysisSteps, DemoAnalysisPanel } from '../../components/projects/index.js';
import { AssumptionSimulatorModule } from '../../components/assumptions/index.js';
import { ProjectEstimationModule } from '../../components/estimation/index.js';
import { ProjectReadinessModule } from '../../components/readiness/index.js';
import { FinalReportModule } from '../../components/report/index.js';
import { RequirementClassificationModule } from '../../components/requirements/index.js';
import { ProjectRoadmapModule } from '../../components/roadmap/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { DashboardLayout } from '../../layouts/index.js';
import { dashboardService } from '../../services/dashboardService.js';

const STATUS_BADGE_MAP = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending: { label: 'Pending Analysis', tone: 'amber' },
  in_progress: { label: 'In Progress', tone: 'amber' },
  completed: { label: 'Completed', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'red' },
};

function MetaItem({ icon, label, value }) {
  const Icon = icon;
  return (
    <div className="rounded-xl border border-border-subtle bg-canvas p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
        <Icon className="h-3.5 w-3.5 text-forest-800" />
        <span>{label}</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-forest-900">{value || 'Not specified'}</p>
    </div>
  );
}

export function ProjectDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'requirements';
  const location = useLocation();
  const { user } = useAuth();
  const justSaved = Boolean(location.state?.justSaved);
  const savedMode = location.state?.savedMode;

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [runningDemo, setRunningDemo] = useState(false);
  const [demoMessage, setDemoMessage] = useState('');

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getProjectById(id);
      setProject(response.data?.project ?? null);
    } catch (err) {
      setError(err.message || 'Unable to load project details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleRunDemoAnalysis = async () => {
    setRunningDemo(true);
    setError('');
    setDemoMessage('');
    try {
      const response = await dashboardService.runDemoAnalysis(id);
      setProject(response.data?.project ?? null);
      setDemoMessage('Sample demo analysis generated for this isolated session.');
    } catch (err) {
      setError(err.message || 'Unable to generate demo analysis preview.');
    } finally {
      setRunningDemo(false);
    }
  };

  const statusInfo = project
    ? STATUS_BADGE_MAP[project.analysisStatus] || { label: 'Pending', tone: 'neutral' }
    : null;
  const isDraft = project?.analysisStatus === 'draft';
  const isPending =
    project?.analysisStatus === 'pending' || project?.analysisStatus === 'in_progress';
  const isCompleted = project?.analysisStatus === 'completed';

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button to="/projects" variant="ghost" size="sm" className="-ml-3">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Projects
          </Button>
          {project && (isDraft || isPending) && (
            <Button to={`/projects/new?draftId=${project.id}`} variant="secondary" size="sm">
              <Edit3 className="h-3.5 w-3.5" />
              {isDraft ? 'Edit & Submit Draft' : 'Edit Submission'}
            </Button>
          )}
        </div>

        {loading ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm text-ink-secondary">Loading project...</p>
          </Card>
        ) : error ? (
          <Card className="p-6 sm:p-8">
            <AuthAlert tone="error">{error}</AuthAlert>
            <div className="mt-4 flex gap-3">
              <Button variant="secondary" size="sm" onClick={loadProject}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
              <Button to="/dashboard" variant="ghost" size="sm">
                Go to Dashboard
              </Button>
            </div>
          </Card>
        ) : project ? (
          <>
            {justSaved && (
              <AuthAlert tone="success">
                {savedMode === 'draft'
                  ? 'Draft saved to your workspace. You can edit or submit it anytime.'
                  : 'Your client request has been saved and queued with Pending Analysis status.'}
              </AuthAlert>
            )}
            {demoMessage && <AuthAlert tone="success">{demoMessage}</AuthAlert>}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={statusInfo.tone}>{statusInfo.label}</StatusBadge>
                  <span className="text-xs text-ink-muted">
                    Created {formatShortDate(project.createdAt)}
                  </span>
                </div>
                <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
                  {project.name}
                </h1>
              </div>

              {user?.isDemo && isPending && (
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  disabled={runningDemo}
                  onClick={handleRunDemoAnalysis}
                >
                  {runningDemo ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating preview...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Run Sample Demo Analysis
                    </>
                  )}
                </Button>
              )}
            </div>

            <AnalysisSteps
              currentStep={isDraft ? 1 : isCompleted ? 3 : 2}
              completedSteps={isDraft ? [] : isCompleted ? [1, 2, 3] : [1]}
            />

            {isPending && !user?.isDemo && (
              <AuthAlert tone="info" title="Queued for AI Analysis">
                Your client&rsquo;s original request is preserved safely in MongoDB with a{' '}
                <strong>Pending Analysis</strong> status. No analysis results are shown yet—the AI
                analysis engine will be connected in the next development step.
              </AuthAlert>
            )}

            {isPending && user?.isDemo && (
              <AuthAlert tone="info" title="Demo Mode: Ready for Sample Analysis">
                Click <strong>Run Sample Demo Analysis</strong> above to explore Requirement
                Classification, Evidence Tracking, Assumptions, Risks, Smart Questions, and Skill
                Matching on this request.
              </AuthAlert>
            )}

            {isDraft && (
              <AuthAlert tone="warning" title="Saved as Draft">
                This project request has not been submitted for analysis yet. Click{' '}
                <strong>Edit &amp; Submit Draft</strong> when you are ready to queue it.
              </AuthAlert>
            )}

            {project.analysis ? (
              <DemoAnalysisPanel
                project={project}
                isDemo={Boolean(user?.isDemo)}
                onProjectUpdated={setProject}
                initialTab={initialTab}
              />
            ) : !isDraft ? (
              <div className="space-y-6">
                <Card className="p-5 sm:p-6">
                  <ProjectReadinessModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
                <Card className="p-5 sm:p-6">
                  <RequirementClassificationModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
                <Card className="p-5 sm:p-6">
                  <AssumptionSimulatorModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
                <Card className="p-5 sm:p-6">
                  <ProjectEstimationModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
                <Card className="p-5 sm:p-6">
                  <ProjectRoadmapModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
                <Card className="p-5 sm:p-6">
                  <FinalReportModule
                    project={project}
                    isDemo={Boolean(user?.isDemo)}
                    onProjectUpdated={setProject}
                  />
                </Card>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetaItem icon={Layers} label="Category" value={project.category || 'Unspecified'} />
              <MetaItem icon={Users} label="Project Type" value={project.projectType} />
              <MetaItem icon={Clock} label="Expected Timeline" value={project.expectedTimeline} />
              <MetaItem
                icon={Calendar}
                label="Last Updated"
                value={formatShortDate(project.updatedAt)}
              />
            </div>

            <Card className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-4">
                <div className="flex items-center gap-2.5">
                  <FolderKanban className="h-4.5 w-4.5 text-forest-800" />
                  <h2 className="font-display text-base font-semibold text-forest-900">
                    Client&rsquo;s Original Request
                  </h2>
                </div>
                <span className="text-xs font-medium tabular-nums text-ink-muted">
                  {project.requestWordCount ?? 0} words
                </span>
              </div>

              {project.originalRequest ? (
                <div className="mt-4 whitespace-pre-wrap rounded-xl border border-border-subtle bg-canvas p-5 text-sm leading-relaxed text-ink">
                  {project.originalRequest}
                </div>
              ) : (
                <p className="mt-4 text-sm italic text-ink-muted">
                  No request text saved in this draft yet.
                </p>
              )}

              {project.additionalContext && (
                <div className="mt-6 border-t border-border-subtle pt-6">
                  <h3 className="font-display text-sm font-semibold text-forest-900">
                    Additional Context
                  </h3>
                  <div className="mt-2.5 whitespace-pre-wrap rounded-xl border border-border-subtle bg-surface-ivory p-4 text-sm leading-relaxed text-ink-secondary">
                    {project.additionalContext}
                  </div>
                </div>
              )}
            </Card>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
