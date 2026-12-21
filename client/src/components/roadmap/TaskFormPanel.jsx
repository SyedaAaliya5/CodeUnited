import { Loader2, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Card } from '../common/index.js';
import { TASK_PRIORITIES, TASK_STATUSES } from './roadmapTheme.js';

export function TaskFormPanel({ phases = [], initialPhaseId, initialTask = null, onSubmit, onCancel, saving }) {
  const isEdit = Boolean(initialTask);
  const [form, setForm] = useState({
    phaseId: initialPhaseId || phases[0]?.id || '',
    title: initialTask?.title || '',
    description: initialTask?.description || '',
    assignee: initialTask?.assignee || '',
    deadline: initialTask?.deadline || '',
    status: initialTask?.status || 'Not Started',
    priority: initialTask?.priority || 'Medium',
    estimatedHours: initialTask?.estimatedHours ?? 4,
  });
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }
    const payload = {
      ...(isEdit ? {} : { phaseId: form.phaseId }),
      title: form.title.trim(),
      description: form.description.trim(),
      assignee: form.assignee.trim() || 'Unassigned',
      deadline: form.deadline,
      status: form.status,
      priority: form.priority,
      estimatedHours: Number(form.estimatedHours) || 4,
    };
    const ok = await onSubmit(payload);
    if (ok) onCancel();
  };

  return (
    <Card className="border-emerald-border bg-emerald-tint/60 p-5">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="font-display text-sm font-semibold text-forest-900">
          {isEdit ? 'Edit Task' : 'Add New Task'}
        </h4>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close task form"
          className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-forest-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && <p className="text-xs font-medium text-status-red-text">{error}</p>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-forest-900">Task Title *</label>
            <input
              type="text"
              placeholder="e.g., Implement webhook retry logic"
              value={form.title}
              onChange={handleChange('title')}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
              required
            />
          </div>

          {!isEdit && (
            <div>
              <label className="block text-xs font-medium text-forest-900">Development Phase</label>
              <select
                value={form.phaseId}
                onChange={handleChange('phaseId')}
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
              >
                {phases.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-forest-900">Description</label>
          <textarea
            rows={2}
            placeholder="Brief task details or acceptance criteria..."
            value={form.description}
            onChange={handleChange('description')}
            className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="col-span-2 sm:col-span-2">
            <label className="block text-xs font-medium text-forest-900">Assignee</label>
            <input
              type="text"
              placeholder="e.g., Aarav"
              value={form.assignee}
              onChange={handleChange('assignee')}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-forest-900">Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={handleChange('deadline')}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-forest-900">Priority</label>
            <select
              value={form.priority}
              onChange={handleChange('priority')}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-forest-900">Status</label>
            <select
              value={form.status}
              onChange={handleChange('status')}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2 py-1.5 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={saving}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : !isEdit ? (
              <Plus className="h-3.5 w-3.5" />
            ) : null}
            {isEdit ? 'Save Task' : 'Add Task'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
