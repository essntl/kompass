import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '@shared/types';
import { defaultPlace, isoWeekday, placeForDate, ruleForDate, weekParity, type PlacesState } from './places';

const place = (id: string, name: string): SavedPlace => ({
  id,
  name,
  icon: 'pin',
  place: { label: `${name}gata 1, Oslo`, lat: 59.9, lon: 10.7 },
});

const HOME = place('home', 'Hjemme');
const DAD = place('dad', 'Pappa');
const DORM = place('dorm', 'Hybel');

const state = (patch: Partial<PlacesState> = {}): PlacesState => ({
  places: [HOME, DAD, DORM],
  defaultPlaceId: 'home',
  weekdayRules: [],
  ...patch,
});

describe('week helpers', () => {
  it('gives the ISO weekday, Monday = 1, Sunday = 7', () => {
    expect(isoWeekday('2026-11-23')).toBe(1);
    expect(isoWeekday('2026-11-27')).toBe(5);
    expect(isoWeekday('2026-11-29')).toBe(7);
    expect(isoWeekday('2026-11-29T23:30')).toBe(7);
  });

  it('uses the ISO week number for parity', () => {
    expect(weekParity('2026-11-27')).toBe('even'); // week 48
    expect(weekParity('2026-11-20')).toBe('odd'); // week 47
    // Sunday belongs to the week that started on Monday.
    expect(weekParity('2026-11-29')).toBe('even');
    expect(weekParity('2026-11-30')).toBe('odd'); // week 49
  });

  it('handles the year boundary: week 53 of 2026 is followed by week 1 of 2027', () => {
    expect(weekParity('2026-12-31')).toBe('odd'); // week 53
    expect(weekParity('2027-01-01')).toBe('odd'); // still week 53
    expect(weekParity('2027-01-04')).toBe('odd'); // week 1
    expect(weekParity('2027-01-11')).toBe('even'); // week 2
  });
});

describe('placeForDate', () => {
  it('falls back to the default place without rules', () => {
    expect(placeForDate(state(), '2026-11-27')).toBe(HOME);
  });

  it('uses the first place when the default id is stale, null without places', () => {
    expect(placeForDate(state({ defaultPlaceId: 'gone' }), '2026-11-27')).toBe(HOME);
    expect(defaultPlace({ places: [], defaultPlaceId: null })).toBeNull();
    expect(placeForDate(state({ places: [], defaultPlaceId: null }), '2026-11-27')).toBeNull();
  });

  it('applies a rule for the weekday in every week', () => {
    const s = state({ weekdayRules: [{ weekday: 3, placeId: 'dorm', weeks: 'all' }] });
    expect(placeForDate(s, '2026-11-25')).toBe(DORM); // Wednesday
    expect(placeForDate(s, '2026-12-02')).toBe(DORM); // next Wednesday
    expect(placeForDate(s, '2026-11-26')).toBe(HOME); // Thursday
  });

  it('applies parity rules only in matching weeks', () => {
    const s = state({ weekdayRules: [{ weekday: 5, placeId: 'dad', weeks: 'odd' }] });
    expect(placeForDate(s, '2026-11-20')).toBe(DAD); // week 47
    expect(placeForDate(s, '2026-11-27')).toBe(HOME); // week 48
    expect(placeForDate(s, '2026-12-04')).toBe(DAD); // week 49
  });

  it('prefers a parity rule over an all-weeks rule for the same weekday', () => {
    const s = state({
      weekdayRules: [
        { weekday: 5, placeId: 'dorm', weeks: 'all' },
        { weekday: 5, placeId: 'dad', weeks: 'even' },
      ],
    });
    expect(placeForDate(s, '2026-11-27')).toBe(DAD); // even
    expect(placeForDate(s, '2026-11-20')).toBe(DORM); // odd
  });

  it('ignores rules for places that no longer exist', () => {
    const s = state({ weekdayRules: [{ weekday: 5, placeId: 'gone', weeks: 'all' }] });
    expect(ruleForDate(s, '2026-11-27')).toBeNull();
    expect(placeForDate(s, '2026-11-27')).toBe(HOME);
  });

  it('accepts Date objects and local date-times', () => {
    const s = state({ weekdayRules: [{ weekday: 5, placeId: 'dad', weeks: 'all' }] });
    expect(placeForDate(s, new Date(2026, 10, 27, 7, 30))).toBe(DAD);
    expect(placeForDate(s, '2026-11-27T08:15')).toBe(DAD);
  });
});
