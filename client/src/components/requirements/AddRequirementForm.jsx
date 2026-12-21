import { Loader2, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Card } from '../common/index.js';
import { CLASSIFICATIONS } from './requirementTheme.js';

export function AddRequirementForm({ onAdd, onCancel, saving }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classification, setClassification] = useState('Unclear');
  const [evidenceQuote, setEvidenceQuote] = useState('');
  const [confidenceLevel, setConfidenceLevel] = useState('Medium');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (title.trim().length < 3) {
      setError('Requirement title must be at least 3 characters.');
      return;
    }
    setError('');
    const confidenceScore =
      confidenceLevel === 'High' ? 90 : confidenceLevel === 'Medium' ? 65 : 40;
    const ok = await onAdd({
      title: title.trim(),
      description: description.trim(),
      classification,
      evidenceQuote: evidenceQuote.trim(),
      confidenceLevel,
      confidenceScore,
      source: classification === 'Missing' && !evidenceQuote.trim() ? 'Gap Analysis' : 'Manual Entry',
    });
    if (ok) {
      onCancel();
    }
  };

  return (
    <Card className="border-emerald-border bg-emerald-tint/60 p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-forest-900">
          Add Requirement Manually
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close add requirement form"
          className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-forest-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && <p className="text-xs font-medium text-status-red-text">{error}</p>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new-req-title" className="block text-xs font-medium text-forest-900">
              Requirement Title *
            </label>
            <input
              id="new-req-title"
              type="text"
              placeholder="e.g., Invoice PDF export"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-req-class" className="block text-xs font-medium text-forest-900">
                Classification
              </label>
              <select
                id="new-req-class"
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink focus:border-emerald-brand focus:outline-none"
              >
                {CLASSIFICATIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-req-conf" className="block text-xs font-medium text-forest-900">
                Confidence
              </label>
              <select
                id="new-req-conf"
                value={confidenceLevel}
                onChange={(e) => setConfidenceLevel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-2.5 py-2 text-sm text-ink focus:border-emerald-brand focus:outline-none"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="new-req-desc" className="block text-xs font-medium text-forest-900">
            Description
          </label>
          <textarea
            id="new-req-desc"
            rows={2}
            placeholder="Briefly describe what is needed or missing..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-emerald-brand focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="new-req-evidence" className="block text-xs font-medium text-forest-900">
            Supporting Evidence / Original Client Statement
          </label>
          <input
            id="new-req-evidence"
            type="text"
            placeholder="Paste exact client quote (leave empty for Missing requirements)"
            value={evidenceQuote}
            onChange={(e) => setEvidenceQuote(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink focus:border-emerald-brand focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Add Requirement
          </Button>
        </div>
      </form>
    </Card>
  );
}
