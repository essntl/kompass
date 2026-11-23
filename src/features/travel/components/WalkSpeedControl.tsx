import type { WalkPreset } from '@shared/types';
import { ArrowRight } from 'lucide-react';
import { useId } from 'react';
import { ButtonLink, Chip, ChipGroup, Slider } from '@/components/ui';
import { useSettingsStore, WALK_SPEED_MAX, WALK_SPEED_MIN } from '@/stores/settings';

type Preset = Exclude<WalkPreset, 'custom'>;

const PRESETS: Array<{ value: Preset; label: string }> = [
  { value: 'rolig', label: 'Rolig' },
  { value: 'normal', label: 'Normal' },
  { value: 'rask', label: 'Rask' },
];

/** The chosen speed in words, e.g. "Du går i normalt tempo". */
const IN_WORDS: Record<WalkPreset, string> = {
  rolig: 'Du går i rolig tempo',
  normal: 'Du går i normalt tempo',
  rask: 'Du går i raskt tempo',
  custom: 'Du har valgt din egen fart',
};

/** m/s → "4,7 km/t". */
export function formatWalkSpeed(metresPerSecond: number): string {
  return `${(metresPerSecond * 3.6).toFixed(1).replace('.', ',')} km/t`;
}

export interface WalkSpeedControlProps {
  /**
   * `compact` (the travel page): the three presets and the speed in words, with a link to
   * the settings for fine tuning. `full` (the settings page): the presets and a slider.
   */
  variant?: 'compact' | 'full';
  className?: string;
}

/**
 * Walking speed, stored in m/s and shown in km/h.
 * Writes straight to the settings store; `useDailyPlan` re-plans after a short pause.
 */
export function WalkSpeedControl({ variant = 'full', className }: WalkSpeedControlProps) {
  const walkSpeed = useSettingsStore((s) => s.walkSpeed);
  const walkPreset = useSettingsStore((s) => s.walkPreset);
  const setWalkPreset = useSettingsStore((s) => s.setWalkPreset);
  const setWalkSpeed = useSettingsStore((s) => s.setWalkSpeed);
  const labelId = useId();

  return (
    <div className={className}>
      <span id={labelId} className="text-small font-semibold text-ink">
        Gangfart
      </span>
      <p className="mt-0.5 text-small text-ink-2">
        {IN_WORDS[walkPreset]} <span className="tabular-nums">({formatWalkSpeed(walkSpeed)})</span>
      </p>
      <ChipGroup label="Velg gangfart" className="mt-3">
        {PRESETS.map((preset) => (
          <Chip
            key={preset.value}
            selected={walkPreset === preset.value}
            onClick={() => setWalkPreset(preset.value)}
          >
            {preset.label}
          </Chip>
        ))}
      </ChipGroup>
      {variant === 'full' ? (
        <>
          <Slider
            className="mt-2"
            aria-labelledby={labelId}
            value={walkSpeed}
            onValueChange={setWalkSpeed}
            min={WALK_SPEED_MIN}
            max={WALK_SPEED_MAX}
            step={0.1}
            formatValue={(value) => formatWalkSpeed(value).replace('km/t', 'kilometer i timen')}
          />
          <p className="mt-1 text-small text-ink-2">
            Brukes når vi regner ut hvor lang tid du bruker på å gå til og fra holdeplassen.
          </p>
        </>
      ) : (
        <div className="mt-2 -mb-1 -ml-3">
          <ButtonLink to="/innstillinger" variant="ghost" size="sm" iconRight={<ArrowRight />}>
            Finjuster i innstillinger
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
