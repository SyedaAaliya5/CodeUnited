import { Loader2, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Card } from '../common/index.js';
import { formatInr } from '../../utils/formatInr.js';

export function EstimationControls({ estimation, onApply, saving }) {
  const [hourlyRateInr, setHourlyRateInr] = useState(estimation.hourlyRateInr);
  const [teamSize, setTeamSize] = useState(estimation.teamSize);
  const [durationWeeks, setDurationWeeks] = useState(estimation.durationWeeks);

  useEffect(() => {
    setHourlyRateInr(estimation.hourlyRateInr);
    setTeamSize(estimation.teamSize);
    setDurationWeeks(estimation.durationWeeks);
  }, [estimation.hourlyRateInr, estimation.teamSize, estimation.durationWeeks]);

  const isDirty =
    Number(hourlyRateInr) !== estimation.hourlyRateInr ||
    Number(teamSize) !== estimation.teamSize ||
    Number(durationWeeks) !== estimation.durationWeeks;

  const handleSubmit = (event) => {
    event.preventDefault();
    onApply({
      hourlyRateInr: Number(hourlyRateInr),
      teamSize: Number(teamSize),
      durationWeeks: Number(durationWeeks),
    });
  };

  const handleResetAuto = () => {
    onApply({
      hourlyRateInr: Number(hourlyRateInr),
      teamSize: Number(teamSize),
      durationWeeks: undefined,
    });
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-emerald-brand" />
          <h3 className="font-display text-sm font-semibold text-forest-900">
            Adjust Rate, Team &amp; Timeline
          </h3>
        </div>
        <span className="text-[11px] text-ink-muted">
          Auto duration for {teamSize} member{Number(teamSize) === 1 ? '' : 's'}:{' '}
          <strong className="text-forest-900">
            {estimation.naturalDurationWeeks || estimation.durationWeeks}w
          </strong>
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-3">
          <label htmlFor="est-rate" className="block text-xs font-medium text-forest-900">
            Hourly Rate (₹ / hr)
          </label>
          <input
            id="est-rate"
            type="number"
            min={200}
            max={25000}
            step={50}
            value={hourlyRateInr}
            onChange={(e) => setHourlyRateInr(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm tabular-nums text-ink focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
          />
          <p className="mt-1 text-[10px] text-ink-muted">{formatInr(hourlyRateInr)} per hour</p>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="est-team" className="block text-xs font-medium text-forest-900">
            Team Size ({teamSize})
          </label>
          <input
            id="est-team"
            type="range"
            min={1}
            max={8}
            value={teamSize}
            onChange={(e) => setTeamSize(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-brand cursor-pointer"
          />
          <div className="mt-1 flex justify-between text-[10px] text-ink-muted">
            <span>1</span>
            <span>4</span>
            <span>8</span>
          </div>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="est-duration" className="block text-xs font-medium text-forest-900">
            Duration (weeks)
          </label>
          <input
            id="est-duration"
            type="number"
            min={1}
            max={52}
            value={durationWeeks}
            onChange={(e) => setDurationWeeks(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm tabular-nums text-ink focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
          />
          <p className="mt-1 text-[10px] text-ink-muted">Max 52 wks</p>
        </div>

        <div className="flex flex-wrap gap-2 sm:col-span-3 lg:col-span-4 lg:justify-end">
          <Button type="button" variant="secondary" size="sm" disabled={saving} onClick={handleResetAuto}>
            <RefreshCw className="h-3.5 w-3.5" />
            Auto Duration
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={saving || !isDirty}>
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Recalculate
          </Button>
        </div>
      </form>
    </Card>
  );
}
