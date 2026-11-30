import { describe, expect, it } from 'vitest';
import type { TripLeg, TripPattern } from '@shared/types';
import { formatTime } from '@/lib/date';
import {
  buildDepartureBoard,
  departureDelay,
  departureLabel,
  formatChanges,
  isCancelled,
  isSuperseded,
  leadNoticeText,
  toDeparture,
  transferCount,
} from './departures';

const MIN = 60_000;
const at = (h: number, m: number) => new Date(2026, 10, 27, h, m);
const iso = (h: number, m: number) => at(h, m).toISOString();

interface RideSpec {
  line: string;
  mode?: TripLeg['mode'];
  /** Timetabled departure and arrival, as [h, m]. */
  aimed: [[number, number], [number, number]];
  delay?: number;
  cancelled?: boolean;
}

function ride({ line, mode = 'bus', aimed, delay = 0, cancelled }: RideSpec): TripLeg {
  const [[h1, m1], [h2, m2]] = aimed;
  return {
    mode,
    fromName: 'A',
    toName: 'B',
    aimedStart: iso(h1, m1),
    expectedStart: new Date(at(h1, m1).getTime() + delay * MIN).toISOString(),
    aimedEnd: iso(h2, m2),
    expectedEnd: new Date(at(h2, m2).getTime() + delay * MIN).toISOString(),
    realtime: true,
    distance: 3000,
    duration: 900,
    line: { publicCode: line },
    situations: [],
    ...(cancelled ? { cancelled: true } : {}),
  };
}

const walk = (): TripLeg => ({
  mode: 'foot',
  fromName: 'A',
  toName: 'B',
  aimedStart: iso(14, 0),
  expectedStart: iso(14, 0),
  aimedEnd: iso(14, 5),
  expectedEnd: iso(14, 5),
  realtime: false,
  distance: 400,
  duration: 300,
  situations: [],
});

function trip(id: string, rides: TripLeg[]): TripPattern {
  const first = rides[0]!;
  const last = rides[rides.length - 1]!;
  return {
    id,
    startTime: first.expectedStart,
    endTime: last.expectedEnd,
    aimedStartTime: first.aimedStart,
    aimedEndTime: last.aimedEnd,
    duration: 0,
    walkDistance: 0,
    legs: rides,
    ...(rides.some((r) => r.cancelled) ? { cancelled: true } : {}),
  };
}

const bus31 = (id: string, h: number, m: number, minutes = 20, extra: Partial<RideSpec> = {}) =>
  trip(id, [ride({ line: '31', aimed: [[h, m], [h, m + minutes]], ...extra })]);

describe('departure facts', () => {
  it('counts changes as rides minus one, and walking-only trips as no rides', () => {
    expect(transferCount(bus31('a', 14, 0))).toBe(0);
    const twoRides = trip('b', [
      ride({ line: '31', aimed: [[14, 0], [14, 10]] }),
      ride({ line: '4', mode: 'metro', aimed: [[14, 15], [14, 25]] }),
    ]);
    expect(transferCount(twoRides)).toBe(1);
    expect(transferCount({ ...twoRides, legs: [walk(), ...twoRides.legs, walk()] })).toBe(1);
    expect(transferCount({ ...twoRides, legs: [walk()] })).toBeNull();
    expect(formatChanges(0)).toBe('Direkte');
    expect(formatChanges(1)).toBe('1 bytte');
    expect(formatChanges(2)).toBe('2 bytter');
    expect(formatChanges(null)).toBe('Gå hele veien');
  });

  it('measures the delay of the first ride, not the walk before it', () => {
    const delayed = bus31('a', 14, 10, 20, { delay: 4 });
    expect(departureDelay({ ...delayed, legs: [walk(), ...delayed.legs] })).toBe(4);
    expect(toDeparture(delayed)).toMatchObject({ delay: 4, arrivalDelay: 4, minutes: 20, changes: 0 });
  });

  it('reads a departure row as one clean sentence', () => {
    const t = (h: number, m: number) => formatTime(iso(h, m));
    const twoRides = toDeparture(
      trip('b', [
        ride({ line: '31', aimed: [[14, 0], [14, 10]] }),
        ride({ line: '4', mode: 'metro', aimed: [[14, 15], [14, 25]] }),
      ]),
    );
    expect(departureLabel(twoRides, { lead: true })).toBe(
      `${t(14, 0)}, buss 31 og T-bane 4, fremme ${t(14, 25)}, 25 min, 1 bytte, forslag`,
    );
    expect(departureLabel(toDeparture(bus31('d', 14, 10, 20, { delay: 4 })))).toBe(
      `${t(14, 14)}, 4 min forsinket, rutetid ${t(14, 10)}, buss 31, fremme ${t(14, 34)}, 20 min, direkte`,
    );
    expect(departureLabel(toDeparture(bus31('c', 14, 10, 20, { cancelled: true })))).toBe(
      `Innstilt avgang ${t(14, 10)}, buss 31`,
    );
    expect(departureLabel(twoRides)).not.toMatch(/[·→]|, ,/);
  });

  it('treats a trip with one cancelled ride as cancelled', () => {
    expect(isCancelled(bus31('a', 14, 0))).toBe(false);
    expect(isCancelled(bus31('a', 14, 0, 20, { cancelled: true }))).toBe(true);
  });

  it('calls a departure superseded when a later one arrives earlier with no more changes', () => {
    const slow = toDeparture(bus31('slow', 14, 0, 40));
    const fast = toDeparture(bus31('fast', 14, 5, 20));
    expect(isSuperseded(slow, [slow, fast])).toBe(true);
    expect(isSuperseded(fast, [slow, fast])).toBe(false);
    // A change for 5 minutes saved is not better.
    const littleFasterWithChange = toDeparture(
      trip('change', [ride({ line: '31', aimed: [[14, 5], [14, 10]] }), ride({ line: '4', aimed: [[14, 12], [14, 35]] })]),
    );
    expect(isSuperseded(slow, [slow, littleFasterWithChange])).toBe(false);
  });

  it('lets a trip with more changes win only when it arrives clearly earlier', () => {
    const direct = toDeparture(trip('direct', [ride({ line: '4', mode: 'metro', aimed: [[16, 10], [17, 7]] })]));
    const withChange = (arrive: [number, number]) =>
      toDeparture(
        trip(`change-${arrive.join(':')}`, [
          ride({ line: '25', aimed: [[16, 17], [16, 30]] }),
          ride({ line: '4', mode: 'metro', aimed: [[16, 34], arrive] }),
        ]),
      );
    // 15 min earlier for one change: worth it.
    expect(isSuperseded(direct, [direct, withChange([16, 52])])).toBe(true);
    // Exactly 10 min earlier: still worth it.
    expect(isSuperseded(direct, [direct, withChange([16, 57])])).toBe(true);
    // 9 min earlier: not worth a change.
    expect(isSuperseded(direct, [direct, withChange([16, 58])])).toBe(false);
    // Two extra changes need 20 min.
    const twoChanges = (arrive: [number, number]) =>
      toDeparture(
        trip(`two-${arrive.join(':')}`, [
          ride({ line: '25', aimed: [[16, 17], [16, 25]] }),
          ride({ line: '31', aimed: [[16, 27], [16, 35]] }),
          ride({ line: '4', mode: 'metro', aimed: [[16, 38], arrive] }),
        ]),
      );
    expect(isSuperseded(direct, [direct, twoChanges([16, 50])])).toBe(false);
    expect(isSuperseded(direct, [direct, twoChanges([16, 47])])).toBe(true);
  });
});

describe('buildDepartureBoard', () => {
  const patterns = [
    bus31('p1', 14, 32),
    bus31('p2', 14, 42),
    bus31('p3', 14, 52),
    bus31('p4', 15, 2),
    bus31('p5', 15, 12),
    bus31('p6', 15, 22),
  ];

  it('lists the next departures from a time, in order, and leads with the first', () => {
    const board = buildDepartureBoard(patterns, { time: at(14, 30) });
    expect(board.departures.map((d) => d.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(board.lead?.id).toBe('p1');
    expect(board.notice).toBeNull();
  });

  it('drops departures that have already left', () => {
    const board = buildDepartureBoard(patterns, { now: at(14, 45), limit: 3 });
    expect(board.departures.map((d) => d.id)).toEqual(['p3', 'p4', 'p5']);
  });

  it('keeps a departure during the minute it leaves', () => {
    expect(buildDepartureBoard(patterns, { now: new Date(at(14, 32).getTime() + 30_000) }).lead?.id).toBe('p1');
  });

  it('moves the lead on and warns when the first departure is cancelled', () => {
    const withCancelled = [bus31('p1', 14, 32, 20, { cancelled: true }), ...patterns.slice(1)];
    const board = buildDepartureBoard(withCancelled, { time: at(14, 30), limit: 3 });
    expect(board.lead?.id).toBe('p2');
    expect(board.notice).toMatchObject({ kind: 'cancelled', skipped: { id: 'p1' }, lead: { id: 'p2' } });
    // The cancelled one stays in the list, marked, and does not count towards the limit.
    expect(board.departures.map((d) => [d.id, d.cancelled])).toEqual([
      ['p1', true],
      ['p2', false],
      ['p3', false],
      ['p4', false],
    ]);
    expect(leadNoticeText(board.notice!)).toBe(
      `Buss 31 kl. ${formatTime(iso(14, 32))} er innstilt. Ta ${formatTime(iso(14, 42))} i stedet, så er du fremme ${formatTime(iso(15, 2))}.`,
    );
  });

  it('moves the lead on when a delay makes a later departure arrive first', () => {
    // 14:32 is 13 minutes late (14:45 → 15:05); 14:42 arrives 15:02.
    const delayed = [bus31('p1', 14, 32, 20, { delay: 13 }), ...patterns.slice(1)];
    const board = buildDepartureBoard(delayed, { time: at(14, 30) });
    expect(board.lead?.id).toBe('p2');
    expect(board.notice).toMatchObject({ kind: 'delayed', skipped: { id: 'p1', delay: 13 } });
    expect(leadNoticeText(board.notice!)).toMatch(/^Buss 31 kl\. \d\d:\d\d er forsinket 13 min\. Ta /);
  });

  it('keeps a slightly delayed departure as the lead when it is still the best', () => {
    const delayed = [bus31('p1', 14, 32, 20, { delay: 3 }), ...patterns.slice(1)];
    const board = buildDepartureBoard(delayed, { time: at(14, 30) });
    expect(board.lead?.id).toBe('p1');
    expect(board.lead?.delay).toBe(3);
    expect(board.notice).toBeNull();
  });

  it('says so when every departure is cancelled', () => {
    const board = buildDepartureBoard([bus31('p1', 14, 32, 20, { cancelled: true })], { time: at(14, 30) });
    expect(board.lead).toBeNull();
    expect(board.notice?.kind).toBe('cancelled');
    expect(leadNoticeText(board.notice!)).toMatch(/Vi fant ingen annen avgang/);
  });

  it('arrive-by: keeps trips that arrive in time and leads with the one that leaves latest', () => {
    const board = buildDepartureBoard(patterns, { mode: 'arrive', time: at(15, 25), limit: 3 });
    // p4 arrives 15:22; p5 (15:32) and p6 are too late.
    expect(board.departures.map((d) => d.id)).toEqual(['p2', 'p3', 'p4']);
    expect(board.lead?.id).toBe('p4');
    expect(board.notice).toBeNull();
  });

  it('arrive-by: warns when the planned trip is now too late because of a delay', () => {
    const delayed = [...patterns.slice(0, 3), bus31('p4', 15, 2, 20, { delay: 6 })];
    const board = buildDepartureBoard(delayed, { mode: 'arrive', time: at(15, 25) });
    expect(board.lead?.id).toBe('p3');
    expect(board.notice).toMatchObject({ kind: 'delayed', skipped: { id: 'p4' } });
  });

  it('leads with a later trip with a change when it is home much sooner, without a warning', () => {
    // QA case: 16:10 T-bane 4 → 17:07 direct vs 16:17 bus + T-bane → 16:52.
    const slowDirect = trip('direct', [ride({ line: '4', mode: 'metro', aimed: [[16, 10], [17, 7]] })]);
    const fastChange = trip('change', [
      ride({ line: '25', aimed: [[16, 17], [16, 30]] }),
      ride({ line: '4', mode: 'metro', aimed: [[16, 34], [16, 52]] }),
    ]);
    const board = buildDepartureBoard([slowDirect, fastChange], { time: at(16, 10) });
    expect(board.departures.map((d) => d.id)).toEqual(['direct', 'change']);
    expect(board.lead?.id).toBe('change');
    expect(board.notice).toBeNull();
  });

  it('keeps a direct trip as the lead when the one with a change saves only a few minutes', () => {
    const direct = trip('direct', [ride({ line: '4', mode: 'metro', aimed: [[16, 10], [16, 40]] })]);
    const change = trip('change', [
      ride({ line: '25', aimed: [[16, 12], [16, 20]] }),
      ride({ line: '4', mode: 'metro', aimed: [[16, 24], [16, 35]] }),
    ]);
    expect(buildDepartureBoard([direct, change], { time: at(16, 10) }).lead?.id).toBe('direct');
  });

  it('still warns about a delay when the delay is why the lead moved on', () => {
    // On time 16:10 → 16:40 would lead; 15 min late it arrives 16:55, after 16:20 → 16:44.
    const late = trip('late', [ride({ line: '4', mode: 'metro', aimed: [[16, 10], [16, 40]], delay: 15 })]);
    const next = trip('next', [ride({ line: '4', mode: 'metro', aimed: [[16, 20], [16, 44]] })]);
    const board = buildDepartureBoard([late, next], { time: at(16, 10) });
    expect(board.lead?.id).toBe('next');
    expect(board.notice).toMatchObject({ kind: 'delayed', skipped: { id: 'late' } });
  });

  it('handles no trips', () => {
    expect(buildDepartureBoard([], { time: at(14, 0) })).toEqual({ departures: [], lead: null, notice: null });
  });
});
