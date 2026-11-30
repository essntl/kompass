import { describe, expect, it } from 'vitest';
import type { SavedPlace, WeekdayRule } from '@shared/types';
import { SEED_HOME, SEED_JOB, SEED_PAPPA } from '@/data/seed/places';
import type { PlacesState } from '@/lib/places';
import {
  describeRule,
  describeRuleLong,
  destinationLabel,
  destinationPatch,
  resolveDestination,
  startPlace,
} from './destination';

const home: SavedPlace = { id: 'place-home', name: 'Hjemme', icon: 'home', place: SEED_HOME };
const pappa: SavedPlace = { id: 'place-pappa', name: 'Pappa', icon: 'family', place: SEED_PAPPA };
const job: SavedPlace = { id: 'place-jobb', name: 'Jobb', icon: 'work', place: SEED_JOB };
const fridaysOdd: WeekdayRule = { weekday: 5, placeId: 'place-pappa', weeks: 'odd' };
const state: PlacesState = { places: [home, pappa, job], defaultPlaceId: 'place-home', weekdayRules: [fridaysOdd] };

// 2026-11-27 is a Friday in ISO week 48 (even), 2026-11-20 a Friday in week 47 (odd).
const EVEN_FRIDAY = '2026-11-27';
const ODD_FRIDAY = '2026-11-20';
const MONDAY = '2026-11-23';

describe('resolveDestination', () => {
  it('uses the default place when no rule applies', () => {
    expect(resolveDestination(state, MONDAY)).toMatchObject({ place: home, source: 'default', rule: null });
    expect(resolveDestination(state, EVEN_FRIDAY)).toMatchObject({ place: home, source: 'default' });
  });

  it('uses the weekday rule for that weekday and week parity', () => {
    const resolved = resolveDestination(state, ODD_FRIDAY);
    expect(resolved).toMatchObject({ place: pappa, source: 'rule', rule: fridaysOdd });
    expect(destinationLabel(resolved)).toBe('Pappa – annenhver fredag');
  });

  it('lets a one-day choice win over the rule and remembers what was planned', () => {
    const resolved = resolveDestination(state, ODD_FRIDAY, { placeId: 'place-jobb' });
    expect(resolved).toMatchObject({ place: job, source: 'override', rule: fridaysOdd, planned: pappa });
    expect(destinationLabel(resolved)).toBe('Jobb');
  });

  it('ignores a one-day choice for a place that was removed', () => {
    expect(resolveDestination(state, MONDAY, { placeId: 'gone' })).toMatchObject({ place: home, source: 'default' });
  });

  it('has no place when none are saved', () => {
    const empty: PlacesState = { places: [], defaultPlaceId: null, weekdayRules: [] };
    expect(resolveDestination(empty, MONDAY)).toMatchObject({ place: null, source: 'default' });
    expect(startPlace(empty, MONDAY)).toBeNull();
  });

  it('starts the day where the rule says, not where a one-day choice goes', () => {
    expect(startPlace(state, ODD_FRIDAY)).toBe(pappa);
    expect(startPlace(state, MONDAY)).toBe(home);
  });
});

describe('destinationPatch', () => {
  it('stores a one-day choice', () => {
    expect(destinationPatch(state, MONDAY, 'place-pappa')).toEqual({ placeId: 'place-pappa' });
  });

  it('clears it when the choice is where the day goes anyway', () => {
    expect(destinationPatch(state, MONDAY, 'place-home')).toEqual({ placeId: undefined });
    expect(destinationPatch(state, ODD_FRIDAY, 'place-pappa')).toEqual({ placeId: undefined });
    expect(destinationPatch(state, ODD_FRIDAY, 'place-home')).toEqual({ placeId: 'place-home' });
  });
});

describe('rule wording', () => {
  it('describes rules', () => {
    expect(describeRule({ weekday: 1, placeId: 'x', weeks: 'all' })).toBe('hver mandag');
    expect(describeRule(fridaysOdd)).toBe('annenhver fredag');
    expect(describeRuleLong(fridaysOdd)).toBe('Fredager, oddetallsuker');
    expect(describeRuleLong({ weekday: 3, placeId: 'x', weeks: 'even' })).toBe('Onsdager, partallsuker');
    expect(describeRuleLong({ weekday: 3, placeId: 'x', weeks: 'all' })).toBe('Onsdager, alle uker');
  });
});
