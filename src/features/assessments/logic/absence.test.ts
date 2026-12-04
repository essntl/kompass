import { describe, expect, it } from 'vitest';
import type { SeedAbsence } from '@/data/seed/school';
import { SEED_SUBJECTS, SUBJECT_IDS } from '@/data/seed/subjects';
import { absenceStatus, buildAbsenceOverview } from './absence';

const now = new Date(2026, 11, 3, 9, 0);

const base: SeedAbsence = {
  from: '2026-08-17',
  days: ['2026-09-17', '2026-10-29'],
  subjects: [
    // 3 of 28 lessons = 10.7 % -> danger (>= 10 %)
    { subjectId: SUBJECT_IDS.naturfag, heldMinutes: 28 * 45, absentMinutes: 3 * 45 },
    // 5 of 56 lessons = 8.9 % -> warning (8–9.9 %)
    { subjectId: SUBJECT_IDS.engelsk, heldMinutes: 56 * 45, absentMinutes: 5 * 45 },
    // 1 of 28 lessons = 3.6 % -> ok (< 8 %)
    { subjectId: SUBJECT_IDS.kroppsoving, heldMinutes: 28 * 45, absentMinutes: 1 * 45 },
  ],
};

describe('absenceStatus', () => {
  it('classifies ok, yellow warning at 8 %, and red danger at 10 %', () => {
    expect(absenceStatus(7.9)).toBe('ok');
    expect(absenceStatus(8.0)).toBe('warning');
    expect(absenceStatus(9.9)).toBe('warning');
    expect(absenceStatus(10.0)).toBe('danger');
    expect(absenceStatus(12.5)).toBe('danger');
  });
});

describe('buildAbsenceOverview', () => {
  it('flags subjects at 10 % as danger and 8 % as warning, sorted highest first', () => {
    const overview = buildAbsenceOverview(base, [], [], SEED_SUBJECTS, [], now);
    expect(overview.dangerCount).toBe(1);
    expect(overview.warningCount).toBe(1);
    expect(overview.subjects.map((s) => [s.subject.id, s.status, s.percent])).toEqual([
      [SUBJECT_IDS.naturfag, 'danger', 10.7],
      [SUBJECT_IDS.engelsk, 'warning', 8.9],
      [SUBJECT_IDS.kroppsoving, 'ok', 3.6],
    ]);
  });

  it('reduces undocumented absence when documentation is added', () => {
    const overview = buildAbsenceOverview(
      base,
      [],
      [],
      SEED_SUBJECTS,
      [
        {
          id: 'doc-1',
          subjectId: SUBJECT_IDS.naturfag,
          kind: 'lege',
          lessons: 1,
          note: 'Legeerklæring',
          createdAt: '2026-12-03T08:00:00Z',
        },
      ],
      now,
    );
    const naturfag = overview.subjects.find((s) => s.subject.id === SUBJECT_IDS.naturfag);
    expect(naturfag).toMatchObject({
      undocumentedLessons: 2,
      documentedLessons: 1,
      percent: 7.1,
      status: 'ok',
    });
    expect(overview.dangerCount).toBe(0);
    expect(overview.documentedLessons).toBe(1);
  });
});
