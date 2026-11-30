import { findProgramme } from '@shared/programmes';
import type { Place } from '@shared/types';
import type { Study, StudyKind } from '@/data/seed/studies';
import {
  assessStudy,
  isRelevant,
  laterStep,
  statusRank,
  type LaterStep,
  type StudentContext,
  type StudyAssessment,
  type StudyStatus,
} from './status';

export type StudyTypeFilter = 'alle' | 'vgs' | 'fagskole' | 'hoyere';
export type StudySort = 'match' | 'cutoff' | 'distance';

export interface StudyFilters {
  type: StudyTypeFilter;
  /** A town from the list, or null for every place. */
  town: string | null;
  /** "Bare de jeg kan komme inn på": only "Innenfor". */
  reachableOnly: boolean;
  sort: StudySort;
}

export const DEFAULT_FILTERS: StudyFilters = {
  type: 'alle',
  town: null,
  reachableOnly: false,
  sort: 'match',
};

export const TYPE_LABELS: Record<StudyTypeFilter, string> = {
  alle: 'Alle',
  vgs: 'Vg2/Vg3',
  fagskole: 'Fagskole',
  hoyere: 'Høyskole/universitet',
};

export const SORT_LABELS: Record<StudySort, string> = {
  match: 'Beste treff',
  cutoff: 'Poenggrense',
  distance: 'Avstand',
};

/** The kicker above a title; Vg2/Vg3 titles already say "Vg2 …", so they get the school type. */
export const KIND_LABELS: Record<StudyKind, string> = {
  vg2: 'Videregående',
  vg3: 'Videregående',
  fagskole: 'Fagskole',
  hoyere: 'Universitet/høgskole',
};

const TYPE_KINDS: Record<Exclude<StudyTypeFilter, 'alle'>, readonly StudyKind[]> = {
  vgs: ['vg2', 'vg3'],
  fagskole: ['fagskole'],
  hoyere: ['hoyere'],
};

export function matchesType(study: Study, type: StudyTypeFilter): boolean {
  return type === 'alle' || TYPE_KINDS[type].includes(study.kind);
}

// ---------------------------------------------------------------- distance

/** Great-circle distance in kilometres. */
export function distanceKm(a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 3.24 → "3,2 km", 41.6 → "42 km", 0.3 → "under 1 km". */
export function formatDistance(km: number): string {
  if (km < 1) return 'under 1 km';
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km).toLocaleString('nb-NO')} km`;
}

// ---------------------------------------------------------------- results

export interface StudyResult {
  study: Study;
  assessment: StudyAssessment;
  /** From the student's home; null without a home address. */
  distanceKm: number | null;
}

export function evaluateStudies(
  studies: readonly Study[],
  average: number | null,
  student: StudentContext,
  home: Place | null,
): StudyResult[] {
  return studies.map((study) => ({
    study,
    assessment: assessStudy(study, average, student),
    distanceKm: home ? distanceKm(home, study.place) : null,
  }));
}

/** The studies on the student's list (see `isRelevant`). */
export function relevantStudies(studies: readonly Study[], programmeId: string): Study[] {
  return studies.filter((s) => isRelevant(s, programmeId));
}

const byTitle = (a: StudyResult, b: StudyResult) =>
  a.study.title.localeCompare(b.study.title, 'nb') || a.study.institution.localeCompare(b.study.institution, 'nb');

const byDistance = (a: StudyResult, b: StudyResult) =>
  (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY);

/** No cut-off counts as the lowest possible (everyone got in). */
const cutoffValue = (r: StudyResult) => r.study.cutoff ?? 0;

/** What "Beste treff" needs to know about the student. */
export type StudentPath = Pick<StudentContext, 'programmeId' | 'areaId' | 'level'>;

/**
 * How close an offer is to the student's own path, lower is closer:
 * 0 = the chosen Vg2 area (or every own area while none is chosen), and Vg3 in school for it;
 * 1 = the programme's other areas and other next steps (påbygg once in Vg2);
 * 2 = kryssløp (areas reached from another programme's Vg1).
 */
export function pathRelevance(study: Study, student: StudentPath): number {
  const { areaId } = student;
  if (study.areaId) {
    if (study.areaId === areaId) return 0;
    const own = findProgramme(student.programmeId)?.areas.some((a) => a.id === study.areaId) ?? false;
    if (own) return areaId ? 1 : 0;
    return 2;
  }
  if (study.basis.type === 'vg2-area') return areaId && study.basis.areaIds.includes(areaId) ? 0 : 2;
  return 1;
}

/** Status points for "Beste treff": one point per step away from "Innenfor". */
const STATUS_WEIGHT: Record<StudyStatus, number> = {
  innenfor: 0,
  naert: 1,
  ukjent: 1,
  utenfor: 3,
  senere: 0,
};

const LATER_ORDER: Record<LaterStep, number> = { vg2: 0, fagbrev: 1, pabygg: 2 };

/**
 * The "Beste treff" key, compared left to right:
 * 1. block: offers the student can apply for next (0), later steps on their path (1), a different
 *    path (2);
 * 2. next steps: path relevance + status weight, so the chosen area at "Nært" (0 + 1) beats a
 *    kryssløp at "Innenfor" (2 + 0), while a chosen area far below the cut-off (0 + 3) falls behind
 *    reachable alternatives; later steps: in the order they come (Vg2, fagbrev, påbygg), then status;
 * 3. path relevance on a tie.
 */
function matchKey(r: StudyResult, student: StudentPath): [number, number, number] {
  const { assessment, study } = r;
  const relevance = pathRelevance(study, student);
  if (!assessment.requirement.met && !assessment.requirement.later) return [2, 0, relevance];
  const later = laterStep(study, student.level);
  if (later !== null) return [1, LATER_ORDER[later] * 10 + statusRank(assessment), relevance];
  return [0, relevance + STATUS_WEIGHT[assessment.status], relevance];
}

function compareKeys(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i += 1) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const NO_STUDENT: StudentPath = { programmeId: '', areaId: null };

/**
 * - `match` ("Beste treff"): relevance to the student's path together with status (see
 *   `matchKey`), then the closest.
 * - `cutoff`: lowest cut-off first (no cut-off counts as lowest).
 * - `distance`: closest first.
 */
export function compareResults(
  sort: StudySort,
  student: StudentPath = NO_STUDENT,
): (a: StudyResult, b: StudyResult) => number {
  switch (sort) {
    case 'match':
      return (a, b) =>
        compareKeys(matchKey(a, student), matchKey(b, student)) || byDistance(a, b) || byTitle(a, b);
    case 'cutoff':
      return (a, b) => cutoffValue(a) - cutoffValue(b) || byTitle(a, b);
    case 'distance':
      return (a, b) => byDistance(a, b) || byTitle(a, b);
  }
}

export function applyStudyFilters(
  results: readonly StudyResult[],
  filters: StudyFilters,
  student: StudentPath = NO_STUDENT,
): StudyResult[] {
  return results
    .filter((r) => matchesType(r.study, filters.type))
    .filter((r) => filters.town === null || r.study.town === filters.town)
    .filter((r) => !filters.reachableOnly || r.assessment.status === 'innenfor')
    .sort(compareResults(filters.sort, student));
}

/** Towns in the list, alphabetically, with how many studies each has. */
export function townOptions(studies: readonly Study[]): Array<{ town: string; count: number }> {
  const counts = new Map<string, number>();
  for (const s of studies) counts.set(s.town, (counts.get(s.town) ?? 0) + 1);
  return [...counts]
    .map(([town, count]) => ({ town, count }))
    .sort((a, b) => a.town.localeCompare(b.town, 'nb'));
}

export type StatusCounts = Record<StudyStatus, number>;

export function countStatuses(results: readonly StudyResult[]): StatusCounts {
  const counts: StatusCounts = { innenfor: 0, naert: 0, utenfor: 0, ukjent: 0, senere: 0 };
  for (const r of results) counts[r.assessment.status] += 1;
  return counts;
}

/** "Ingen tilbud", "1 tilbud", "12 tilbud" (schools and studies alike are "tilbud"). */
export function formatStudyCount(n: number): string {
  return n === 0 ? 'Ingen tilbud' : `${n} tilbud`;
}
