import { describe, expect, it } from 'vitest';
import { addDaysISO, isWeekend } from '@/lib/date';
import {
  ABSENCE_LIMIT_PERCENT,
  ABSENCE_UNIT_MINUTES,
  BREAK_KINDS,
  buildSchoolYear,
  buildSeedAbsence,
  buildSeedExams,
  easterSunday,
  isSchoolDay,
  mondayOfIsoWeek,
  nextSchoolDay,
  schoolYearStartYear,
} from './school';
import { SUBJECT_IDS } from './subjects';

const friday = new Date(2026, 10, 27, 9, 0); // Friday 27 November 2026, week 48

const find = (id: string, now = friday) => buildSchoolYear(now).items.find((item) => item.id === id);

describe('calendar helpers', () => {
  it('computes Easter Sunday', () => {
    expect(easterSunday(2025)).toBe('2025-04-20');
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2028)).toBe('2028-04-16');
  });

  it('finds the Monday of an ISO week', () => {
    expect(mondayOfIsoWeek(2026, 34)).toBe('2026-08-17');
    expect(mondayOfIsoWeek(2027, 1)).toBe('2027-01-04');
    expect(mondayOfIsoWeek(2026, 1)).toBe('2025-12-29');
  });

  it('starts a new school year in July', () => {
    expect(schoolYearStartYear(new Date(2027, 5, 30))).toBe(2026);
    expect(schoolYearStartYear(new Date(2027, 6, 1))).toBe(2027);
  });
});

describe('school year plan', () => {
  it('follows an Oslo-style calendar for the year containing today', () => {
    const year = buildSchoolYear(friday);
    expect(year.label).toBe('2026/27');
    expect(year.start).toBe('2026-08-17');
    expect(year.end).toBe('2027-06-18');
    expect(find('autumn-break')).toMatchObject({ start: '2026-09-28', end: '2026-10-02' });
    expect(find('christmas')).toMatchObject({ start: '2026-12-21', end: '2027-01-01' });
    expect(find('winter-break')).toMatchObject({ start: '2027-02-22', end: '2027-02-26' });
    expect(find('easter')).toMatchObject({ start: '2027-03-22', end: '2027-03-29' });
    expect(find('ascension')?.start).toBe('2027-05-06');
  });

  it('is sorted, inside the year, and every item is well formed', () => {
    for (const now of [friday, new Date(2027, 2, 10), new Date(2027, 7, 20), new Date(2028, 0, 5)]) {
      const year = buildSchoolYear(now);
      const starts = year.items.map((item) => item.start);
      expect(starts).toEqual([...starts].sort());
      for (const item of year.items) {
        expect(item.end >= item.start).toBe(true);
        expect(item.start >= year.start && item.end <= year.end).toBe(true);
        expect(item.title.length).toBeGreaterThan(0);
        expect(isWeekend(item.start)).toBe(false);
      }
      expect(year.items.filter((i) => i.kind === 'holiday').map((i) => i.title)).toEqual([
        'Høstferie',
        'Juleferie',
        'Vinterferie',
        'Påskeferie',
      ]);
      expect(year.items.filter((i) => i.kind === 'yff')).toHaveLength(3);
      expect(year.items.filter((i) => i.kind === 'exam')).toHaveLength(2);
    }
  });

  it('shows next year in the summer', () => {
    expect(buildSchoolYear(new Date(2027, 6, 10)).label).toBe('2027/28');
  });

  it('knows school days', () => {
    const year = buildSchoolYear(friday);
    expect(isSchoolDay('2026-11-27', year)).toBe(true);
    expect(isSchoolDay('2026-11-28', year)).toBe(false); // Saturday
    expect(isSchoolDay('2026-12-23', year)).toBe(false); // Christmas
    expect(isSchoolDay('2026-08-14', year)).toBe(false); // before start
    expect(nextSchoolDay('2026-12-19', year)).toBe('2027-01-04');
    for (const item of year.items.filter((i) => BREAK_KINDS.includes(i.kind))) {
      expect(isSchoolDay(item.start, year)).toBe(false);
    }
  });
});

describe('exams', () => {
  it('are sorted, on school days, with heldagsprøver and possible exams', () => {
    const year = buildSchoolYear(friday);
    const exams = buildSeedExams(friday);
    expect(exams.map((e) => e.date)).toEqual([...exams.map((e) => e.date)].sort());
    for (const exam of exams) {
      expect(isSchoolDay(exam.date, year)).toBe(true);
      expect(Object.values(SUBJECT_IDS)).toContain(exam.subjectId);
      expect(exam.note.length).toBeGreaterThan(0);
    }
    expect(exams.filter((e) => e.kind === 'heldag')).toHaveLength(3);
    expect(exams.some((e) => e.status === 'possible')).toBe(true);
    // The next one is the maths heldagsprøve twelve days from now.
    expect(exams.find((e) => e.date >= '2026-11-27')).toMatchObject({
      id: 'exam-heldag-matematikk',
      date: '2026-12-09',
    });
  });

  it('always has something ahead during the school year', () => {
    const year = buildSchoolYear(friday);
    for (let day = year.start; day < '2027-06-01'; day = addDaysISO(day, 9)) {
      const now = new Date(`${day}T08:00`);
      expect(buildSeedExams(now).some((e) => e.date >= day)).toBe(true);
    }
  });
});

describe('absence demo data', () => {
  it('counts from the first school day, in whole lessons, under the limit overall', () => {
    const absence = buildSeedAbsence(friday);
    expect(absence.from).toBe('2026-08-17');
    expect(absence.subjects.map((s) => s.subjectId).sort()).toEqual(Object.values(SUBJECT_IDS).sort());
    let held = 0;
    let absent = 0;
    for (const subject of absence.subjects) {
      expect(subject.absentMinutes % ABSENCE_UNIT_MINUTES).toBe(0);
      expect(subject.absentMinutes).toBeLessThan(subject.heldMinutes);
      held += subject.heldMinutes;
      absent += subject.absentMinutes;
    }
    expect(held).toBeGreaterThan(0);
    expect((absent / held) * 100).toBeLessThan(ABSENCE_LIMIT_PERCENT);
    expect(absence.days).toHaveLength(2);
    for (const day of absence.days) expect(day < '2026-11-27').toBe(true);
  });

  it('grows with the year and is empty before school starts', () => {
    const early = buildSeedAbsence(new Date(2026, 8, 1));
    const late = buildSeedAbsence(new Date(2027, 4, 1));
    const total = (a: typeof early) => a.subjects.reduce((sum, s) => sum + s.heldMinutes, 0);
    expect(total(late)).toBeGreaterThan(total(early));
    expect(early.days.length).toBeLessThanOrEqual(late.days.length);
    expect(total(buildSeedAbsence(new Date(2026, 7, 10)))).toBe(0);
  });
});
