import type { ISODate, LocalDateTime } from '@shared/types';
import type { DayOverride } from '@/stores/travel';
import { formatDuration } from '@/lib/date';

/**
 * "Ferdig tidligere i dag" / "Blir lenger i dag": when the student leaves school instead of
 * after the last class. Stored as `DayOverride.leaveSchoolAt` (`HH:mm`) for one date.
 * Pure functions, no I/O.
 */

/** The quick choices, in minutes relative to the end of the last class. */
export const EARLIER_SHIFTS = [-30, -60] as const;
export const LATER_SHIFTS = [30, 60] as const;

const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;
const LAST_MINUTE = 23 * 60 + 59;

export function isClock(value: string | undefined | null): value is string {
  return typeof value === 'string' && CLOCK.test(value);
}

/** "14:25" → 865. */
export function clockToMinutes(clock: string): number {
  const match = CLOCK.exec(clock);
  if (!match) throw new Error(`Not a clock time: ${clock}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** 865 → "14:25", kept inside the day (00:00–23:59). */
export function minutesToClock(minutes: number): string {
  const m = Math.min(LAST_MINUTE, Math.max(0, Math.round(minutes)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** The clock part of a local date-time: "2026-11-27T14:25" → "14:25". */
export function clockOf(value: LocalDateTime): string {
  return value.slice(11, 16);
}

/** Adds minutes to a clock time, kept inside the day. */
export function shiftClock(clock: string, minutes: number): string {
  return minutesToClock(clockToMinutes(clock) + minutes);
}

/** When the student leaves school on a date: the override, or the end of the last class. */
export function effectiveLeaveAt(date: ISODate, lastEnd: LocalDateTime, override?: DayOverride): LocalDateTime {
  return isClock(override?.leaveSchoolAt) ? `${date}T${override.leaveSchoolAt}` : lastEnd;
}

/**
 * The leave time for a quick choice: `shift` minutes from the end of the last class. Never
 * before the first class has started (`firstStart`), never past midnight.
 */
export function shiftedLeaveTime(lastEnd: LocalDateTime, shift: number, firstStart?: LocalDateTime): string {
  const shifted = clockToMinutes(clockOf(lastEnd)) + shift;
  const earliest = firstStart ? clockToMinutes(clockOf(firstStart)) : 0;
  return minutesToClock(Math.max(earliest, shifted));
}

/**
 * The store patch for a new leave time. Leaving when the last class ends is no override,
 * so it clears the field instead.
 */
export function leaveTimePatch(lastEnd: LocalDateTime, clock: string | null): Pick<DayOverride, 'leaveSchoolAt'> {
  if (clock === null || !isClock(clock) || clock === clockOf(lastEnd)) return { leaveSchoolAt: undefined };
  return { leaveSchoolAt: clock };
}

/** Minutes the override moves the leave time (negative = earlier). 0 without an override. */
export function leaveShift(lastEnd: LocalDateTime, leaveSchoolAt?: string): number {
  if (!isClock(leaveSchoolAt)) return 0;
  return clockToMinutes(leaveSchoolAt) - clockToMinutes(clockOf(lastEnd));
}

/** Trip length to assume for "Fremme kl." when no trip has been found. */
export const FALLBACK_TRIP_MINUTES = 45;

/**
 * The "Fremme kl." to start from in "Velg tidspunkt": leaving at `departClock` and
 * travelling as long as the usual trip (or `FALLBACK_TRIP_MINUTES`), rounded up to five
 * minutes – a time one can actually arrive by. Kept inside the day.
 */
export function suggestArriveBy(departClock: string, tripMinutes?: number | null): string {
  const minutes = tripMinutes != null && tripMinutes > 0 ? tripMinutes : FALLBACK_TRIP_MINUTES;
  return minutesToClock(Math.ceil((clockToMinutes(departClock) + minutes) / 5) * 5);
}

/** "Ferdig 30 min tidligere", "Blir 1 t lenger"; null without a change. */
export function describeLeaveShift(lastEnd: LocalDateTime, leaveSchoolAt?: string): string | null {
  const shift = leaveShift(lastEnd, leaveSchoolAt);
  if (shift === 0) return null;
  return shift < 0
    ? `Ferdig ${formatDuration(-shift)} tidligere`
    : `Blir ${formatDuration(shift)} lenger`;
}
