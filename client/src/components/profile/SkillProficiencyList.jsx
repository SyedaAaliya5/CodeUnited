import { PROFICIENCY_LEVELS } from '../../data/profileOptions.js';

export function SkillProficiencyList({ selectedSkills, onChangeProficiency, missingProficiency }) {
  if (selectedSkills.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border-strong bg-surface-ivory/60 p-5 text-center text-sm text-ink-muted">
        Select at least one skill above to choose your proficiency level for each.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {selectedSkills.map((skill) => {
        const isMissing = missingProficiency && !skill.proficiency;
        return (
          <div
            key={skill.name}
            className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center ${
              isMissing
                ? 'border-red-300 bg-status-red-bg/50'
                : 'border-border-subtle bg-canvas/70'
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-forest-900">{skill.name}</p>
              <p className="text-xs text-ink-muted">
                {skill.proficiency ? skill.category : 'Select your level'}
              </p>
            </div>

            <div
              className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap"
              role="radiogroup"
              aria-label={`Proficiency level for ${skill.name}`}
            >
              {PROFICIENCY_LEVELS.map((level) => {
                const active = skill.proficiency === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChangeProficiency(skill.name, level)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'border-emerald-brand bg-emerald-brand text-white shadow-2xs'
                        : 'border-border-strong bg-surface text-ink-secondary hover:border-emerald-brand/45 hover:text-forest-900'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
