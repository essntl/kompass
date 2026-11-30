import type { ISODate, LocalDateTime } from '@shared/types';
import { Check, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, Input, Sheet, cn } from '@/components/ui';
import { formatDuration } from '@/lib/date';
import { useTravelStore } from '@/stores/travel';
import {
  EARLIER_SHIFTS,
  LATER_SHIFTS,
  clockOf,
  clockToMinutes,
  isClock,
  leaveShift,
  leaveTimePatch,
  shiftedLeaveTime,
} from '../lib/leaveTime';

export interface LeaveTimeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  direction: 'earlier' | 'later';
  date: ISODate;
  /** "i dag", "i morgen", "på fredag". */
  dayWord: string;
  /** The same day for "bare …": "i dag", "i morgen", "fre. 4. des." (see `oneDayWord`). */
  onlyDayWord: string;
  firstClassStart: LocalDateTime;
  lastClassEnd: LocalDateTime;
  /** The current override (`HH:mm`), if any. */
  leaveSchoolAt: string | null;
  /** Called after the leave time changed, with the new time (null = back to normal). */
  onChanged?: (clock: string | null) => void;
}

/**
 * "Ferdig tidligere" / "Blir lenger": move when the student leaves school, for this day
 * only. Quick choices (30 min, 1 t) or a time of their own.
 */
export function LeaveTimeSheet({
  open,
  onOpenChange,
  direction,
  date,
  dayWord,
  onlyDayWord,
  firstClassStart,
  lastClassEnd,
  leaveSchoolAt,
  onChanged,
}: LeaveTimeSheetProps) {
  const setOverride = useTravelStore((s) => s.setOverride);
  const end = clockOf(lastClassEnd);
  const [custom, setCustom] = useState(end);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCustom(leaveSchoolAt ?? end);
    setError(null);
  }, [open, leaveSchoolAt, end]);

  const apply = (clock: string | null) => {
    const patch = leaveTimePatch(lastClassEnd, clock);
    setOverride(date, patch);
    onChanged?.(patch.leaveSchoolAt ?? null);
    onOpenChange(false);
  };

  const applyCustom = () => {
    if (!isClock(custom)) {
      setError('Skriv inn et klokkeslett, for eksempel 15:30.');
      return;
    }
    if (clockToMinutes(custom) < clockToMinutes(clockOf(firstClassStart))) {
      setError(`Første time starter ${clockOf(firstClassStart)}. Velg et senere tidspunkt.`);
      return;
    }
    apply(custom);
  };

  const shifts = direction === 'earlier' ? EARLIER_SHIFTS : LATER_SHIFTS;
  const currentShift = leaveShift(lastClassEnd, leaveSchoolAt ?? undefined);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={direction === 'earlier' ? `Ferdig tidligere ${dayWord}` : `Blir lenger ${dayWord}`}
      description={`Siste time slutter ${end}. Reisen hjem regnes fra når du drar, bare ${onlyDayWord}.`}
    >
      <div className="flex flex-col gap-5">
        <ul className="flex flex-col gap-2" aria-label="Raske valg">
          {shifts.map((shift) => {
            const clock = shiftedLeaveTime(lastClassEnd, shift, firstClassStart);
            const selected = currentShift === clockToMinutes(clock) - clockToMinutes(end) && currentShift !== 0;
            const words = `${formatDuration(Math.abs(shift))} ${shift < 0 ? 'tidligere' : 'lenger'}`;
            return (
              <li key={shift}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => apply(clock)}
                  className={cn(
                    'flex min-h-14 w-full items-center justify-between gap-3 rounded-md border px-4 text-left',
                    'transition-[background-color,border-color,scale] duration-150 ease-out active:scale-[0.98]',
                    selected ? 'border-ink bg-surface-2' : 'border-line-strong bg-surface hover:bg-surface-hover',
                  )}
                >
                  <span className="text-body font-semibold text-ink">{words.charAt(0).toUpperCase() + words.slice(1)}</span>
                  <span className="flex items-center gap-2 text-body text-ink-2 tabular-nums">
                    Drar {clock}
                    {selected ? <Check aria-hidden className="size-5 text-ink" /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            applyCustom();
          }}
        >
          <Input
            type="time"
            label="Annet tidspunkt"
            value={custom}
            onChange={(event) => {
              setCustom(event.target.value);
              setError(null);
            }}
            error={error ?? undefined}
            className="tabular-nums"
          />
          <Button type="submit" variant="secondary">
            Drar kl. {isClock(custom) ? custom : '…'}
          </Button>
        </form>

        {leaveSchoolAt ? (
          <Button variant="ghost" icon={<RotateCcw />} onClick={() => apply(null)}>
            Tilbake til vanlig tid ({end})
          </Button>
        ) : null}
      </div>
    </Sheet>
  );
}
