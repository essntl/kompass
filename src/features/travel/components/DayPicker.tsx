import type { ISODate } from '@shared/types';
import { cn } from '@/lib/cn';
import type { DayOption } from '../lib/days';

export interface DayPickerProps {
  days: DayOption[];
  value: ISODate;
  onChange: (date: ISODate) => void;
}

/**
 * I dag · I morgen · the next school days: one row of 44px pills that scrolls sideways
 * on a phone. The chosen day is filled; days without classes are quieter.
 */
export function DayPicker({ days, value, onChange }: DayPickerProps) {
  return (
    <div
      role="group"
      aria-label="Velg dag"
      className="no-scrollbar -mx-(--gutter) flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-(--gutter) py-1"
    >
      {days.map((day) => {
        const selected = day.date === value;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(day.date)}
            aria-label={day.hasClasses ? undefined : `${day.label}, ingen timer`}
            className={cn(
              'h-11 shrink-0 snap-start rounded-full border px-4 text-small font-semibold whitespace-nowrap',
              'transition-[scale,background-color,color,border-color] duration-150 ease-out active:scale-[0.97]',
              selected
                ? 'border-ink bg-ink text-surface'
                : cn(
                    'border-line-strong bg-surface hover:bg-surface-hover',
                    day.hasClasses ? 'text-ink' : 'text-ink-3',
                  ),
            )}
          >
            {day.label}
          </button>
        );
      })}
    </div>
  );
}
