import type { CalendarEvent, ISODate } from '@shared/types';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { cn } from '@/components/ui';
import { addDaysISO, formatDayLong, formatWeekday, toDate } from '@/lib/date';
import { specialKindOn, stripDays, type SpecialKind } from '../logic/layout';
import { upperFirst } from '../logic/labels';

export interface WeekStripProps {
  selected: ISODate;
  today: ISODate;
  events: CalendarEvent[];
  onSelect: (day: ISODate) => void;
}

const DOT: Record<SpecialKind, string> = {
  absence: 'bg-danger',
  deadline: 'bg-accent-soft-ink',
  custom: 'bg-info',
};

const SPOKEN: Record<SpecialKind, string> = {
  absence: 'fravær',
  deadline: 'frist',
  custom: 'egen hendelse',
};

/**
 * The selected day's week as a row of dates (Mon–Fri, plus the weekend when it has
 * something). The selected day is a filled pill, today is labelled "I dag", and a dot
 * marks days with an absence, a deadline or an event of your own. ←/→ move one day.
 */
export function WeekStrip({ selected, today, events, onSelect }: WeekStripProps) {
  const days = stripDays(events, selected);
  const listRef = useRef<HTMLDivElement>(null);
  /** Set when the selection moved by keyboard, so focus follows it. */
  const focusSelected = useRef(false);

  useEffect(() => {
    if (!focusSelected.current) return;
    focusSelected.current = false;
    listRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, [selected]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    focusSelected.current = true;
    onSelect(addDaysISO(selected, event.key === 'ArrowRight' ? 1 : -1));
  }

  return (
    <div
      ref={listRef}
      role="group"
      aria-label="Velg dag i uka"
      onKeyDown={onKeyDown}
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
    >
      {days.map((day) => {
        const isSelected = day === selected;
        const isToday = day === today;
        const special = specialKindOn(events, day);
        const label = [
          upperFirst(formatDayLong(day)),
          isToday ? 'i dag' : null,
          special ? `har ${SPOKEN[special]}` : null,
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <button
            key={day}
            type="button"
            aria-pressed={isSelected}
            aria-label={label}
            aria-current={isToday ? 'date' : undefined}
            // Roving focus: one tab stop for the strip, arrows move inside it.
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(day)}
            className={cn(
              'relative flex h-16 w-full max-w-16 min-w-0 flex-col items-center justify-center gap-0.5 justify-self-center rounded-full',
              'transition-[scale,background-color,color] duration-150 ease-out active:scale-[0.95]',
              isSelected
                ? 'bg-primary text-primary-ink'
                : isToday
                  ? 'bg-primary-soft text-primary-soft-ink hover:bg-primary-soft-hover'
                  : 'text-ink hover:bg-surface-hover',
            )}
          >
            <span
              className={cn(
                'text-caption font-semibold',
                isSelected ? 'text-primary-ink' : isToday ? 'text-primary-soft-ink' : 'text-ink-2',
              )}
            >
              {isToday ? 'I dag' : upperFirst(formatWeekday(day).slice(0, 3))}
            </span>
            <span className="font-display text-heading leading-none font-semibold nums">
              {toDate(day).getDate()}
            </span>
            <span
              aria-hidden
              className={cn(
                'size-1.5 rounded-full',
                special ? (isSelected ? 'bg-primary-ink' : DOT[special]) : 'bg-transparent',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
