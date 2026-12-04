import type { ISODate } from '@shared/types';
import { addDaysISO, daysUntil, isWeekend, startOfWeekISO, toISODate } from '@/lib/date';
import { SUBJECT_IDS } from './subjects';
import { SEED_PLACEMENT_NAME, SEED_WEEK } from './timetable';

/**
 * Demo school data with no other source in the app: the school year plan (årsplan), the
 * exams and heldagsprøver, and the absence totals behind the "Fravær" widget.
 *
 * Everything is derived from the school year that contains `now` (Oslo-style calendar:
 * start in week 34, autumn break week 40, Christmas, winter break week 8, Easter, exam
 * period in May and June). The dates are therefore stable from day to day, always
 * realistic, and come back unchanged after "Tilbakestill demodata". Nothing is persisted.
 */

// ---------------------------------------------------------------- calendar helpers

/** Monday of ISO week `week` in `year` (4 January is always in week 1). */
export function mondayOfIsoWeek(year: number, week: number): ISODate {
  return addDaysISO(startOfWeekISO(`${year}-01-04`), (week - 1) * 7);
}

/** Easter Sunday (Gregorian, anonymous algorithm). */
export function easterSunday(year: number): ISODate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The calendar year the school year containing `now` starts in (July and later → this year). */
export function schoolYearStartYear(now: Date): number {
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
}

function lastWeekdayOnOrBefore(date: ISODate): ISODate {
  let day = date;
  while (isWeekend(day)) day = addDaysISO(day, -1);
  return day;
}

function firstWeekdayOnOrAfter(date: ISODate): ISODate {
  let day = date;
  while (isWeekend(day)) day = addDaysISO(day, 1);
  return day;
}

// ---------------------------------------------------------------- year plan

export type YearPlanKind = 'start' | 'end' | 'holiday' | 'day-off' | 'yff' | 'exam' | 'term';

export interface YearPlanItem {
  id: string;
  kind: YearPlanKind;
  title: string;
  /** First day (a school day or the first weekday of a break). */
  start: ISODate;
  /** Last day, inclusive. Equal to `start` for single days. */
  end: ISODate;
  note?: string;
}

export interface SchoolYear {
  /** "2026/27" */
  label: string;
  /** First school day. */
  start: ISODate;
  /** Last school day. */
  end: ISODate;
  /** Every item, sorted by start. */
  items: YearPlanItem[];
}

/** Kinds that mean "no ordinary school": breaks and days off. */
export const BREAK_KINDS: readonly YearPlanKind[] = ['holiday', 'day-off'];

const single = (id: string, kind: YearPlanKind, title: string, date: ISODate, note?: string): YearPlanItem => ({
  id,
  kind,
  title,
  start: date,
  end: date,
  ...(note ? { note } : {}),
});

/** The school year (Oslo-style calendar) that contains `now`, or the next one in summer. */
export function buildSchoolYear(now: Date = new Date()): SchoolYear {
  const y = schoolYearStartYear(now);
  const n = y + 1;
  const week = (year: number, w: number, weekday = 0) => addDaysISO(mondayOfIsoWeek(year, w), weekday);
  const easter = easterSunday(n);

  const start = week(y, 34);
  const end = week(n, 24, 4);
  const christmasLastDay = lastWeekdayOnOrBefore(`${y}-12-20`);
  const christmasBack = firstWeekdayOnOrAfter(`${n}-01-03`);

  const items: YearPlanItem[] = [
    single('start', 'start', 'Skolestart', start),
    {
      id: 'yff-autumn',
      kind: 'yff',
      title: 'YFF-uke',
      start: week(y, 43),
      end: week(y, 43, 4),
      note: `Hele uka på utplassering hos ${SEED_PLACEMENT_NAME}.`,
    },
    { id: 'autumn-break', kind: 'holiday', title: 'Høstferie', start: week(y, 40), end: week(y, 40, 4) },
    single('planning-day', 'day-off', 'Planleggingsdag', week(y, 45, 4), 'Elevene har fri.'),
    {
      id: 'christmas',
      kind: 'holiday',
      title: 'Juleferie',
      start: firstWeekdayOnOrAfter(addDaysISO(christmasLastDay, 1)),
      end: lastWeekdayOnOrBefore(addDaysISO(christmasBack, -1)),
    },
    single(
      'half-year',
      'term',
      'Halvårsvurdering',
      week(n, 4, 4),
      'Du får halvårsvurdering i alle fag. Den står ikke på vitnemålet.',
    ),
    {
      id: 'yff-winter',
      kind: 'yff',
      title: 'YFF-uke',
      start: week(n, 6),
      end: week(n, 6, 4),
      note: `Hele uka på utplassering hos ${SEED_PLACEMENT_NAME}.`,
    },
    { id: 'winter-break', kind: 'holiday', title: 'Vinterferie', start: week(n, 8), end: week(n, 8, 4) },
    { id: 'easter', kind: 'holiday', title: 'Påskeferie', start: addDaysISO(easter, -6), end: addDaysISO(easter, 1) },
    {
      id: 'yff-spring',
      kind: 'yff',
      title: 'YFF-uke',
      start: week(n, 17),
      end: week(n, 17, 4),
      note: `Hele uka på utplassering hos ${SEED_PLACEMENT_NAME}.`,
    },
    ...(isWeekend(`${n}-05-01`) ? [] : [single('may-1', 'day-off', 'Fri: 1. mai', `${n}-05-01`)]),
    single('ascension', 'day-off', 'Fri: Kristi himmelfartsdag', addDaysISO(easter, 39)),
    ...(isWeekend(`${n}-05-17`) ? [] : [single('may-17', 'day-off', 'Fri: 17. mai', `${n}-05-17`)]),
    ...(`${n}-05-17` === addDaysISO(easter, 50)
      ? []
      : [single('whit-monday', 'day-off', 'Fri: 2. pinsedag', addDaysISO(easter, 50))]),
    {
      id: 'written-exams',
      kind: 'exam',
      title: 'Skriftlig eksamen',
      start: week(n, 20, 3),
      end: week(n, 22, 4),
      note: 'Hvis du blir trukket ut, får du vite det to skoledager før.',
    },
    {
      id: 'oral-exams',
      kind: 'exam',
      title: 'Muntlig og praktisk eksamen',
      start: week(n, 23),
      end: week(n, 24, 3),
      note: 'Hvis du blir trukket ut, får du vite det to skoledager før.',
    },
    single('end', 'end', 'Siste skoledag', end),
  ];

  items.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  return { label: `${y}/${String(n).slice(2)}`, start, end, items };
}

/** True when `date` is a weekday inside the school year and not in a break or day off. */
export function isSchoolDay(date: ISODate, year: SchoolYear): boolean {
  if (isWeekend(date) || date < year.start || date > year.end) return false;
  return !year.items.some((item) => BREAK_KINDS.includes(item.kind) && item.start <= date && date <= item.end);
}

/** `date` itself when it is a school day, otherwise the next one (at most 30 days on). */
export function nextSchoolDay(date: ISODate, year: SchoolYear): ISODate {
  let day = date;
  for (let i = 0; i < 30 && !isSchoolDay(day, year); i += 1) day = addDaysISO(day, 1);
  return day;
}

// ---------------------------------------------------------------- exams

/** Heldagsprøve = a full-day test set by the school; the others are real exams. */
export type ExamKind = 'heldag' | 'skriftlig' | 'muntlig';

export interface ExamItem {
  id: string;
  kind: ExamKind;
  title: string;
  subjectId: string;
  date: ISODate;
  /** `HH:mm` */
  start?: string;
  end?: string;
  /** `possible`: Vg1 students can be drawn ("trukket ut") for this exam, but most are not. */
  status: 'planned' | 'possible';
  note: string;
}

/** Heldagsprøver through the year and the exams a Vg1 student can be drawn for. */
export function buildSeedExams(now: Date = new Date()): ExamItem[] {
  const year = buildSchoolYear(now);
  const y = schoolYearStartYear(now);
  const n = y + 1;
  const on = (calendarYear: number, w: number, weekday: number) =>
    nextSchoolDay(addDaysISO(mondayOfIsoWeek(calendarYear, w), weekday), year);

  const exams: ExamItem[] = [
    {
      id: 'exam-heldag-matematikk',
      kind: 'heldag',
      title: 'Heldagsprøve i matematikk',
      subjectId: SUBJECT_IDS.matematikk,
      date: on(y, 50, 2),
      start: '08:30',
      end: '13:30',
      status: 'planned',
      note: 'Alle hjelpemidler er lov, unntatt internett og KI. Ta med kalkulator.',
    },
    {
      id: 'exam-heldag-norsk',
      kind: 'heldag',
      title: 'Heldagsprøve i norsk',
      subjectId: SUBJECT_IDS.norsk,
      date: on(n, 4, 1),
      start: '08:30',
      end: '13:30',
      status: 'planned',
      note: 'Du får forberedelsesdelen dagen før. Skriv på skolens PC.',
    },
    {
      id: 'exam-heldag-engelsk',
      kind: 'heldag',
      title: 'Heldagsprøve i engelsk',
      subjectId: SUBJECT_IDS.engelsk,
      date: on(n, 10, 2),
      start: '08:30',
      end: '13:30',
      status: 'planned',
      note: 'Ordbok er lov. Tema: arbeidsliv og yrker.',
    },
    {
      id: 'exam-skriftlig-matematikk',
      kind: 'skriftlig',
      title: 'Skriftlig eksamen i matematikk',
      subjectId: SUBJECT_IDS.matematikk,
      date: on(n, 20, 4),
      start: '09:00',
      end: '14:00',
      status: 'possible',
      note: 'Du kan bli trukket ut. Trekket kommer to skoledager før.',
    },
    {
      id: 'exam-muntlig-naturfag',
      kind: 'muntlig',
      title: 'Muntlig eksamen i naturfag',
      subjectId: SUBJECT_IDS.naturfag,
      date: on(n, 24, 1),
      status: 'possible',
      note: 'Du kan bli trukket ut. Du får tema og forberedelsesdag hvis du blir trukket.',
    },
  ];
  return exams.sort((a, b) => a.date.localeCompare(b.date));
}

// ---------------------------------------------------------------- absence

/** Fraværsgrensen: above 10 % undocumented absence in a subject, the grade can be withheld. */
export const ABSENCE_LIMIT_PERCENT = 10;

/** Lessons are counted in 45-minute units, as in the school's own system. */
export const ABSENCE_UNIT_MINUTES = 45;

/** Demo share of held lessons missed per subject, so the numbers grow with the year. */
const DEMO_ABSENCE_RATE: Record<string, number> = {
  [SUBJECT_IDS.naturfag]: 0.105,
  [SUBJECT_IDS.engelsk]: 0.086,
  [SUBJECT_IDS.kroppsoving]: 0.05,
  [SUBJECT_IDS.matematikk]: 0.035,
  [SUBJECT_IDS.norsk]: 0.03,
  [SUBJECT_IDS.kst]: 0.015,
  [SUBJECT_IDS.pt]: 0.01,
  [SUBJECT_IDS.yff]: 0,
};

/** Whole sick days in the demo: the n-th school day of the year (if already passed). */
const DEMO_SICK_SCHOOL_DAYS = [23, 51];

export interface SubjectAbsence {
  subjectId: string;
  /** Minutes of this subject held so far this school year. */
  heldMinutes: number;
  /** Minutes missed (whole 45-minute units). */
  absentMinutes: number;
}

export interface SeedAbsence {
  /** First school day: the totals count from here. */
  from: ISODate;
  /** Whole days absent so far (demo). */
  days: ISODate[];
  subjects: SubjectAbsence[];
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Minutes per subject on each weekday (0 = Monday) in the seed week. */
function weekdayMinutes(): Map<number, Map<string, number>> {
  const byDay = new Map<number, Map<string, number>>();
  for (const slot of SEED_WEEK) {
    const day = byDay.get(slot.day) ?? new Map<string, number>();
    day.set(slot.subjectId, (day.get(slot.subjectId) ?? 0) + minutesOf(slot.end) - minutesOf(slot.start));
    byDay.set(slot.day, day);
  }
  return byDay;
}

/** Demo absence totals from the first school day up to (not including) today. */
export function buildSeedAbsence(now: Date = new Date()): SeedAbsence {
  const year = buildSchoolYear(now);
  const today = toISODate(now);
  const perDay = weekdayMinutes();
  const held = new Map<string, number>();
  const schoolDays: ISODate[] = [];

  for (let day = year.start; day < today && day <= year.end; day = addDaysISO(day, 1)) {
    if (!isSchoolDay(day, year)) continue;
    schoolDays.push(day);
    const weekday = (daysUntil(day, startOfWeekISO(day)) + 7) % 7;
    for (const [subjectId, minutes] of perDay.get(weekday) ?? []) {
      held.set(subjectId, (held.get(subjectId) ?? 0) + minutes);
    }
  }

  const subjects: SubjectAbsence[] = Object.values(SUBJECT_IDS).map((subjectId) => {
    const heldMinutes = held.get(subjectId) ?? 0;
    const units = Math.round((heldMinutes * (DEMO_ABSENCE_RATE[subjectId] ?? 0)) / ABSENCE_UNIT_MINUTES);
    return { subjectId, heldMinutes, absentMinutes: units * ABSENCE_UNIT_MINUTES };
  });

  const days = DEMO_SICK_SCHOOL_DAYS.map((n) => schoolDays[n - 1]).filter((d): d is ISODate => Boolean(d));
  return { from: year.start, days, subjects };
}
