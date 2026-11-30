import { areasFor, EDUCATION_PROGRAMMES, findArea, findProgramme, programmeOfArea } from '@shared/programmes';
import type { Study, StudyBasis } from '@/data/seed/studies';

/** "Nært" is within this many grade points of the cut-off, on either side. */
export const NEAR_MARGIN = 0.5;

export const MIN_AVERAGE = 1;
export const MAX_AVERAGE = 6;

/**
 * - `innenfor` / `naert` / `utenfor`: the average against last year's cut-off,
 * - `ukjent`: no average yet,
 * - `senere`: a later step on the student's own path (needs Vg2, a fagbrev or påbygg first),
 * - `utenfor` with an unmet requirement: a different programme or Vg2 area is needed.
 */
export type StudyStatus = 'innenfor' | 'naert' | 'utenfor' | 'ukjent' | 'senere';

/** How far the student has come: 1 = Vg1, 2 = Vg2, 3 = Vg3 (in school or as an apprentice), 4 = fagbrev. */
export type StudentLevel = 1 | 2 | 3 | 4;

/** Who is asking: the student's programme and Vg2 area, plus the "Hva om jeg tar påbygg?" toggle. */
export interface StudentContext {
  programmeId: string;
  areaId: string | null;
  /** True when the student imagines having påbygg, i.e. generell studiekompetanse ("Hva om?"). */
  withPabygg: boolean;
  /** Where the student is now (`levelFromYear(profile.year)`); defaults to Vg1. */
  level?: StudentLevel;
}

/** "Vg1" → 1, "Vg2" → 2, "Vg3" → 3; anything else is treated as Vg1 (the app's main audience). */
export function levelFromYear(year: string | null | undefined): StudentLevel {
  const match = /vg\s*([123])/i.exec(year ?? '');
  return match ? (Number(match[1]) as StudentLevel) : 1;
}

/** A step the student has not reached yet but will on their own path. */
export type LaterStep = 'vg2' | 'fagbrev' | 'pabygg';

export const LATER_STEP_LABELS: Record<LaterStep, string> = {
  vg2: 'Etter Vg2',
  fagbrev: 'Etter fagbrev',
  pabygg: 'Etter påbygg',
};

/** One plain sentence for the card: when the student can apply. */
export const LATER_STEP_NOTES: Record<LaterStep, string> = {
  vg2: 'Du kan søke på dette når du går Vg2.',
  fagbrev: 'Du kan søke når du har fagbrev, etter Vg2 og læretid.',
  pabygg: 'Du kan søke når du har tatt påbygg etter Vg2 eller fagbrevet.',
};

export interface RequirementCheck {
  met: boolean;
  /** Short reason when not met: "Krever Vg1 Helse- og oppvekstfag", "Etter Vg2". */
  reason?: string;
  /** Set when the requirement is a later step on the student's own path, not a dead end. */
  later?: LaterStep;
}

export interface StudyAssessment {
  status: StudyStatus;
  requirement: RequirementCheck;
  /** Average minus cut-off in grade points (one decimal), null without cut-off or average. */
  diff: number | null;
  /** "Innenfor", "Nært", "Utenfor", "Ukjent", "Senere". */
  label: string;
  /** One short line: "0,6 over grensen", "Etter Vg2", "Ingen grense i fjor". */
  detail: string;
  /** For "Senere": when the student can apply, one sentence. */
  note?: string;
}

// ---------------------------------------------------------------- requirements

/** Programmes whose Vg1 leads to the Vg2 area: the owner and every programme with it as kryssløp. */
export function programmesReaching(areaId: string): string[] {
  return EDUCATION_PROGRAMMES.filter((p) => areasFor(p.id).some((a) => a.id === areaId)).map((p) => p.id);
}

function names(programmeIds: readonly string[]): string {
  return programmeIds.map((id) => findProgramme(id)?.name ?? id).join(' eller ');
}

/** The level a basis needs before the student can apply: Vg2 for Vg3, a fagbrev for fagskole. */
const FAGBREV_LEVEL: StudentLevel = 4;

/**
 * The step the student still has to take before they can apply, from their level alone
 * (programme and area are checked by `checkRequirements`; the "Hva om?" toggle is ignored):
 * Vg3 påbygg and Vg3 in school come after Vg2, fagskole and Y-veien after a fagbrev, and
 * studies that need generell studiekompetanse after påbygg (or a fagbrev, when they also
 * ask for one). Null when the student can apply now.
 */
export function laterStep(study: Study, level: StudentLevel = 1): LaterStep | null {
  const basis = study.basis;
  switch (basis.type) {
    case 'vg1':
      return null;
    case 'vg2':
    case 'vg2-area':
      return level < 2 ? 'vg2' : null;
    case 'fagbrev':
    case 'yvei':
      return level < FAGBREV_LEVEL ? 'fagbrev' : null;
    case 'gsk':
      // A vocational student only gets generell studiekompetanse through påbygg.
      return basis.programmeIds && level < FAGBREV_LEVEL ? 'fagbrev' : 'pabygg';
  }
}

/** The formal requirement the student's programme or Vg2 area does not meet, if any. */
function mismatch(study: Study, student: StudentContext): string | null {
  const basis: StudyBasis = study.basis;
  switch (basis.type) {
    case 'vg1': {
      const reaching = study.areaId ? programmesReaching(study.areaId) : [];
      if (reaching.includes(student.programmeId)) return null;
      const owner = study.areaId ? programmeOfArea(study.areaId) : undefined;
      return owner ? `Krever Vg1 ${owner.name}` : 'Krever annen Vg1';
    }
    case 'vg2':
      return findProgramme(student.programmeId) ? null : 'Krever Vg2 på yrkesfag';
    case 'vg2-area': {
      if (student.areaId && basis.areaIds.includes(student.areaId)) return null;
      const area = findArea(basis.areaIds[0]);
      return area ? `Krever Vg2 ${area.name}` : 'Krever annen Vg2';
    }
    case 'fagbrev':
    case 'yvei':
      return basis.programmeIds.includes(student.programmeId) ? null : 'Krever relevant fagbrev';
    case 'gsk':
      return basis.programmeIds && !basis.programmeIds.includes(student.programmeId)
        ? `Krever fagbrev fra ${names(basis.programmeIds)}`
        : null;
  }
}

/**
 * Whether the student meets the formal requirements, regardless of the average.
 * 1. The wrong programme or Vg2 area → not met, with the reason (a different path).
 * 2. A level the student has not reached yet → not met, `later` set ("Etter Vg2").
 *    "Hva om jeg tar påbygg?" (`withPabygg`) imagines the påbygg step as done.
 * Y-veien studies are open to the trade path of the listed programmes without påbygg.
 */
export function checkRequirements(study: Study, student: StudentContext): RequirementCheck {
  const reason = mismatch(study, student);
  if (reason) return { met: false, reason };
  const later = laterStep(study, student.level);
  if (later === null || (later === 'pabygg' && student.withPabygg)) return { met: true };
  return { met: false, reason: LATER_STEP_LABELS[later], later };
}

/**
 * Whether the study belongs on the student's list at all: offers their programme leads to,
 * plus studies open to everyone with generell studiekompetanse.
 */
export function isRelevant(study: Study, programmeId: string): boolean {
  const basis = study.basis;
  switch (basis.type) {
    case 'vg1':
      return study.areaId ? programmesReaching(study.areaId).includes(programmeId) : false;
    case 'vg2':
      return true;
    case 'vg2-area':
      return basis.areaIds.some((id) => programmesReaching(id).includes(programmeId));
    case 'fagbrev':
    case 'yvei':
      return basis.programmeIds.includes(programmeId);
    case 'gsk':
      return !basis.programmeIds || basis.programmeIds.includes(programmeId);
  }
}

// ---------------------------------------------------------------- the path marker

export type PathMark = 'etter-vg1' | 'etter-vg2' | 'fagbrev' | 'yvei' | 'pabygg';

/** Which step the study comes after, shown as a small tag ("Krever påbygg", "Y-veien"). */
export function pathMark(study: Study): PathMark {
  switch (study.basis.type) {
    case 'vg1':
      return 'etter-vg1';
    case 'vg2':
    case 'vg2-area':
      return 'etter-vg2';
    case 'fagbrev':
      return 'fagbrev';
    case 'yvei':
      return 'yvei';
    case 'gsk':
      return 'pabygg';
  }
}

export const PATH_MARK_LABELS: Record<PathMark, string> = {
  'etter-vg1': 'Etter Vg1',
  'etter-vg2': 'Etter Vg2',
  fagbrev: 'Etter fagbrev',
  yvei: 'Y-veien, uten påbygg',
  pabygg: 'Krever påbygg',
};

// ---------------------------------------------------------------- status

/** Rounds to one decimal, as the average is shown. */
export function roundAverage(value: number): number {
  return Math.round(value * 10) / 10;
}

/** 0.6 → "0,6". */
export function formatGrade(value: number): string {
  return roundAverage(value).toFixed(1).replace('.', ',');
}

const LABELS: Record<StudyStatus, string> = {
  innenfor: 'Innenfor',
  naert: 'Nært',
  utenfor: 'Utenfor',
  ukjent: 'Ukjent',
  senere: 'Senere',
};

export function statusLabel(status: StudyStatus): string {
  return LABELS[status];
}

/**
 * The status of one study for the student:
 * 1. A later step on their own path → "Senere" ("Etter Vg2") with a note on when to apply.
 * 2. Other requirements not met → "Utenfor" with the reason, whatever the average.
 * 3. No cut-off last year → "Innenfor" ("Ingen grense i fjor").
 * 4. No average yet → "Ukjent".
 * 5. Average (rounded to one decimal, as shown) within ±0.5 of the cut-off → "Nært";
 *    more than 0.5 above → "Innenfor"; more than 0.5 below → "Utenfor".
 */
export function assessStudy(study: Study, average: number | null, student: StudentContext): StudyAssessment {
  const requirement = checkRequirements(study, student);
  if (requirement.later) {
    return {
      status: 'senere',
      requirement,
      diff: null,
      label: LABELS.senere,
      detail: LATER_STEP_LABELS[requirement.later],
      note: LATER_STEP_NOTES[requirement.later],
    };
  }
  if (!requirement.met) {
    return {
      status: 'utenfor',
      requirement,
      diff: null,
      label: LABELS.utenfor,
      detail: requirement.reason ?? 'Krav ikke oppfylt',
    };
  }
  if (study.cutoff === null) {
    return { status: 'innenfor', requirement, diff: null, label: LABELS.innenfor, detail: 'Ingen grense i fjor' };
  }
  if (average === null) {
    return { status: 'ukjent', requirement, diff: null, label: LABELS.ukjent, detail: 'Legg inn snittet ditt' };
  }

  // Whole tenths avoid floating-point surprises at exactly ±0.5.
  const tenths = Math.round(average * 10) - Math.round(study.cutoff * 10);
  const diff = tenths / 10;
  const margin = Math.round(NEAR_MARGIN * 10);
  const status: StudyStatus = Math.abs(tenths) <= margin ? 'naert' : tenths > 0 ? 'innenfor' : 'utenfor';
  const detail =
    tenths === 0
      ? 'Akkurat på grensen'
      : `${formatGrade(Math.abs(diff))} ${tenths > 0 ? 'over' : 'under'} grensen`;
  return { status, requirement, diff, label: LABELS[status], detail };
}

/** Lower is better: reachable statuses, then later steps, then a different path. */
export function statusRank(assessment: StudyAssessment): number {
  switch (assessment.status) {
    case 'innenfor':
      return 0;
    case 'naert':
      return 1;
    case 'ukjent':
      return 2;
    case 'utenfor':
      return assessment.requirement.met ? 3 : 5;
    case 'senere':
      return 4;
  }
}
