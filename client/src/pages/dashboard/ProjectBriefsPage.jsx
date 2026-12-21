import { ArrowRight, FileText, Loader2, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthAlert } from '../../components/auth/index.js';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { formatShortDate } from '../../data/dashboardContent.js';
import { DashboardLayout } from '../../layouts/index.js';
import { dashboardService } from '../../services/dashboardService.js';

export function ProjectBriefsPage() {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBriefs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardService.getProjects({ briefOnly: true });
      setBriefs(response.data?.projects || []);
    } catch (err) {
      setError(err.message || 'Unable to load saved project briefs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBriefs();
  }, [loadBriefs]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
              Project Briefs
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Access finalized, structured project briefs saved from completed analyses.
            </p>
          </div>
          <Button to="/projects/new" variant="primary" size="md">
            <Plus className="h-4 w-4" />
            New Project Analysis
          </Button>
        </div>

        {loading ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm text-ink-secondary">Loading project briefs...</p>
          </Card>
        ) : error ? (
          <Card className="p-6">
            <AuthAlert tone="error">{error}</AuthAlert>
            <Button variant="secondary" size="sm" className="mt-4" onClick={loadBriefs}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </Card>
        ) : briefs.length === 0 ? (
          <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border-subtle bg-surface-ivory text-forest-800">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-forest-900">
              No saved project briefs yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              Completed analyses converted into project briefs will be organized and stored here for
              easy client sign-off.
            </p>
            <Button to="/projects/new" variant="primary" size="md" className="mt-6">
              <Plus className="h-4 w-4" />
              New Project Analysis
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {briefs.map((brief) => (
              <Link key={brief.id} to={`/projects/${brief.id}?tab=questions`} className="block">
                <Card interactive className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-base font-semibold text-forest-900">
                      {brief.name}
                    </h2>
                    <StatusBadge tone="emerald">Saved</StatusBadge>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
                    <span>Updated {formatShortDate(brief.updatedAt || brief.createdAt)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-hover">
                      Open Brief <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
