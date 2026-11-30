import type { Application, Assessment, ISODate, Listing, PortfolioEntry } from '@shared/types';
import type { ExamItem, SchoolYear, YearPlanItem } from '@/data/seed/school';
import { groupAssessments } from '@/features/assessments/logic/groups';
import { assessmentStatus } from '@/features/assessments/logic/status';
import { daysUntil, toISODate } from '@/lib/date';

/**
 * Pure selections behind the home widgets. Every function takes `now` so it can be
 * tested; the widgets pass the ticking clock.
 */

// ---------------------------------------------------------------- assessments

export interface AssessmentTodo {
  assessment: Assessment;
  /** A hand-in past its due time that is not handed in. */
  overdue: boolean;
}

/** Overdue hand-ins first (they need action), then what is coming, nearest first. */
export function assessmentTodos(assessments: Assessment[], now: Date): AssessmentTodo[] {
  const { overdue, upcoming } = groupAssessments(assessments, now);
  return [
    ...overdue.map((assessment) => ({ assessment, overdue: true })),
    ...upcoming
      .filter((a) => assessmentStatus(a, now) === 'upcoming')
      .map((assessment) => ({ assessment, overdue: false })),
  ];
}

/** Assessed work, latest result first. */
export function latestResults(assessments: Assessment[], now: Date): Assessment[] {
  return groupAssessments(assessments, now).assessed;
}

/** The latest result that has a grade (for the big number in the small widget). */
export function latestGraded(assessments: Assessment[], now: Date): Assessment | undefined {
  return latestResults(assessments, now).find((a) => a.result?.grade !== undefined);
}

// ---------------------------------------------------------------- saved listings

export interface SavedListingRow {
  listing: Listing;
  daysLeft: number;
  applied: boolean;
}

/**
 * Saved listings whose deadline has not passed, soonest deadline first. Listings already
 * applied to stay in the list but go last: their deadline no longer matters.
 */
export function savedListingRows(
  listings: Listing[],
  savedIds: string[],
  applications: Application[],
  now: Date,
): SavedListingRow[] {
  const applied = new Set(applications.map((a) => a.listingId));
  return listings
    .filter((l) => savedIds.includes(l.id))
    .map((listing) => ({ listing, daysLeft: daysUntil(listing.deadline, now), applied: applied.has(listing.id) }))
    .filter((row) => row.daysLeft >= 0)
    .sort(
      (a, b) =>
        Number(a.applied) - Number(b.applied) ||
        a.daysLeft - b.daysLeft ||
        a.listing.company.localeCompare(b.listing.company, 'nb'),
    );
}

// ---------------------------------------------------------------- portfolio

/** Newest work first (same order as the portfolio page). */
export function latestEntry(entries: PortfolioEntry[]): PortfolioEntry | undefined {
  return [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  )[0];
}

// ---------------------------------------------------------------- year plan

/** Items that are not over yet, in date order. Ongoing items come first. */
export function upcomingPlanItems(year: SchoolYear, now: Date): YearPlanItem[] {
  const today = toISODate(now);
  return year.items.filter((item) => item.end >= today);
}

/** The break (ferie) going on today, if any. */
export function currentHoliday(year: SchoolYear, now: Date): YearPlanItem | undefined {
  const today = toISODate(now);
  return year.items.find((item) => item.kind === 'holiday' && item.start <= today && today <= item.end);
}

/** The next break (ferie) that has not started yet. */
export function nextHoliday(year: SchoolYear, now: Date): YearPlanItem | undefined {
  const today = toISODate(now);
  return year.items.find((item) => item.kind === 'holiday' && item.start > today);
}

/** True while `date` is inside the item (inclusive). */
export function isOngoing(item: YearPlanItem, date: ISODate): boolean {
  return item.start <= date && date <= item.end;
}

// ---------------------------------------------------------------- exams

/** Exams and heldagsprøver from today on, soonest first. */
export function upcomingExams(exams: ExamItem[], now: Date): ExamItem[] {
  const today = toISODate(now);
  return exams.filter((exam) => exam.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}
