import { useMemo } from 'react';
import { useTimetableStore } from '@/stores/timetable';
import { dayOverview, nextClassState, type DayOverview, type NextClassState } from './logic/schedule';

export interface Schedule {
  next: NextClassState;
  overview: DayOverview | null;
  /** True when the timetable has no classes at all. */
  timetableEmpty: boolean;
}

/** Next class and the day's classes, recomputed once a minute however fast `now` ticks. */
export function useSchedule(now: Date): Schedule {
  const events = useTimetableStore((s) => s.events);
  const minute = Math.floor(now.getTime() / 60_000);
  return useMemo(() => {
    const at = new Date(minute * 60_000);
    return {
      next: nextClassState(events, at),
      overview: dayOverview(events, at),
      timetableEmpty: !events.some((e) => e.kind === 'class'),
    };
  }, [events, minute]);
}
