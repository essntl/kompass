import { useEffect, useRef, useState } from 'react';
import { Button, Field, Input, SegmentedControl, Sheet } from '@/components/ui';
import { isClock } from '../lib/leaveTime';

export type PickedTime = { mode: 'depart' | 'arrive'; clock: string };

export interface TimePickerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Start values: the current choice, or "leave at" the planned time. */
  initial: PickedTime;
  /**
   * The suggested clock for each mode. Switching mode moves an untouched suggestion to the
   * other one (leave 14:25 → arrive 15:05), so "Fremme kl." never starts at an impossible time.
   */
  suggestions: Record<PickedTime['mode'], string>;
  onPick: (picked: PickedTime) => void;
}

const MODES = [
  { value: 'depart', label: 'Dra kl.' },
  { value: 'arrive', label: 'Fremme kl.' },
] as const;

/** "Velg tidspunkt": leave at or arrive by a time. Only changes what the list shows. */
export function TimePickerSheet({ open, onOpenChange, initial, suggestions, onPick }: TimePickerSheetProps) {
  const [mode, setMode] = useState<PickedTime['mode']>(initial.mode);
  const [clock, setClock] = useState(initial.clock);
  const [error, setError] = useState<string | null>(null);
  // Taken when the sheet opens: the suggestions follow the clock, the open form must not.
  const [suggested, setSuggested] = useState(suggestions);
  const latest = useRef({ initial, suggestions });
  latest.current = { initial, suggestions };

  useEffect(() => {
    if (!open) return;
    const { initial: start, suggestions: now } = latest.current;
    setMode(start.mode);
    setClock(start.clock);
    setSuggested(now);
    setError(null);
  }, [open]);

  const changeMode = (next: PickedTime['mode']) => {
    if (next === mode) return;
    if (clock === suggested[mode]) setClock(suggested[next]);
    setMode(next);
    setError(null);
  };

  const submit = () => {
    if (!isClock(clock)) {
      setError('Skriv inn et klokkeslett, for eksempel 15:30.');
      return;
    }
    onPick({ mode, clock });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Velg tidspunkt"
      description="Se reiser hjem som går etter, eller er fremme før, et klokkeslett."
      footer={
        <Button type="submit" form="trip-time-form" fullWidth>
          Vis reiser
        </Button>
      }
    >
      <form
        id="trip-time-form"
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Når" as="group">
          {(control) => (
            <SegmentedControl
              aria-labelledby={control['aria-labelledby']}
              options={MODES}
              value={mode}
              onChange={changeMode}
            />
          )}
        </Field>
        <Input
          type="time"
          label={mode === 'depart' ? 'Dra fra skolen kl.' : 'Være fremme kl.'}
          value={clock}
          onChange={(event) => {
            setClock(event.target.value);
            setError(null);
          }}
          error={error ?? undefined}
          className="tabular-nums"
        />
      </form>
    </Sheet>
  );
}
