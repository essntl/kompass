import { describe, expect, it } from 'vitest';
import type { AbsenceRecord, CalendarEvent } from '@shared/types';
import type { SeedAbsence } from '@/data/seed/school';
import { formatPercent, summariseAbsence } from './absence';

const now = new Date(2026, 10, 27, 9, 0);

const base: SeedAbsence = {
  from: '2026-08-17',
  days: ['2026-09-17'],
  subjects: [
    { subjectId: 'subj-naturfag', heldMinutes: 900, absentMinutes: 45 },
    { subjectId: 'subj-norsk', heldMinutes: 900, absentMinutes: 0 },
  ],
};

const lesson = (id: string, date: string, subjectId: string, start = '08:15', end = '09:45'): CalendarEvent => ({
  id,
  kind: 'class',
  title: subjectId,
  start: `${date}T${start}`,
  end: `${date}T${end}`,
  subjectId,
  source: 'seed',
});

const record = (id: string, dates: string[], patch: Partial<AbsenceRecord> = {}): AbsenceRecord => ({
  id,
  dates,
  wholeDay: true,
  classEventIds: [],
  reason: 'sykdom',
  teacherIds: [],
  createdAt: '2026-11-01T07:00:00Z',
  source: 'form',
  ...patch,
});

describe('summariseAbsence', () => {
  it('uses the demo totals when nothing is reported', () => {
    const summary = summariseAbsence(base, [], [], now);
    expect(summary).toMatchObject({ days: 1, lessons: 1, percent: 2.5, reportedCount: 0, nearLimit: null });
    expect(summary.subjects).toEqual([{ subjectId: 'subj-naturfag', percent: 5, lessons: 1 }]);
  });

  it('adds reported absence in the past: whole days and single classes', () => {
    const events = [
      lesson('a', '2026-11-25', 'subj-naturfag'),
      lesson('b', '2026-11-25', 'subj-norsk', '10:00', '11:30'),
      lesson('c', '2026-11-26', 'subj-naturfag'),
    ];
    const summary = summariseAbsence(
      base,
      [record('r1', ['2026-11-25']), record('r2', ['2026-11-26'], { wholeDay: false, classEventIds: ['c'] })],
      events,
      now,
    );
    // Naturfag: 45 + 90 + 90 = 225 of 900 = 25 %; norsk 90 of 900 = 10 %.
    expect(summary.days).toBe(2);
    expect(summary.subjects.map((s) => [s.subjectId, s.percent])).toEqual([
      ['subj-naturfag', 25],
      ['subj-norsk', 10],
    ]);
    expect(summary.nearLimit?.subjectId).toBe('subj-naturfag');
    expect(summary.reportedCount).toBe(2);
  });

  it('lists absence reported for today and later separately, soonest first', () => {
    const later = record('later', ['2026-12-03']);
    const today = record('today', ['2026-11-27']);
    const summary = summariseAbsence(base, [later, today], [], now);
    expect(summary.upcoming.map((r) => r.id)).toEqual(['today', 'later']);
    expect(summary.days).toBe(1);
  });

  it('warns within two points of the limit', () => {
    const near: SeedAbsence = { ...base, subjects: [{ subjectId: 'subj-naturfag', heldMinutes: 1000, absentMinutes: 80 }] };
    expect(summariseAbsence(near, [], [], now).nearLimit?.percent).toBe(8);
    const fine: SeedAbsence = { ...base, subjects: [{ subjectId: 'subj-naturfag', heldMinutes: 1000, absentMinutes: 70 }] };
    expect(summariseAbsence(fine, [], [], now).nearLimit).toBeNull();
  });

  it('formats with a decimal comma', () => {
    expect(formatPercent(4.2)).toMatch(/^4,2\s%$/);
    expect(formatPercent(10)).toMatch(/^10,0\s%$/);
  });
});
