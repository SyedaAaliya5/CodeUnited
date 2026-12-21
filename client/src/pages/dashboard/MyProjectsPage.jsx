import { ArrowRight, FolderKanban, Loader2, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { DashboardLayout } from '../../layouts/index.js';
import { dashboardService } from '../../services/dashboardService.js';

const FILTER_TABS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending Analysis' },
  { key: 'draft', label: 'Drafts' },
  { key: 'completed', label: 'Completed' },
];

const STATUS_BADGES = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending: { label: 'Pending Analysis', tone: 'amber' },
  in_progress: { label: 'In Progress', tone: 'amber' },
  completed: { label: 'Completed', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'red' },
};

export function MyProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialStatus = searchParams.get('status') || '';

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProjects = useCallback(async (search, status) => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getProjects({ q: search.trim(), status });
      setProjects(response.data?.projects || []);
    } catch (err) {
      setError(err.message || 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProjects(query, statusFilter);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, statusFilter, loadProjects]);

  const updateParams = (nextQ, nextStatus) => {
    const params = {};
    if (nextQ.trim()) params.q = nextQ.trim();
    if (nextStatus) params.status = nextStatus;
    setSearchParams(params, { replace: true });
  };

  const handleSearchChange = (value) => {
    setQuery(value);
    updateParams(value, statusFilter);
  };

  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    updateParams(query, nextStatus);
  };

  return (
    <DashboardLayout searchValue={query} onSearchChange={handleSearchChange}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
              My Projects
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              View, resume drafts, and track every client request saved under your account.
            </p>
          </div>
          <Button to="/projects/new" variant="primary" size="md">
            <Plus className="h-4 w-4" />
            New Project Analysis
          </Button>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by status">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleStatusChange(tab.key)}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-forest-900 bg-forest-900 text-white'
                    : 'border-border-subtle bg-surface text-ink-secondary hover:border-emerald-brand/40 hover:text-forest-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm text-ink-secondary">Loading projects...</p>
          </Card>
        ) : error ? (
          <Card className="p-6">
            <AuthAlert tone="error">{error}</AuthAlert>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => loadProjects(query, statusFilter)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </Card>
        ) : projects.length === 0 ? (
          <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border-subtle bg-surface-ivory text-forest-800">
              <FolderKanban className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-forest-900">
              {query.trim()
                ? `No projects match "${query.trim()}"`
                : statusFilter === 'draft'
                  ? 'No saved drafts yet'
                  : 'No projects yet'}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              {query.trim()
                ? 'Try a different search term or clear your filter.'
                : 'Start by pasting a client request or saving a draft for later.'}
            </p>
            <Button to="/projects/new" variant="primary" size="md" className="mt-6">
              <Plus className="h-4 w-4" />
              New Project Analysis
            </Button>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-border-subtle bg-canvas text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Project</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Updated</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {projects.map((project) => {
                    const badge = STATUS_BADGES[project.analysisStatus] || {
                      label: project.analysisStatus,
                      tone: 'neutral',
                    };
                    return (
                      <tr key={project.id} className="transition-colors hover:bg-canvas/60">
                        <td className="px-6 py-4">
                          <p className="font-medium text-forest-900">{project.name}</p>
                          <p className="text-xs text-ink-muted">
                            {project.requestWordCount ?? 0} words
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-secondary">
                          {project.category || '—'}
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-secondary whitespace-nowrap">
                          {formatShortDate(project.updatedAt || project.createdAt)}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <Link
                            to={
                              project.analysisStatus === 'draft'
                                ? `/projects/new?draftId=${project.id}`
                                : `/projects/${project.id}`
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-hover hover:text-forest-900"
                          >
                            {project.analysisStatus === 'draft' ? 'Resume Draft' : 'View Details'}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
