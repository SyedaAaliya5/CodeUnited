import { ArrowRight, FolderOpen, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatShortDate } from '../../data/dashboardContent.js';
import { Button, Card, StatusBadge } from '../common/index.js';

const ANALYSIS_BADGES = {
  draft: { label: 'Draft', tone: 'neutral' },
  completed: { label: 'Completed', tone: 'emerald' },
  in_progress: { label: 'In Progress', tone: 'amber' },
  pending: { label: 'Pending Analysis', tone: 'amber' },
  failed: { label: 'Failed', tone: 'red' },
};

const READINESS_BADGES = {
  'Ready for Development': 'emerald',
  Ready: 'emerald',
  'Nearly Ready': 'emerald',
  'Almost Ready': 'amber',
  'Needs Improvement': 'amber',
  'Needs Clarification': 'amber',
  'Not Ready': 'red',
};

export function RecentProjectsCard({ projects = [], searchQuery = '', totalProjects = 0 }) {
  const hasFilter = Boolean(searchQuery.trim());

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-display text-base font-semibold text-forest-900">Recent Projects</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {hasFilter
              ? `Filtered by "${searchQuery.trim()}"`
              : totalProjects > 0
                ? 'Your latest client requests and analyses'
                : 'Projects you create will appear here'}
          </p>
        </div>

        {totalProjects > 0 && (
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-hover hover:text-forest-900"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border-subtle bg-surface-ivory text-forest-800">
            <FolderOpen className="h-5 w-5" />
          </div>
          <p className="mt-4 max-w-sm text-sm font-medium text-forest-900">
            {hasFilter
              ? `No projects match "${searchQuery.trim()}".`
              : 'No projects yet. Start by analysing your first client request.'}
          </p>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-muted">
            {hasFilter
              ? 'Try clearing your search or create a new project analysis.'
              : 'Submit a vague email or project note to organize requirements, risks, and clear deliverables.'}
          </p>
          <div className="mt-6">
            <Button to="/projects/new" variant="primary" size="md">
              <Plus className="h-4 w-4" />
              New Project Analysis
            </Button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b border-border-subtle bg-canvas/80 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              <tr>
                <th className="px-5 py-3 sm:px-6">Project</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Readiness</th>
                <th className="px-5 py-3 text-right sm:px-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {projects.map((project) => {
                const statusInfo = ANALYSIS_BADGES[project.analysisStatus] || {
                  label: 'Pending',
                  tone: 'neutral',
                };
                return (
                  <tr key={project.id} className="transition-colors hover:bg-canvas/70">
                    <td className="px-5 py-3.5 sm:px-6">
                      <p className="font-medium text-forest-900">{project.name}</p>
                      {project.category && (
                        <p className="text-xs text-ink-muted">{project.category}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-secondary whitespace-nowrap">
                      {formatShortDate(project.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge tone={statusInfo.tone}>{statusInfo.label}</StatusBadge>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {project.readinessStatus ? (
                        <StatusBadge tone={READINESS_BADGES[project.readinessStatus] || 'neutral'}>
                          {project.readinessScore !== null && project.readinessScore !== undefined
                            ? `${project.readinessScore}% · ${project.readinessStatus}`
                            : project.readinessStatus}
                        </StatusBadge>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right sm:px-6 whitespace-nowrap">
                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-hover hover:text-forest-900"
                      >
                        View Details
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
