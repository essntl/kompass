import { describe, expect, it } from 'vitest';
import type { PlannedTrip, TripPurpose } from '@shared/types';
import { SEED_HOME, SEED_SCHOOL } from '@/data/seed/places';
import { arrangeTrips, isTripGone } from './leadTrip';

const at = (h: number, m: number) => new Date(2026, 10, 16, h, m);
const local = (h: number, m: number) =>
  `2026-11-16T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

function trip(purpose: TripPurpose, leaves: Date | null, target: string): PlannedTrip {
  return {
    purpose,
    from: purpose === 'home' ? SEED_SCHOOL : SEED_HOME,
    to: purpose === 'home' ? SEED_HOME : SEED_SCHOOL,
    targetTime: target,
    eventId: `${purpose}-${target}`,
    pattern: leaves
      ? {
          id: `${purpose}@${leaves.toISOString()}`,
          startTime: leaves.toISOString(),
          endTime: new Date(leaves.getTime() + 25 * 60_000).toISOString(),
          duration: 1500,
          walkDistance: 300,
          legs: [],
        }
      : null,
    alternatives: [],
    fit: leaves ? 'in_window' : 'none',
  };
}

const toSchool = trip('to_school', at(7, 41), local(8, 15));
const between = trip('between', at(11, 35), local(12, 15));
const home = trip('home', at(14, 5), local(14, 0));
const day = [toSchool, between, home];

describe('arrangeTrips', () => {
  it('leads with the first trip on another day and sets nothing aside', () => {
    expect(arrangeTrips(day, null)).toEqual({ lead: toSchool, rest: [between, home], passed: [] });
  });

  it('leads with the trip to school before it has left', () => {
    expect(arrangeTrips(day, at(7, 0))).toEqual({ lead: toSchool, rest: [between, home], passed: [] });
  });

  it('keeps the trip to school in front during the minute it leaves', () => {
    expect(arrangeTrips(day, at(7, 42)).lead).toBe(toSchool);
  });

  it('leads with the next trip once the morning trip has left', () => {
    expect(arrangeTrips(day, at(9, 30))).toEqual({ lead: between, rest: [home], passed: [toSchool] });
  });

  it('leads with the trip home when only that is left', () => {
    expect(arrangeTrips(day, at(13, 0))).toEqual({ lead: home, rest: [], passed: [toSchool, between] });
  });

  it('has no lead once every trip has left', () => {
    expect(arrangeTrips(day, at(16, 0))).toEqual({ lead: null, rest: [], passed: day });
  });

  it('handles a day without trips', () => {
    expect(arrangeTrips([], at(9, 0))).toEqual({ lead: null, rest: [], passed: [] });
  });
});

describe('isTripGone', () => {
  it('uses the class start for a trip without a route', () => {
    const noRoute = trip('to_school', null, local(8, 15));
    expect(isTripGone(noRoute, at(8, 0))).toBe(false);
    expect(isTripGone(noRoute, at(8, 30))).toBe(true);
  });

  it('never sets aside a trip home without a route', () => {
    expect(isTripGone(trip('home', null, local(14, 0)), at(18, 0))).toBe(false);
  });
});

describe('isTripGone for the trip home', () => {
  const later = (minutes: number) => ({
    ...home.pattern!,
    id: `later-${minutes}`,
    startTime: new Date(at(14, 5).getTime() + minutes * 60_000).toISOString(),
  });

  it('stays ahead while one of its departures has not left', () => {
    const withMore = { ...home, alternatives: [later(10), later(20)] };
    expect(isTripGone(withMore, at(14, 20))).toBe(false);
    expect(isTripGone(withMore, at(14, 27))).toBe(true);
  });

  it('does not count a cancelled departure as one to take', () => {
    const cancelledLater = { ...home, alternatives: [{ ...later(10), cancelled: true }] };
    expect(isTripGone(cancelledLater, at(14, 10))).toBe(true);
  });
});
