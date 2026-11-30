import type { ISODate, PlaceIcon, SavedPlace, Weekday, WeekdayRule } from '@shared/types';
import { defaultPlace, placeForDate, ruleForDate, type PlacesState } from '@/lib/places';
import type { DayOverride } from '@/stores/travel';

/**
 * Where the trip home goes on a date. Pure functions, no I/O.
 *
 *  1. A one-day choice made on the travel screen (`DayOverride.placeId`),
 *  2. else the weekday rule for that weekday and week parity ("Pappa annenhver fredag"),
 *  3. else the default place.
 *
 * The weekday rule also decides where the day starts (the trip to school), since it says
 * where the student sleeps. The one-day choice only changes the trip home: it is made
 * during the day, after the student has left in the morning.
 */

export type DestinationSource = 'override' | 'rule' | 'default';

export interface ResolvedDestination {
  place: SavedPlace | null;
  source: DestinationSource;
  /** The weekday rule for the date, also when an override is on top of it. */
  rule: WeekdayRule | null;
  /** Where the trip would go without the one-day choice. */
  planned: SavedPlace | null;
}

export function resolveDestination(state: PlacesState, date: ISODate, override?: DayOverride): ResolvedDestination {
  const rule = ruleForDate(state, date);
  const planned = placeForDate(state, date);
  const chosen = override?.placeId ? state.places.find((p) => p.id === override.placeId) : undefined;
  if (chosen) return { place: chosen, source: 'override', rule, planned };
  return { place: planned, source: rule && planned ? 'rule' : 'default', rule, planned };
}

/** Where the day starts (the trip to school): the weekday rule, else the default place. */
export function startPlace(state: PlacesState, date: ISODate): SavedPlace | null {
  return placeForDate(state, date);
}

/**
 * The override patch for picking a place on the travel screen. Picking the place the day
 * would go to anyway removes the override.
 */
export function destinationPatch(state: PlacesState, date: ISODate, placeId: string): Pick<DayOverride, 'placeId'> {
  return { placeId: placeForDate(state, date)?.id === placeId ? undefined : placeId };
}

const WEEKDAYS: Record<Weekday, { one: string; many: string }> = {
  1: { one: 'mandag', many: 'mandager' },
  2: { one: 'tirsdag', many: 'tirsdager' },
  3: { one: 'onsdag', many: 'onsdager' },
  4: { one: 'torsdag', many: 'torsdager' },
  5: { one: 'fredag', many: 'fredager' },
  6: { one: 'lørdag', many: 'lørdager' },
  7: { one: 'søndag', many: 'søndager' },
};

export function weekdayName(weekday: Weekday): string {
  return WEEKDAYS[weekday].one;
}

/** "hver fredag", "annenhver fredag". */
export function describeRule(rule: WeekdayRule): string {
  const day = WEEKDAYS[rule.weekday].one;
  return rule.weeks === 'all' ? `hver ${day}` : `annenhver ${day}`;
}

/** "Fredager, oddetallsuker" – the precise version for the settings list. */
export function describeRuleLong(rule: WeekdayRule): string {
  const days = WEEKDAYS[rule.weekday].many;
  const label = `${days.charAt(0).toUpperCase()}${days.slice(1)}`;
  if (rule.weeks === 'all') return `${label}, alle uker`;
  return `${label}, ${rule.weeks === 'even' ? 'partallsuker' : 'oddetallsuker'}`;
}

/** "Pappa – annenhver fredag" when a rule picked the place; the plain name otherwise. */
export function destinationLabel(resolved: ResolvedDestination): string {
  const name = resolved.place?.name ?? 'Hjem';
  if (resolved.source === 'rule' && resolved.rule) return `${name} – ${describeRule(resolved.rule)}`;
  return name;
}

export const PLACE_ICON_LABELS: Record<PlaceIcon, string> = {
  home: 'Hjem',
  family: 'Familie',
  dorm: 'Hybel',
  work: 'Jobb',
  sport: 'Trening',
  pin: 'Annet',
};

/** The default place, re-exported so travel code has one import for places. */
export { defaultPlace };
