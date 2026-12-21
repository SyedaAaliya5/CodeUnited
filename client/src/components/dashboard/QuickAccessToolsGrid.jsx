import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { QUICK_ACCESS_TOOLS } from '../../data/dashboardContent.js';
import { useAuth } from '../../hooks/useAuth.js';
import { StatusBadge } from '../common/index.js';

const DEMO_TOOL_TAB_MAP = {
  'requirement-classification': 'requirements',
  'ai-assumption-simulator': 'assumptions',
  'skill-to-scope-matching': 'skills',
  'impact-and-risk-analysis': 'risks',
  'smart-question-generator': 'questions',
  'project-brief-generator': 'questions',
};

export function QuickAccessToolsGrid() {
  const { user } = useAuth();
  const isDemo = Boolean(user?.isDemo);

  return (
    <section aria-labelledby="quick-access-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="quick-access-heading"
            className="font-display text-lg font-semibold tracking-tight text-forest-900"
          >
            Quick Access Tools
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
            {isDemo
              ? 'Open any tool below to inspect sample analysis output inside Demo Mode.'
              : 'AI analysis modules are currently in development and will unlock right here.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {QUICK_ACCESS_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const targetUrl = isDemo
            ? `/projects/demo-proj-velour?tab=${DEMO_TOOL_TAB_MAP[tool.slug] || 'requirements'}`
            : `/tools/${tool.slug}`;

          return (
            <Link
              key={tool.slug}
              to={targetUrl}
              className="group flex h-full flex-col rounded-2xl border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-brand/40 hover:shadow-[var(--shadow-card-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-ivory text-forest-800 transition-colors group-hover:border-emerald-border group-hover:bg-emerald-soft group-hover:text-emerald-hover">
                  <Icon className="h-5 w-5" />
                </div>
                <StatusBadge tone={isDemo ? 'emerald' : 'neutral'}>
                  {isDemo ? 'Demo Preview' : 'Coming Soon'}
                </StatusBadge>
              </div>

              <h3 className="mt-4 font-display text-[15px] font-semibold text-forest-900">
                {tool.title}
              </h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-ink-secondary">
                {tool.description}
              </p>

              <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-hover group-hover:text-forest-900">
                <span>{isDemo ? 'Try in sample project' : 'View preview'}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
