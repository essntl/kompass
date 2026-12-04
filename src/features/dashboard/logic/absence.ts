import type { AbsenceRecord, CalendarEvent, ISODate } from '@shared/types';
import {
  ABSENCE_LIMIT_PERCENT,
  ABSENCE_UNIT_MINUTES,
  type SeedAbsence,
} from '@/data/seed/school';
import { minutesBetween, toISODate } from '@/lib/date';
import { classesOn } from '@/lib/timetable';

/** A subject this close to the limit (in percentage points) gets a warning. */
export const ABSENCE_WARNING_MARGIN = 2;

export interface SubjectAbsenceLine {
  subjectId: string;
  /** 0–100, one decimal. */
  percent: number;
  /** Missed lessons (45-minute units). */
  lessons: number;
}

export interface AbsenceSummary {
  /** Whole days absent this school year. */
  days: number;
  /** Single lessons missed (45-minute units), including whole days. */
  lessons: number;
  /** Absence across all subjects, 0–100 with one decimal. */
  percent: number;
  /** Subjects with absence, highest share first. */
  subjects: SubjectAbsenceLine[];
  /** The subject closest to (or over) the limit, when within the warning margin. */
  nearLimit: SubjectAbsenceLine | null;
  /** Reported absences that start today or later, soonest first. */
  upcoming: AbsenceRecord[];
  /** How many of the counted absences the student reported in the app. */
  reportedCount: number;
}

const roundPercent = (value: number) => Math.round(value * 10) / 10;

/** "4,2 %" with a Norwegian decimal comma. */
export function formatPercent(value: number): string {
  return `${value.toLocaleString('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

/** The class events a past absence record covers. */
function coveredClasses(record: AbsenceRecord, date: ISODate, events: CalendarEvent[]): CalendarEvent[] {
  const classes = classesOn(events, date);
  return record.wholeDay ? classes : classes.filter((c) => record.classEventIds.includes(c.id));
}

/**
 * The demo totals for the school year plus what the student has reported in the app
 * (absences on days before today). Whole days count as days and as the lessons that day;
 * single classes count as lessons. Shares are per subject, against the lessons held so far.
 */
export function summariseAbsence(
  base: SeedAbsence,
  absences: AbsenceRecord[],
  events: CalendarEvent[],
  now: Date,
  documentedLessons?: ReadonlyMap<string, number>,
): AbsenceSummary {
  const today = toISODate(now);
  const absent = new Map(base.subjects.map((s) => [s.subjectId, s.absentMinutes]));
  const held = new Map(base.subjects.map((s) => [s.subjectId, s.heldMinutes]));
  const days = new Set(base.days);
  let reportedCount = 0;

  for (const record of absences) {
    const past = record.dates.filter((date) => date < today && date >= base.from);
    if (past.length > 0) reportedCount += 1;
    for (const date of past) {
      if (record.wholeDay) days.add(date);
      for (const event of coveredClasses(record, date, events)) {
        if (!event.subjectId) continue;
        const minutes = Math.max(ABSENCE_UNIT_MINUTES, minutesBetween(event.start, event.end));
        absent.set(event.subjectId, (absent.get(event.subjectId) ?? 0) + minutes);
        // A class outside the seeded year still counts as held.
        if (!held.has(event.subjectId)) held.set(event.subjectId, minutes);
      }
    }
  }

  const subjects: SubjectAbsenceLine[] = [];
  let absentTotal = 0;
  let heldTotal = 0;
  for (const [subjectId, heldMinutes] of held) {
    const rawAbsentMinutes = Math.min(absent.get(subjectId) ?? 0, heldMinutes);
    const docMinutes = (documentedLessons?.get(subjectId) ?? 0) * ABSENCE_UNIT_MINUTES;
    const absentMinutes = Math.max(0, rawAbsentMinutes - docMinutes);
    absentTotal += absentMinutes;
    heldTotal += heldMinutes;
    if (absentMinutes <= 0 || heldMinutes <= 0) continue;
    subjects.push({
      subjectId,
      percent: roundPercent((absentMinutes / heldMinutes) * 100),
      lessons: Math.round(absentMinutes / ABSENCE_UNIT_MINUTES),
    });
  }
  subjects.sort((a, b) => b.percent - a.percent || a.subjectId.localeCompare(b.subjectId));

  const top = subjects[0];
  const upcoming = absences
    .filter((record) => record.dates.some((date) => date >= today))
    .sort((a, b) => firstFrom(a, today).localeCompare(firstFrom(b, today)));

  return {
    days: days.size,
    lessons: Math.round(absentTotal / ABSENCE_UNIT_MINUTES),
    percent: heldTotal > 0 ? roundPercent((absentTotal / heldTotal) * 100) : 0,
    subjects,
    nearLimit: top && top.percent >= ABSENCE_LIMIT_PERCENT - ABSENCE_WARNING_MARGIN ? top : null,
    upcoming,
    reportedCount,
  };
}

function firstFrom(record: AbsenceRecord, today: ISODate): ISODate {
  return [...record.dates].sort().find((date) => date >= today) ?? '';
}
