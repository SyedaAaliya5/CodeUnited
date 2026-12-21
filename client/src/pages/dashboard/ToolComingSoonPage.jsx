import { ArrowLeft, Sparkles } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { QUICK_ACCESS_TOOLS } from '../../data/dashboardContent.js';
import { DashboardLayout } from '../../layouts/index.js';

export function ToolComingSoonPage() {
  const { slug } = useParams();
  const tool = QUICK_ACCESS_TOOLS.find((item) => item.slug === slug);
  const Icon = tool?.icon || Sparkles;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl">
        <Button to="/dashboard" variant="ghost" size="sm" className="mb-4 -ml-3">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Button>

        <Card className="p-8 sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-border bg-emerald-soft text-emerald-hover">
            <Icon className="h-6 w-6" />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <StatusBadge tone="amber">Coming Soon</StatusBadge>
            {tool?.category && <StatusBadge tone="neutral">{tool.category}</StatusBadge>}
          </div>

          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            {tool ? tool.title : 'BriefReady AI Tool'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            {tool
              ? tool.description
              : 'This AI-powered analysis tool is scheduled for the next milestone.'}
          </p>

          <div className="mt-6 rounded-xl border border-border-subtle bg-surface-ivory p-4 text-xs leading-relaxed text-ink-secondary">
            This module is not active yet—we never show simulated AI output. Once the AI analysis
            engine is connected in the upcoming step, this tool will run directly on your submitted
            client requests.
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/dashboard" variant="primary" size="md">
              Back to Dashboard
            </Button>
            <Button to="/projects/new" variant="secondary" size="md">
              New Project Analysis
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
