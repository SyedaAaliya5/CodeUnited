import { AlertTriangle, CheckCircle2, Clock, ListTodo, TrendingUp } from 'lucide-react';
import { Card } from '../common/index.js';

export function RoadmapProgressTracker({ summary }) {
  const stats = summary || {
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    completionPercentage: 0,
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4.5 w-4.5 text-emerald-brand" />
          <h3 className="font-display text-sm font-semibold text-forest-900">
            Project Progress Tracker
          </h3>
        </div>
        <span className="font-display text-lg font-bold tabular-nums text-emerald-hover">
          {stats.completionPercentage}% Complete
        </span>
      </div>

      <div
        className="mb-5 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={stats.completionPercentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Overall roadmap completion"
      >
        <div
          className="h-full rounded-full bg-emerald-brand transition-all duration-300"
          style={{ width: `${stats.completionPercentage}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border-subtle bg-canvas p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
            <ListTodo className="h-3.5 w-3.5 text-forest-800" />
            Total Tasks
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-forest-900">
            {stats.totalTasks}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Completed
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-700">
            {stats.completedTasks}
          </p>
        </div>

        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-orange-800">
            <Clock className="h-3.5 w-3.5 text-orange-500" />
            Pending
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-orange-600">
            {stats.pendingTasks}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-red-800">
            <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
            Overdue
          </div>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-red-600">
            {stats.overdueTasks}
          </p>
        </div>
      </div>
    </Card>
  );
}
