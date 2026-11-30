import { describe, expect, it } from 'vitest';
import type { Assessment, Listing, PortfolioEntry } from '@shared/types';
import { buildSchoolYear, buildSeedExams } from '@/data/seed/school';
import { formatDateRange, formatDayMonth } from './format';
import {
  assessmentTodos,
  currentHoliday,
  latestEntry,
  latestGraded,
  latestResults,
  nextHoliday,
  savedListingRows,
  upcomingExams,
  upcomingPlanItems,
} from './widgets';

const now = new Date(2026, 10, 27, 9, 0); // Friday

const assessment = (id: string, date: string, patch: Partial<Assessment> = {}): Assessment => ({
  id,
  subjectId: 'subj-norsk',
  title: id,
  kind: 'prove',
  date,
  time: '10:00',
  ...patch,
});

const listing = (id: string, deadline: string): Listing =>
  ({ id, company: id.toUpperCase(), trade: 'Industrimekaniker', deadline, logo: { initials: 'X', color: 1 } }) as Listing;

describe('assessment widgets', () => {
  const list = [
    assessment('later', '2026-12-10'),
    assessment('soon', '2026-11-30'),
    assessment('late-hand-in', '2026-11-20', { kind: 'innlevering' }),
    assessment('handed-in', '2026-12-01', { kind: 'innlevering', submitted: true }),
    assessment('graded-old', '2026-10-01', { result: { grade: 4, feedback: '', assessedAt: '2026-10-05' } }),
    assessment('graded-new', '2026-11-10', { result: { grade: 5, feedback: '', assessedAt: '2026-11-15' } }),
    assessment('no-grade', '2026-11-18', { result: { feedback: '', assessedAt: '2026-11-25' } }),
  ];

  it('lists overdue hand-ins first, then what is coming, without handed-in work', () => {
    expect(assessmentTodos(list, now).map((t) => [t.assessment.id, t.overdue])).toEqual([
      ['late-hand-in', true],
      ['soon', false],
      ['later', false],
    ]);
  });

  it('shows the latest results, and the latest one with a grade', () => {
    expect(latestResults(list, now).map((a) => a.id)).toEqual(['no-grade', 'graded-new', 'graded-old']);
    expect(latestGraded(list, now)?.id).toBe('graded-new');
  });
});

describe('saved listings widget', () => {
  it('keeps saved listings with a deadline ahead, soonest first, applied ones last', () => {
    const listings = [
      listing('a', '2026-12-20'),
      listing('b', '2026-12-01'),
      listing('c', '2026-11-20'), // passed
      listing('d', '2026-11-28'), // applied
      listing('e', '2026-11-29'), // not saved
    ];
    const rows = savedListingRows(
      listings,
      ['a', 'b', 'c', 'd'],
      [{ id: 'x', listingId: 'd', entryIds: [], text: '', submittedAt: '2026-11-01T00:00:00Z' }],
      now,
    );
    expect(rows.map((r) => [r.listing.id, r.daysLeft, r.applied])).toEqual([
      ['b', 4, false],
      ['a', 23, false],
      ['d', 1, true],
    ]);
  });
});

describe('portfolio widget', () => {
  it('picks the newest work', () => {
    const entry = (id: string, date: string, createdAt: string) =>
      ({ id, title: id, note: '', date, tags: [], createdAt }) as PortfolioEntry;
    expect(
      latestEntry([entry('a', '2026-11-01', '2026-11-01T10:00:00Z'), entry('b', '2026-11-20', '2026-11-02T10:00:00Z')])?.id,
    ).toBe('b');
    expect(latestEntry([])).toBeUndefined();
  });
});

describe('year plan and exams', () => {
  const year = buildSchoolYear(now);

  it('finds the next break, or the one going on', () => {
    expect(nextHoliday(year, now)?.title).toBe('Juleferie');
    expect(currentHoliday(year, now)).toBeUndefined();
    const inChristmas = new Date(2026, 11, 28);
    expect(currentHoliday(year, inChristmas)?.title).toBe('Juleferie');
    expect(nextHoliday(year, inChristmas)?.title).toBe('Vinterferie');
  });

  it('lists what is not over yet, starting with what is ongoing', () => {
    const items = upcomingPlanItems(year, new Date(2026, 11, 28));
    expect(items[0]?.id).toBe('christmas');
    expect(items.every((item) => item.end >= '2026-12-28')).toBe(true);
  });

  it('lists exams from today', () => {
    const exams = upcomingExams(buildSeedExams(now), now);
    expect(exams[0]?.id).toBe('exam-heldag-matematikk');
    expect(upcomingExams(buildSeedExams(now), new Date(2027, 6, 1))).toEqual([]);
  });

  it('formats short dates and ranges', () => {
    expect(formatDayMonth('2027-05-20')).toBe('20. mai');
    expect(formatDateRange('2026-12-21', '2027-01-01')).toBe('21. des.–1. jan.');
    expect(formatDateRange('2026-10-19', '2026-10-23')).toBe('19.–23. okt.');
    expect(formatDateRange('2027-05-17', '2027-05-17')).toBe('17. mai');
  });
});
