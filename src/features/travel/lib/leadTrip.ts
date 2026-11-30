import type { PlannedTrip } from '@shared/types';
import { parseLocal } from '@/lib/date';

/** A departure counts as gone one minute after it left (same as the hero's "har gått"). */
const GONE_AFTER_MS = 60_000;

export interface TripArrangement {
  /** The trip that opens the page as the hero. Null when every trip today has left. */
  lead: PlannedTrip | null;
  /** Trips still ahead after the lead (or every other trip on another day), in time order. */
  rest: PlannedTrip[];
  /** Today's trips that have already left, in time order. Shown as quiet collapsed lines. */
  passed: PlannedTrip[];
}

/**
 * True when the trip is behind the student. A trip with a route is gone once its departure
 * has left; one without a route (nothing found) once the class it was for has started.
 * A trip home without a route is never gone: the "no trip home" warning still matters.
 * A trip home with departures is gone once all of them have left.
 */
export function isTripGone(trip: PlannedTrip, now: Date): boolean {
  if (trip.purpose === 'home') {
    // The trip home is a list of departures: it is gone only when every one of them has
    // left (until the next refresh brings later ones). Without a route it never is.
    if (!trip.pattern) return false;
    return [trip.pattern, ...trip.alternatives].every(
      (pattern) => pattern.cancelled || Date.parse(pattern.startTime) < now.getTime() - GONE_AFTER_MS,
    );
  }
  if (trip.pattern) return Date.parse(trip.pattern.startTime) < now.getTime() - GONE_AFTER_MS;
  return parseLocal(trip.targetTime).getTime() < now.getTime();
}

/**
 * Decides what the travel page leads with. `trips` are the day's trips in time order;
 * `now` is null when the day is not today. Today, the first trip that has not left yet
 * leads and the ones that have left are set aside; on another day the first trip leads.
 */
export function arrangeTrips(trips: PlannedTrip[], now: Date | null): TripArrangement {
  if (!now) return { lead: trips[0] ?? null, rest: trips.slice(1), passed: [] };
  const passed: PlannedTrip[] = [];
  const ahead: PlannedTrip[] = [];
  for (const trip of trips) (isTripGone(trip, now) ? passed : ahead).push(trip);
  return { lead: ahead[0] ?? null, rest: ahead.slice(1), passed };
}
