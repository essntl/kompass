import type { ISOInstant, TripLeg, TripPattern } from '@shared/types';
import { formatDuration, formatTime } from '@/lib/date';
import { modeLabel } from './modes';
import { clockMinute, sortByDeparture } from './tripSelection';
import { transitLegs, tripMinutes } from './format';

/**
 * The next departures of a trip (usually home): rows with departure, arrival, duration,
 * changes and delays, which one to lead with, and a warning when the departure the
 * timetable would have suggested is cancelled or so delayed that a later one is better.
 * Pure functions, no I/O. Times compare on whole clock minutes, as the student reads them.
 */

/** A departure counts as gone one minute after it left (same as the hero's "har gått"). */
const GONE_AFTER_MS = 60_000;
export const DEFAULT_DEPARTURE_LIMIT = 5;

export interface Departure {
  id: string;
  pattern: TripPattern;
  /** Expected (real-time) departure and arrival. */
  start: ISOInstant;
  end: ISOInstant;
  /** Timetabled departure and arrival. */
  aimedStart: ISOInstant;
  aimedEnd: ISOInstant;
  /** Whole clock minutes from departure to arrival. */
  minutes: number;
  /** Changes between rides: rides − 1. Null when the whole trip is on foot. */
  changes: number | null;
  /** Minutes the first ride leaves later than planned (negative = early). */
  delay: number;
  /** Minutes the trip arrives later than planned (negative = early). */
  arrivalDelay: number;
  cancelled: boolean;
  /** The first ride, for "Buss 31" in messages. */
  firstRide: TripLeg | null;
}

/** Number of changes: rides − 1, never below 0. Null for a trip on foot only. */
export function transferCount(pattern: TripPattern): number | null {
  const rides = transitLegs(pattern).length;
  return rides === 0 ? null : rides - 1;
}

/** True when the trip cannot be taken because one of its rides is cancelled. */
export function isCancelled(pattern: TripPattern): boolean {
  return Boolean(pattern.cancelled || pattern.legs.some((leg) => leg.cancelled));
}

function minutesLate(aimed: string | undefined, expected: string | undefined): number {
  if (!aimed || !expected) return 0;
  return clockMinute(expected) - clockMinute(aimed);
}

/** Delay of the first ride's departure (what the student waits for at the stop). */
export function departureDelay(pattern: TripPattern): number {
  const ride = transitLegs(pattern)[0];
  if (ride) return minutesLate(ride.aimedStart, ride.expectedStart);
  return minutesLate(pattern.aimedStartTime, pattern.startTime);
}

/** Delay at the end of the trip: the last ride's arrival. */
export function arrivalDelay(pattern: TripPattern): number {
  const rides = transitLegs(pattern);
  const last = rides[rides.length - 1];
  if (last) return minutesLate(last.aimedEnd, last.expectedEnd);
  return minutesLate(pattern.aimedEndTime, pattern.endTime);
}

/**
 * The timetabled start of the trip, derived from the first ride's delay. (Entur's pattern
 * `aimedStartTime` often moves with the real-time walk start, so it can hide the delay.)
 */
function shiftBy(instant: ISOInstant, minutes: number): ISOInstant {
  return minutes === 0 ? instant : new Date(Date.parse(instant) - minutes * 60_000).toISOString();
}

export function toDeparture(pattern: TripPattern): Departure {
  return {
    id: pattern.id,
    pattern,
    start: pattern.startTime,
    end: pattern.endTime,
    aimedStart: shiftBy(pattern.startTime, departureDelay(pattern)),
    aimedEnd: shiftBy(pattern.endTime, arrivalDelay(pattern)),
    minutes: tripMinutes(pattern),
    changes: transferCount(pattern),
    delay: departureDelay(pattern),
    arrivalDelay: arrivalDelay(pattern),
    cancelled: isCancelled(pattern),
    firstRide: transitLegs(pattern)[0] ?? null,
  };
}

/**
 * Minutes a trip must arrive earlier for each extra change before it counts as better. A
 * change costs a walk, a wait and the risk of missing the connection; ten minutes saved is
 * clearly worth one, a couple of minutes is not.
 */
export const MINUTES_PER_EXTRA_CHANGE = 10;

/** True when `other` makes `departure` pointless (see `isSuperseded`). */
function beats(other: Departure, departure: Departure): boolean {
  if (other.id === departure.id || other.cancelled) return false;
  if (clockMinute(other.start) < clockMinute(departure.start)) return false;
  const earlier = clockMinute(departure.end) - clockMinute(other.end);
  if (earlier <= 0) return false;
  const extraChanges = Math.max(0, (other.changes ?? 0) - (departure.changes ?? 0));
  return earlier >= extraChanges * MINUTES_PER_EXTRA_CHANGE;
}

/**
 * True when another departure that can be taken makes this one pointless: it leaves at
 * the same time or later and arrives earlier – with no more changes, or clearly earlier
 * (`MINUTES_PER_EXTRA_CHANGE` per extra change). A delayed bus is often beaten like this
 * by the next one, and a slow direct line by a bus and metro that are home much sooner.
 */
export function isSuperseded(departure: Departure, others: Departure[]): boolean {
  return others.some((other) => beats(other, departure));
}

/** The departure as the timetable has it, before real-time delays. */
function onTimetable(departure: Departure): Departure {
  return { ...departure, start: departure.aimedStart, end: departure.aimedEnd };
}

export type LeadNotice =
  /** The departure the timetable suggests is cancelled. */
  | { kind: 'cancelled'; skipped: Departure; lead: Departure | null }
  /** It is so delayed that a later departure arrives earlier. */
  | { kind: 'delayed'; skipped: Departure; lead: Departure | null };

export interface DepartureBoard {
  /** The departures to show, in departure order. Cancelled ones stay, marked. */
  departures: Departure[];
  /** The one to take. Null when nothing usable is left. */
  lead: Departure | null;
  notice: LeadNotice | null;
}

export interface BoardOptions {
  /** Leave at (default) or arrive by `time`. */
  mode?: 'depart' | 'arrive';
  /** depart: the earliest departure. arrive: the latest arrival. */
  time?: Date | ISOInstant | null;
  /** Departures that left more than a minute before this are dropped. */
  now?: Date | null;
  /** How many departures that can be taken to show (cancelled ones come on top). */
  limit?: number;
}

const byAimedStart = (a: Departure, b: Departure) =>
  Date.parse(a.aimedStart) - Date.parse(b.aimedStart) || Date.parse(a.start) - Date.parse(b.start);

/** Keeps `limit` departures that can be taken, plus the cancelled ones between them. */
function takeUsable(list: Departure[], limit: number, fromEnd: boolean): Departure[] {
  const ordered = fromEnd ? [...list].reverse() : list;
  const kept: Departure[] = [];
  let usable = 0;
  for (const departure of ordered) {
    if (!departure.cancelled) {
      if (usable >= limit) break;
      usable += 1;
    }
    kept.push(departure);
  }
  // Cancelled departures after the last kept usable one say nothing useful.
  while (kept.length > 0 && kept[kept.length - 1]!.cancelled && usable >= limit) kept.pop();
  return fromEnd ? kept.reverse() : kept;
}

/**
 * Builds the departure list.
 *
 * - depart: departures at or after `time` (and not gone at `now`), in departure order. The
 *   lead is the first one that can be taken and is not superseded by a later one.
 * - arrive: departures that arrive by `time`; the lead is the one that leaves latest.
 *
 * `notice` is set when the departure the timetable would suggest (by aimed times) is
 * cancelled, or delayed so that it is no longer the one to take; the lead then moves on.
 */
export function buildDepartureBoard(patterns: TripPattern[], options: BoardOptions = {}): DepartureBoard {
  const { mode = 'depart', time = null, now = null, limit = DEFAULT_DEPARTURE_LIMIT } = options;
  const nowMs = now ? now.getTime() : null;
  let all = sortByDeparture(patterns).map(toDeparture);
  if (nowMs !== null) all = all.filter((d) => Date.parse(d.start) >= nowMs - GONE_AFTER_MS);

  if (mode === 'arrive' && time) {
    const by = clockMinute(time);
    const arriving = all.filter((d) => clockMinute(d.end) <= by);
    const usable = arriving.filter((d) => !d.cancelled);
    const lead = [...usable].reverse().find((d) => !isSuperseded(d, usable)) ?? null;
    // What the timetable promised: the latest departure that was due to arrive in time.
    const scheduled = all.filter((d) => clockMinute(d.aimedEnd) <= by).sort(byAimedStart).at(-1) ?? null;
    let notice: LeadNotice | null = null;
    if (scheduled && scheduled.id !== lead?.id) {
      if (scheduled.cancelled) notice = { kind: 'cancelled', skipped: scheduled, lead };
      else if (clockMinute(scheduled.end) > by) notice = { kind: 'delayed', skipped: scheduled, lead };
    }
    return { departures: takeUsable(arriving, limit, true), lead, notice };
  }

  const from = time ? clockMinute(time) : Number.NEGATIVE_INFINITY;
  const candidates = all.filter((d) => clockMinute(d.start) >= from || clockMinute(d.aimedStart) >= from);
  const usable = candidates.filter((d) => !d.cancelled);
  const lead = usable.find((d) => !isSuperseded(d, usable)) ?? null;
  const scheduled = [...candidates].sort(byAimedStart)[0] ?? null;
  let notice: LeadNotice | null = null;
  if (scheduled && scheduled.id !== lead?.id && Date.parse(scheduled.aimedStart) <= Date.parse(lead?.start ?? scheduled.aimedStart)) {
    if (scheduled.cancelled) notice = { kind: 'cancelled', skipped: scheduled, lead };
    else if (
      (scheduled.delay > 0 || scheduled.arrivalDelay > 0) &&
      // Beaten even on time (a faster trip with a change): the delay is not why it moved.
      !isSuperseded(onTimetable(scheduled), usable)
    ) {
      notice = { kind: 'delayed', skipped: scheduled, lead };
    }
  }
  return { departures: takeUsable(candidates, limit, false), lead, notice };
}

// ---------------------------------------------------------------- wording

/** "Buss 31", "T-bane 4", "Trikk", or "Avgangen" for a walk. */
export function rideName(departure: Departure): string {
  const ride = departure.firstRide;
  if (!ride) return 'Avgangen';
  const label = modeLabel(ride.mode);
  const name = `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  return ride.line?.publicCode ? `${name} ${ride.line.publicCode}` : name;
}

/** "Direkte", "1 bytte", "2 bytter", "Gå hele veien". */
export function formatChanges(changes: number | null): string {
  if (changes === null) return 'Gå hele veien';
  if (changes === 0) return 'Direkte';
  return changes === 1 ? '1 bytte' : `${changes} bytter`;
}

/** "buss 31 og T-bane 4", or "gå hele veien" – the rides of a departure for running text. */
function ridesText(departure: Departure): string {
  const rides = transitLegs(departure.pattern).map((leg) =>
    leg.line?.publicCode ? `${modeLabel(leg.mode)} ${leg.line.publicCode}` : modeLabel(leg.mode),
  );
  if (rides.length === 0) return 'gå hele veien';
  if (rides.length === 1) return rides[0]!;
  return `${rides.slice(0, -1).join(', ')} og ${rides.at(-1)}`;
}

/**
 * What a screen reader says for one departure row, as one clean sentence:
 * "16:17, buss 25 og T-bane 4, fremme 16:52, 35 min, 1 bytte, forslag".
 */
export function departureLabel(departure: Departure, options: { lead?: boolean } = {}): string {
  if (departure.cancelled) {
    return `Innstilt avgang ${formatTime(departure.aimedStart)}, ${ridesText(departure)}`;
  }
  const parts = [formatTime(departure.start)];
  if (departure.delay > 0) parts.push(`${departure.delay} min forsinket, rutetid ${formatTime(departure.aimedStart)}`);
  else if (departure.delay < 0) parts.push(`${-departure.delay} min tidlig, rutetid ${formatTime(departure.aimedStart)}`);
  parts.push(ridesText(departure), `fremme ${formatTime(departure.end)}`, formatDuration(departure.minutes));
  // A walk has no changes, and "gå hele veien" is already said.
  if (departure.changes !== null) parts.push(formatChanges(departure.changes).toLowerCase());
  if (options.lead) parts.push('forslag');
  return parts.join(', ');
}

/** The warning when the lead moved on, in plain Norwegian. */
export function leadNoticeText(notice: LeadNotice): string {
  const what = `${rideName(notice.skipped)} kl. ${formatTime(notice.skipped.aimedStart)}`;
  const next = notice.lead
    ? `Ta ${formatTime(notice.lead.start)} i stedet, så er du fremme ${formatTime(notice.lead.end)}.`
    : 'Vi fant ingen annen avgang. Prøv et annet tidspunkt.';
  if (notice.kind === 'cancelled') return `${what} er innstilt. ${next}`;
  const late = Math.max(notice.skipped.delay, notice.skipped.arrivalDelay);
  return `${what} er forsinket ${late} min. ${next}`;
}
