import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '@shared/types';
import { defaultTravelDay, oneDayWord, travelDays } from './days';

describe('oneDayWord', () => {
  const friday = new Date(2026, 10, 27, 12, 0);
  it('says today and tomorrow in words', () => {
    expect(oneDayWord('2026-11-27', friday)).toBe('i dag');
    expect(oneDayWord('2026-11-28', friday)).toBe('i morgen');
  });

  it('names any other day by its date, never as a weekday that could read as "every"', () => {
    expect(oneDayWord('2026-12-04', new Date(2026, 10, 30, 9, 0))).toBe('fre. 4. des.');
    expect(oneDayWord('2026-12-04', new Date(2026, 10, 30, 9, 0))).not.toMatch(/^på /);
  });
});

const cls = (id: string, start: string, end: string): CalendarEvent => ({
  id,
  kind: 'class',
  title: id,
  start,
  end,
  source: 'manual',
});

// Friday 27 November 2026 with classes until 14:25, and Monday 30 November.
const events = [cls('fri', '2026-11-27T08:15', '2026-11-27T14:25'), cls('mon', '2026-11-30T08:15', '2026-11-30T14:25')];
const at = (h: number, m: number) => new Date(2026, 10, 27, h, m);

describe('defaultTravelDay', () => {
  const days = travelDays(events, at(7, 0));

  it('opens on today during the school day', () => {
    expect(defaultTravelDay(days, events, at(10, 0))).toBe('2026-11-27');
  });

  it('stays on today for a while after school, for the departures home', () => {
    expect(defaultTravelDay(days, events, at(16, 0))).toBe('2026-11-27');
    expect(defaultTravelDay(days, events, at(17, 30))).toBe('2026-11-30');
  });

  it('follows a later leave time when the student stays longer', () => {
    expect(defaultTravelDay(days, events, at(17, 30), '16:00')).toBe('2026-11-27');
    expect(defaultTravelDay(days, events, at(19, 5), '16:00')).toBe('2026-11-30');
  });
});
