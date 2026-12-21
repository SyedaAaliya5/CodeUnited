import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { SKILL_CATEGORIES } from '../../data/profileOptions.js';
import { Button } from '../common/index.js';

export function SkillsSelector({ selectedSkills, onToggleSkill, onAddCustomSkill, error }) {
  const [customSkill, setCustomSkill] = useState('');
  const [customError, setCustomError] = useState('');

  const selectedNames = new Set(selectedSkills.map((s) => s.name.toLowerCase()));

  const handleAddCustom = () => {
    const trimmed = customSkill.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!trimmed) {
      setCustomError('Enter a skill name first.');
      return;
    }
    if (trimmed.length > 60) {
      setCustomError('Skill name cannot exceed 60 characters.');
      return;
    }
    if (selectedNames.has(trimmed.toLowerCase())) {
      setCustomError(`"${trimmed}" is already selected.`);
      return;
    }
    onAddCustomSkill(trimmed);
    setCustomSkill('');
    setCustomError('');
  };

  return (
    <div className="space-y-6">
      {/* Selected skills chips */}
      {selectedSkills.length > 0 && (
        <div className="rounded-xl border border-emerald-border/70 bg-emerald-tint p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-forest-900 uppercase">
              Selected Skills ({selectedSkills.length})
            </p>
            <span className="text-[11px] text-ink-muted">Click &times; to remove</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedSkills.map((skill) => (
              <span
                key={skill.name}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-surface px-3 py-1 text-xs font-medium text-forest-900 shadow-2xs"
              >
                {skill.name}
                {skill.isCustom && (
                  <span className="rounded bg-surface-ivory px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                    Custom
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onToggleSkill(skill.name, skill.category)}
                  aria-label={`Remove ${skill.name}`}
                  className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-forest-900 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Categorized skill pickers */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {SKILL_CATEGORIES.map((category) => (
          <div
            key={category.name}
            className="rounded-xl border border-border-subtle bg-canvas/70 p-4"
          >
            <h3 className="text-xs font-semibold tracking-wider text-ink-secondary uppercase">
              {category.name}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {category.skills.map((skillName) => {
                const isSelected = selectedNames.has(skillName.toLowerCase());
                return (
                  <button
                    key={skillName}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onToggleSkill(skillName, category.name)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'border-forest-900 bg-forest-900 text-white shadow-xs'
                        : 'border-border-strong bg-surface text-ink-secondary hover:border-emerald-brand/50 hover:text-forest-900'
                    }`}
                  >
                    {skillName}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Add custom skill */}
      <div className="rounded-xl border border-dashed border-border-strong bg-surface-ivory/60 p-4">
        <label htmlFor="custom-skill-input" className="block text-xs font-semibold text-forest-900">
          Add Custom Skill
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="custom-skill-input"
            type="text"
            placeholder="e.g., Next.js, TypeScript, Prompt Engineering"
            value={customSkill}
            onChange={(e) => {
              setCustomSkill(e.target.value);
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
            Add Skill
          </Button>
        </div>
        {customError && <p className="mt-1.5 text-xs font-medium text-status-red-text">{customError}</p>}
      </div>

      {error && <p className="text-xs font-medium text-status-red-text">{error}</p>}
    </div>
  );
}
