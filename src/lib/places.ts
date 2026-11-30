import { getISODay, getISOWeek } from 'date-fns';
import type { SavedPlace, WeekParity, Weekday, WeekdayRule } from '@shared/types';
import { toDate, type DateInput } from './date';

/** The parts of the settings state that decide where a day starts and ends. */
export interface PlacesState {
  places: SavedPlace[];
  defaultPlaceId: string | null;
  weekdayRules: WeekdayRule[];
}

/** ISO weekday of a date: 1 = Monday … 7 = Sunday. */
export function isoWeekday(input: DateInput): Weekday {
  return getISODay(toDate(input)) as Weekday;
}

/** Parity of the ISO week number ("partallsuke" / "oddetallsuke"). */
export function weekParity(input: DateInput): 'even' | 'odd' {
  return getISOWeek(toDate(input)) % 2 === 0 ? 'even' : 'odd';
}

/** True when a rule's `weeks` covers the date's ISO week. */
export function matchesParity(weeks: WeekParity, input: DateInput): boolean {
  return weeks === 'all' || weeks === weekParity(input);
}

/**
 * The rule that applies on a date, or null. A rule for a specific week parity wins over an
 * 'all' rule for the same weekday; among equals the first one wins. Rules pointing at a
 * place that no longer exists are ignored.
 */
export function ruleForDate(state: PlacesState, input: DateInput): WeekdayRule | null {
  const weekday = isoWeekday(input);
  const ids = new Set(state.places.map((p) => p.id));
  const matching = state.weekdayRules.filter(
    (r) => r.weekday === weekday && ids.has(r.placeId) && matchesParity(r.weeks, input),
  );
  return matching.find((r) => r.weeks !== 'all') ?? matching[0] ?? null;
}

/** The default place, or the first saved place when the default id is stale. */
export function defaultPlace(state: Pick<PlacesState, 'places' | 'defaultPlaceId'>): SavedPlace | null {
  return state.places.find((p) => p.id === state.defaultPlaceId) ?? state.places[0] ?? null;
}

/**
 * Where the student's day starts and ends on a date: the weekday rule for that weekday and
 * week parity, otherwise the default place. Null only when no places are saved.
 */
export function placeForDate(state: PlacesState, input: DateInput): SavedPlace | null {
  const rule = ruleForDate(state, input);
  if (rule) return state.places.find((p) => p.id === rule.placeId) ?? null;
  return defaultPlace(state);
}
