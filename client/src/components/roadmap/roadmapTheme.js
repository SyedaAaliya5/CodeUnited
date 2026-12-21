export const TASK_STATUSES = ['Not Started', 'In Progress', 'Completed', 'Blocked'];
export const TASK_PRIORITIES = ['High', 'Medium', 'Low'];

export const TASK_STATUS_STYLES = {
  'Not Started': 'bg-surface-muted text-ink-secondary border-border-strong',
  'In Progress': 'bg-orange-50 text-orange-800 border-orange-300',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Blocked: 'bg-red-100 text-red-800 border-red-300',
};

export const PRIORITY_STYLES = {
  Critical: 'bg-red-100 text-red-800 border-red-300',
  High: 'bg-orange-100 text-orange-800 border-orange-300',
  Medium: 'bg-surface-ivory text-forest-900 border-border-strong',
  Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export function isTaskOverdue(task) {
  if (!task?.deadline || task.status === 'Completed') return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.deadline < today;
}

export function formatDeadline(dateStr) {
  if (!dateStr) return 'No deadline';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
