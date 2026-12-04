import type { AbsenceRecord, CalendarEvent, ISODate, Subject } from '@shared/types';
import {
  ABSENCE_LIMIT_PERCENT,
  ABSENCE_UNIT_MINUTES,
  type SeedAbsence,
} from '@/data/seed/school';
import { minutesBetween, toISODate } from '@/lib/date';
import { classesOn } from '@/lib/timetable';
import type { AbsenceDocumentation } from '../absenceDocsStore';

/** Yellow warning starts at 8 %, red alert starts at the 10 % limit. */
export const ABSENCE_WARNING_PERCENT = 8;

export type AbsenceStatus = 'ok' | 'warning' | 'danger';

export interface SubjectAbsenceDetail {
  subject: Subject;
  /** Undocumented absence share (0–100, one decimal). */
  percent: number;
  /** Undocumented missed 45-minute lessons. */
  undocumentedLessons: number;
  /** Documented 45-minute lessons (exempt from the 10 % limit). */
  documentedLessons: number;
  /** Total held 45-minute lessons so far this school year. */
  heldLessons: number;
  /** Whole 45-minute lessons left before reaching 10 % undocumented absence (0 when at/over). */
  lessonsLeft: number;
  status: AbsenceStatus;
  docs: AbsenceDocumentation[];
}

export interface AbsenceOverview {
  /** Whole days absent this school year. */
  days: number;
  /** Total undocumented 45-minute lessons across all subjects. */
  undocumentedLessons: number;
  /** Total documented 45-minute lessons across all subjects. */
  documentedLessons: number;
  /** Overall undocumented absence percentage across all subjects. */
  percent: number;
  /** Subjects sorted by undocumented percentage descending. */
  subjects: SubjectAbsenceDetail[];
  /** Number of subjects at or above 10 % (red). */
  dangerCount: number;
  /** Number of subjects between 8 % and 10 % (yellow). */
  warningCount: number;
}

const roundPercent = (value: number) => Math.round(value * 10) / 10;

export function absenceStatus(percent: number): AbsenceStatus {
  if (percent >= ABSENCE_LIMIT_PERCENT) return 'danger';
  if (percent >= ABSENCE_WARNING_PERCENT) return 'warning';
  return 'ok';
}

function coveredClasses(record: AbsenceRecord, date: ISODate, events: CalendarEvent[]): CalendarEvent[] {
  const classes = classesOn(events, date);
  return record.wholeDay ? classes : classes.filter((c) => record.classEventIds.includes(c.id));
}

/**
 * Computes per-subject absence totals and warning states against the 8 % / 10 % thresholds,
 * subtracting any locally added demo documentation.
 */
export function buildAbsenceOverview(
  base: SeedAbsence,
  absences: AbsenceRecord[],
  events: CalendarEvent[],
  subjects: Subject[],
  docs: AbsenceDocumentation[],
  now: Date,
): AbsenceOverview {
  const today = toISODate(now);
  const absent = new Map(base.subjects.map((s) => [s.subjectId, s.absentMinutes]));
  const held = new Map(base.subjects.map((s) => [s.subjectId, s.heldMinutes]));
  const days = new Set(base.days);

  for (const record of absences) {
    const past = record.dates.filter((date) => date < today && date >= base.from);
    for (const date of past) {
      if (record.wholeDay) days.add(date);
      for (const event of coveredClasses(record, date, events)) {
        if (!event.subjectId) continue;
        const minutes = Math.max(ABSENCE_UNIT_MINUTES, minutesBetween(event.start, event.end));
        absent.set(event.subjectId, (absent.get(event.subjectId) ?? 0) + minutes);
        if (!held.has(event.subjectId)) held.set(event.subjectId, minutes);
      }
    }
  }

  const docsBySubject = new Map<string, AbsenceDocumentation[]>();
  for (const doc of docs) {
    const list = docsBySubject.get(doc.subjectId) ?? [];
    list.push(doc);
    docsBySubject.set(doc.subjectId, list);
  }

  const details: SubjectAbsenceDetail[] = [];
  let undocumentedTotalMinutes = 0;
  let documentedTotalLessons = 0;
  let heldTotalMinutes = 0;

  for (const subject of subjects) {
    const heldMinutes = held.get(subject.id) ?? 0;
    if (heldMinutes <= 0) continue;

    const rawAbsentMinutes = Math.min(absent.get(subject.id) ?? 0, heldMinutes);
    const rawAbsentLessons = Math.round(rawAbsentMinutes / ABSENCE_UNIT_MINUTES);
    const subjectDocs = docsBySubject.get(subject.id) ?? [];
    const requestedDocLessons = subjectDocs.reduce((sum, item) => sum + item.lessons, 0);
    const documentedLessons = Math.min(rawAbsentLessons, requestedDocLessons);
    const undocumentedLessons = Math.max(0, rawAbsentLessons - documentedLessons);
    const undocumentedMinutes = undocumentedLessons * ABSENCE_UNIT_MINUTES;
    const heldLessons = Math.max(1, Math.round(heldMinutes / ABSENCE_UNIT_MINUTES));
    const percent = roundPercent((undocumentedMinutes / heldMinutes) * 100);
    const status = absenceStatus(percent);

    // Maximum whole lessons strictly under 10 % of held lessons.
    const maxSafeLessons = Math.ceil((heldLessons * ABSENCE_LIMIT_PERCENT) / 100) - 1;
    const lessonsLeft = status === 'danger' ? 0 : Math.max(0, maxSafeLessons - undocumentedLessons);

    undocumentedTotalMinutes += undocumentedMinutes;
    documentedTotalLessons += documentedLessons;
    heldTotalMinutes += heldMinutes;

    details.push({
      subject,
      percent,
      undocumentedLessons,
      documentedLessons,
      heldLessons,
      lessonsLeft,
      status,
      docs: subjectDocs,
    });
  }

  details.sort((a, b) => b.percent - a.percent || a.subject.name.localeCompare(b.subject.name, 'nb'));

  return {
    days: days.size,
    undocumentedLessons: Math.round(undocumentedTotalMinutes / ABSENCE_UNIT_MINUTES),
    documentedLessons: documentedTotalLessons,
    percent: heldTotalMinutes > 0 ? roundPercent((undocumentedTotalMinutes / heldTotalMinutes) * 100) : 0,
    subjects: details,
    dangerCount: details.filter((d) => d.status === 'danger').length,
    warningCount: details.filter((d) => d.status === 'warning').length,
  };
}
