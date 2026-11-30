import { describe, expect, it } from 'vitest';
import {
  clockToMinutes,
  describeLeaveShift,
  effectiveLeaveAt,
  isClock,
  leaveShift,
  leaveTimePatch,
  minutesToClock,
  shiftClock,
  shiftedLeaveTime,
  suggestArriveBy,
} from './leaveTime';

describe('suggestArriveBy', () => {
  it('adds the usual trip to the leave time and rounds up to five minutes', () => {
    // QA case: classes end 14:25; "Fremme kl." used to start at 14:25 itself.
    expect(suggestArriveBy('14:25', 25)).toBe('14:50');
    expect(suggestArriveBy('14:25', 27)).toBe('14:55');
    expect(suggestArriveBy('16:10', 57)).toBe('17:10');
  });

  it('assumes 45 minutes without a trip, and stays inside the day', () => {
    expect(suggestArriveBy('14:25', null)).toBe('15:10');
    expect(suggestArriveBy('14:25')).toBe('15:10');
    expect(suggestArriveBy('14:25', 0)).toBe('15:10');
    expect(suggestArriveBy('23:40', 45)).toBe('23:59');
  });
});

const DAY = '2026-11-27';
const LAST_END = `${DAY}T14:25`;
const FIRST_START = `${DAY}T08:15`;

describe('clock arithmetic', () => {
  it('reads and writes HH:mm', () => {
    expect(isClock('14:25')).toBe(true);
    expect(isClock('24:00')).toBe(false);
    expect(isClock('9:00')).toBe(false);
    expect(isClock(undefined)).toBe(false);
    expect(clockToMinutes('14:25')).toBe(865);
    expect(minutesToClock(865)).toBe('14:25');
  });

  it('shifts within the day and stops at its edges', () => {
    expect(shiftClock('14:25', 30)).toBe('14:55');
    expect(shiftClock('14:25', -60)).toBe('13:25');
    expect(shiftClock('23:40', 60)).toBe('23:59');
    expect(shiftClock('00:20', -30)).toBe('00:00');
  });
});

describe('leave time override', () => {
  it('applies the quick choices to the end of the last class', () => {
    expect(shiftedLeaveTime(LAST_END, -30, FIRST_START)).toBe('13:55');
    expect(shiftedLeaveTime(LAST_END, -60, FIRST_START)).toBe('13:25');
    expect(shiftedLeaveTime(LAST_END, 30, FIRST_START)).toBe('14:55');
    expect(shiftedLeaveTime(LAST_END, 60, FIRST_START)).toBe('15:25');
  });

  it('never moves the leave time before the first class starts', () => {
    expect(shiftedLeaveTime(`${DAY}T09:00`, -60, FIRST_START)).toBe('08:15');
  });

  it('stores a new time, and clears the override for the normal end', () => {
    expect(leaveTimePatch(LAST_END, '13:55')).toEqual({ leaveSchoolAt: '13:55' });
    expect(leaveTimePatch(LAST_END, '14:25')).toEqual({ leaveSchoolAt: undefined });
    expect(leaveTimePatch(LAST_END, null)).toEqual({ leaveSchoolAt: undefined });
    expect(leaveTimePatch(LAST_END, 'nonsense')).toEqual({ leaveSchoolAt: undefined });
  });

  it('works out when the student leaves', () => {
    expect(effectiveLeaveAt(DAY, LAST_END)).toBe(LAST_END);
    expect(effectiveLeaveAt(DAY, LAST_END, { leaveSchoolAt: '15:30' })).toBe(`${DAY}T15:30`);
    expect(effectiveLeaveAt(DAY, LAST_END, { placeId: 'place-pappa' })).toBe(LAST_END);
  });

  it('describes the change in plain words', () => {
    expect(leaveShift(LAST_END, '13:55')).toBe(-30);
    expect(leaveShift(LAST_END)).toBe(0);
    expect(describeLeaveShift(LAST_END, '13:55')).toBe('Ferdig 30 min tidligere');
    expect(describeLeaveShift(LAST_END, '15:25')).toBe('Blir 1 t lenger');
    expect(describeLeaveShift(LAST_END, '16:10')).toBe('Blir 1 t 45 min lenger');
    expect(describeLeaveShift(LAST_END, '14:25')).toBeNull();
    expect(describeLeaveShift(LAST_END)).toBeNull();
  });
});
