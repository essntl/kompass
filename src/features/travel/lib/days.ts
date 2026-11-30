import type { CalendarEvent, ISODate } from '@shared/types';
import { addDaysISO, formatDayShort, isWeekend, parseLocal, toISODate, toLocalDateTime } from '@/lib/date';
import { attendedClassesOn } from './planDay';
import { capitalize } from './format';

export interface DayOption {
  date: ISODate;
  label: string;
  hasClasses: boolean;
}

/**
 * The days the travel page offers: today, tomorrow and the next school days
 * (weekdays with classes), `count` in total, looking at most three weeks ahead.
 */
export function travelDays(events: CalendarEvent[], now: Date, count = 6): DayOption[] {
  const today = toISODate(now);
  const option = (date: ISODate, label: string): DayOption => ({
    date,
    label,
    hasClasses: attendedClassesOn(events, date).length > 0,
  });
  const days: DayOption[] = [option(today, 'I dag'), option(addDaysISO(today, 1), 'I morgen')];
  for (let offset = 2; offset < 21 && days.length < count; offset += 1) {
    const date = addDaysISO(today, offset);
    if (isWeekend(date)) continue;
    const day = option(date, capitalize(formatDayShort(date)));
    if (day.hasClasses) days.push(day);
  }
  return days;
}

/**
 * The day of a one-day choice, so "Bare …" cannot be read as a weekly rule: "i dag",
 * "i morgen", else the date ("fre. 4. des.", never "på fredag").
 */
export function oneDayWord(date: ISODate, now: Date): string {
  const today = toISODate(now);
  if (date === today) return 'i dag';
  if (date === addDaysISO(today, 1)) return 'i morgen';
  return formatDayShort(date);
}

/** After school, today stays the travel day this long, for the next departures home. */
export const HOME_WINDOW_MIN = 180;

/**
 * The day to open on: today until a while after the student leaves school (the end of the
 * last class, or today's `leaveSchoolAt` override), so the next departures home stay one tap
 * away; otherwise the next day in the list with classes (or today when there is none).
 */
export function defaultTravelDay(
  days: DayOption[],
  events: CalendarEvent[],
  now: Date,
  leaveSchoolAt?: string | null,
): ISODate {
  const today = days[0];
  if (today?.hasClasses) {
    const classes = attendedClassesOn(events, today.date);
    const lastEnd = classes.reduce((latest, c) => (c.end > latest ? c.end : latest), '');
    const leave = leaveSchoolAt && /^\d{2}:\d{2}$/.test(leaveSchoolAt) ? `${today.date}T${leaveSchoolAt}` : lastEnd;
    const until = toLocalDateTime(new Date(parseLocal(leave).getTime() + HOME_WINDOW_MIN * 60_000));
    if (toLocalDateTime(now) < until) return today.date;
  }
  return days.slice(1).find((day) => day.hasClasses)?.date ?? days[0]?.date ?? toISODate(now);
}
