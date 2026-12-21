import {
  CheckCircle2,
  FileQuestion,
  FileText,
  Gauge,
  IndianRupee,
  Layers,
  ListChecks,
  Map,
  SearchCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Card, StatusBadge } from '../common/index.js';
import { AssumptionSimulatorModule } from '../assumptions/index.js';
import { ProjectEstimationModule } from '../estimation/index.js';
import { ProjectReadinessModule } from '../readiness/index.js';
import { FinalReportModule } from '../report/index.js';
import { RequirementClassificationModule } from '../requirements/index.js';
import { ProjectRoadmapModule } from '../roadmap/index.js';

const TABS = [
  { id: 'readiness', label: 'Readiness Score', icon: Gauge },
  { id: 'requirements', label: 'Classification & Evidence', icon: SearchCheck },
  { id: 'assumptions', label: 'Assumption Simulator', icon: Sparkles },
  { id: 'estimation', label: 'Cost & Time (₹)', icon: IndianRupee },
  { id: 'roadmap', label: 'Roadmap & Tasks', icon: Map },
  { id: 'risks', label: 'Impact & Risks', icon: ShieldAlert },
  { id: 'questions', label: 'Questions & Deliverables', icon: FileQuestion },
  { id: 'skills', label: 'Skill-to-Scope Match', icon: Layers },
  { id: 'report', label: 'Final Report', icon: FileText },
];

const SEVERITY_TONE = {
  High: 'red',
  Medium: 'amber',
  Low: 'emerald',
};

export function DemoAnalysisPanel({
  project,
  isDemo = false,
  onProjectUpdated,
  initialTab = 'requirements',
}) {
  const normalizedInitial =
    initialTab === 'evidence' ? 'requirements' : initialTab;
  const validInitial = TABS.some((t) => t.id === normalizedInitial)
    ? normalizedInitial
    : 'requirements';
  const [activeTab, setActiveTab] = useState(validInitial);

  const analysis = project?.analysis;
  if (!analysis) return null;

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-emerald-tint px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-900 text-emerald-border">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-forest-900">
                Analysis Workspace
              </h2>
              {isDemo && (
                <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                  Demo Data
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-secondary">{analysis.summary}</p>
          </div>
        </div>

        {project.readinessScore !== null && project.readinessScore !== undefined && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-border bg-surface px-3.5 py-2">
            <span className="font-display text-xl font-bold tabular-nums text-forest-900">
              {project.readinessScore}
            </span>
            <div className="leading-tight">
              <p className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                Readiness
              </p>
              <p className="text-xs font-semibold text-emerald-hover">{project.readinessStatus}</p>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1.5 overflow-x-auto border-b border-border-subtle bg-canvas px-4 py-2.5 sm:px-6"
        role="tablist"
        aria-label="Analysis sections"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-forest-900 bg-forest-900 text-white'
                  : 'border-transparent bg-transparent text-ink-secondary hover:bg-surface hover:text-forest-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-6">
        {activeTab === 'readiness' && (
          <ProjectReadinessModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
            onJumpToTab={setActiveTab}
          />
        )}

        {activeTab === 'requirements' && (
          <RequirementClassificationModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
          />
        )}

        {activeTab === 'assumptions' && (
          <AssumptionSimulatorModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
            onJumpToRequirement={() => setActiveTab('requirements')}
          />
        )}

        {activeTab === 'estimation' && (
          <ProjectEstimationModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
          />
        )}

        {activeTab === 'roadmap' && (
          <ProjectRoadmapModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
          />
        )}

        {activeTab === 'risks' && (
          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-forest-900">
              Impact &amp; Risk Analysis
            </h3>
            {(analysis.risks || []).map((risk) => (
              <div
                key={risk.title}
                className="rounded-xl border border-border-subtle bg-canvas p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-forest-900">{risk.title}</p>
                  <StatusBadge tone={SEVERITY_TONE[risk.severity] || 'neutral'}>
                    {risk.severity} &middot; {risk.impact}
                  </StatusBadge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {risk.mitigation}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-border-subtle bg-canvas p-5">
              <div className="flex items-center gap-2">
                <FileQuestion className="h-4 w-4 text-emerald-brand" />
                <h3 className="font-display text-sm font-semibold text-forest-900">
                  Smart Clarification Questions
                </h3>
              </div>
              <ol className="mt-3.5 space-y-3 text-sm text-ink-secondary">
                {(analysis.smartQuestions || []).map((q, idx) => (
                  <li key={q} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest-900 text-[11px] font-bold text-emerald-border">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{q}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-border-subtle bg-canvas p-5">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-emerald-brand" />
                <h3 className="font-display text-sm font-semibold text-forest-900">
                  Deliverables Checklist
                </h3>
              </div>
              <ul className="mt-3.5 space-y-2.5 text-sm text-ink-secondary">
                {(analysis.deliverables || []).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'skills' && analysis.skillMatch && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-border bg-emerald-tint p-4">
              <div>
                <p className="text-sm font-semibold text-forest-900">Overall Skill-to-Scope Match</p>
                <p className="mt-0.5 text-xs text-ink-secondary">{analysis.skillMatch.summary}</p>
              </div>
              <span className="font-display text-2xl font-bold tabular-nums text-emerald-hover">
                {analysis.skillMatch.score}%
              </span>
            </div>

            <div className="space-y-3">
              {(analysis.skillMatch.breakdown || []).map((item) => (
                <div
                  key={item.skill}
                  className="rounded-xl border border-border-subtle bg-canvas p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-forest-900">{item.skill}</span>
                    <span className="font-bold tabular-nums text-forest-900">{item.match}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full ${item.match < 60 ? 'bg-orange-500' : 'bg-emerald-brand'}`}
                      style={{ width: `${item.match}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">{item.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'report' && (
          <FinalReportModule
            project={project}
            isDemo={isDemo}
            onProjectUpdated={onProjectUpdated}
          />
        )}
      </div>
    </Card>
  );
}
