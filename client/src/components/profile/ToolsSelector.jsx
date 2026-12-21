import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { TOOL_OPTIONS } from '../../data/profileOptions.js';
import { Button } from '../common/index.js';

export function ToolsSelector({ selectedTools, onToggleTool, onAddCustomTool }) {
  const [customTool, setCustomTool] = useState('');
  const [customError, setCustomError] = useState('');

  const selectedNames = new Set(selectedTools.map((t) => t.name.toLowerCase()));
  const customSelected = selectedTools.filter((t) => t.isCustom);

  const handleAddCustom = () => {
    const trimmed = customTool.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!trimmed) {
      setCustomError('Enter a tool name first.');
      return;
    }
    if (trimmed.length > 60) {
      setCustomError('Tool name cannot exceed 60 characters.');
      return;
    }
    if (selectedNames.has(trimmed.toLowerCase())) {
      setCustomError(`"${trimmed}" is already added.`);
      return;
    }
    onAddCustomTool(trimmed);
    setCustomTool('');
    setCustomError('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TOOL_OPTIONS.map((toolName) => {
          const active = selectedNames.has(toolName.toLowerCase());
          return (
            <button
              key={toolName}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleTool(toolName)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? 'border-forest-900 bg-forest-900 text-white shadow-xs'
                  : 'border-border-strong bg-surface text-ink-secondary hover:border-emerald-brand/50 hover:text-forest-900'
              }`}
            >
              {toolName}
            </button>
          );
        })}

        {customSelected.map((tool) => (
          <span
            key={tool.name}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-border bg-emerald-soft px-3 py-1.5 text-xs font-medium text-forest-900"
          >
            {tool.name}
            <button
              type="button"
              onClick={() => onToggleTool(tool.name)}
              aria-label={`Remove ${tool.name}`}
              className="flex h-4 w-4 items-center justify-center rounded-full text-emerald-hover hover:bg-emerald-border/50 cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex flex-col gap-2 pt-1 sm:flex-row">
        <input
          id="custom-tool-input"
          type="text"
          placeholder="Add another tool (e.g., Docker, Linear, Notion)"
          value={customTool}
          onChange={(e) => {
            setCustomTool(e.target.value);
            if (customError) setCustomError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          className="flex-1 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/75 focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
        />
        <Button type="button" variant="secondary" size="md" onClick={handleAddCustom}>
          <Plus className="h-4 w-4" />
          Add Tool
        </Button>
      </div>
      {customError && <p className="text-xs font-medium text-status-red-text">{customError}</p>}
    </div>
  );
}
