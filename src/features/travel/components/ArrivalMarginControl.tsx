import { useId } from 'react';
import { Chip, ChipGroup, Slider } from '@/components/ui';
import {
  ARRIVAL_MINUTES_MAX,
  ARRIVAL_MINUTES_MIN,
  ARRIVAL_PRESETS,
  arrivalWindowFor,
  useSettingsStore,
} from '@/stores/settings';

export interface ArrivalMarginControlProps {
  /**
   * `compact` (the travel page): presets and slider without the extra help text.
   * `full` (the settings page): includes a short explanation of how routes change.
   */
  variant?: 'compact' | 'full';
  className?: string;
}

/** Human-readable Norwegian description of the active arrival window. */
export function describeArrivalWindow(minutes: number): string {
  const { min, max } = arrivalWindowFor(minutes);
  if (max === 0) return 'Du sikter på å være fremme akkurat når timen starter';
  if (min === max) return `Vi finner avganger fremme ca. ${max} min før timen`;
  return `Vi finner avganger fremme ${min}–${max} min før timen`;
}

/**
 * Customises how early before class the student wants to arrive (0–30 min, default 15).
 * Writes straight to the settings store; `useDailyPlan` re-plans after a short pause.
 */
export function ArrivalMarginControl({ variant = 'full', className }: ArrivalMarginControlProps) {
  const arrivalMinutes = useSettingsStore((s) => s.arrivalMinutes);
  const setArrivalMinutes = useSettingsStore((s) => s.setArrivalMinutes);
  const labelId = useId();

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <span id={labelId} className="text-small font-semibold text-ink">
          Fremme før timen
        </span>
        <span className="nums text-small font-semibold text-primary">
          {arrivalMinutes === 0 ? 'Ved skolestart' : `${arrivalMinutes} min`}
        </span>
      </div>
      <p className="mt-0.5 text-small text-ink-2 tabular-nums">
        {describeArrivalWindow(arrivalMinutes)}
      </p>

      <ChipGroup label="Velg hvor tidlig du vil være fremme" className="mt-3">
        {ARRIVAL_PRESETS.map((minutes) => (
          <Chip
            key={minutes}
            selected={arrivalMinutes === minutes}
            onClick={() => setArrivalMinutes(minutes)}
          >
            {minutes} min
          </Chip>
        ))}
      </ChipGroup>

      <Slider
        className="mt-2"
        aria-labelledby={labelId}
        value={arrivalMinutes}
        onValueChange={setArrivalMinutes}
        min={ARRIVAL_MINUTES_MIN}
        max={ARRIVAL_MINUTES_MAX}
        step={1}
        formatValue={(value) =>
          value === 0 ? 'Ved skolestart (0 minutter før)' : `${value} minutter før timen`
        }
      />

      {variant === 'full' ? (
        <p className="mt-1 text-small text-ink-2">
          Standard er 10–15 min før timen. Endrer du dette, foreslår vi avganger som passer ønsket ditt.
        </p>
      ) : null}
    </div>
  );
}
