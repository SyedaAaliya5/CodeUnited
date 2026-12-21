import { Calendar, Clock, Edit3, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import {
  formatDeadline,
  isTaskOverdue,
  PRIORITY_STYLES,
  TASK_STATUS_STYLES,
  TASK_STATUSES,
} from './roadmapTheme.js';
import { TaskFormPanel } from './TaskFormPanel.jsx';

export function TaskCard({ task, onUpdate, onDelete, isBusy }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const overdue = isTaskOverdue(task);

  if (editing) {
    return (
      <TaskFormPanel
        initialTask={task}
        saving={isBusy}
        onCancel={() => setEditing(false)}
        onSubmit={(payload) => onUpdate(task.id, payload)}
      />
    );
  }

  return (
    <div
      className={`rounded-xl border bg-surface p-4 transition-all hover:shadow-xs ${
        overdue
          ? 'border-red-300 bg-red-50/25'
          : task.status === 'Blocked'
            ? 'border-red-200'
            : task.status === 'Completed'
              ? 'border-emerald-200 bg-emerald-50/20'
              : 'border-border-subtle'
      }`}
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4
              className={`text-sm font-semibold ${
                task.status === 'Completed'
                  ? 'text-ink-muted line-through'
                  : 'text-forest-900'
              }`}
            >
              {task.title}
            </h4>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium}`}
            >
              {task.priority}
            </span>
            {overdue && (
              <span className="rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                Overdue
              </span>
            )}
            {(task.source === 'manual' || task.isEdited) && (
              <span className="rounded border border-border-subtle bg-surface-ivory px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                {task.source === 'manual' ? 'Manual' : 'Edited'}
              </span>
            )}
          </div>

          {task.description && (
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{task.description}</p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <User className="h-3 w-3" />
              {task.assignee || 'Unassigned'}
            </span>
            <span
              className={`inline-flex items-center gap-1 ${overdue ? 'font-semibold text-red-700' : ''}`}
            >
              <Calendar className="h-3 w-3" />
              {formatDeadline(task.deadline)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {task.estimatedHours}h
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="sr-only" htmlFor={`status-${task.id}`}>
            Status for {task.title}
          </label>
          <select
            id={`status-${task.id}`}
            value={task.status}
            disabled={isBusy}
            onChange={(e) => onUpdate(task.id, { status: e.target.value })}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-brand/25 disabled:opacity-60 cursor-pointer ${
              TASK_STATUS_STYLES[task.status] || TASK_STATUS_STYLES['Not Started']
            }`}
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s} className="bg-surface text-ink">
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => setEditing(true)}
            aria-label={`Edit ${task.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-surface-muted hover:text-forest-900 cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>

          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDelete(task.id)}
                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-border-strong bg-surface px-2 py-1.5 text-[11px] font-medium text-ink-secondary cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete ${task.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-muted hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
