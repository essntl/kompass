import { useMemo } from 'react';
import { findStudy, STUDIES, type Study } from '@/data/seed/studies';
import { averageGrade, gradeHistory } from '@/features/assessments/logic/averages';
import { useAssessmentStore } from '@/stores/assessments';
import { useSettingsStore } from '@/stores/settings';
import { useStudiesStore } from '@/stores/studies';
import { resolveAverage, type ResolvedAverage } from './logic/average';
import { evaluateStudies, relevantStudies, type StudyResult } from './logic/list';
import { levelFromYear, type StudentContext } from './logic/status';

export interface AverageState {
  /** "Ditt snitt": from grades, or typed in. */
  own: ResolvedAverage;
  /** Mean of graded assessments (unrounded), null without grades. */
  graded: number | null;
  gradedCount: number;
  /** The value the statuses use: the "Hva om?" average when set, else "Ditt snitt". */
  effective: number | null;
  /** True when the "Hva om?" average differs from "Ditt snitt". */
  isWhatIf: boolean;
}

/** The student's average, with the "Hva om?" value applied unless `ignoreWhatIf`. */
export function useAverage({ ignoreWhatIf = false }: { ignoreWhatIf?: boolean } = {}): AverageState {
  const assessments = useAssessmentStore((s) => s.assessments);
  const manual = useStudiesStore((s) => s.manualAverage);
  const preferManual = useStudiesStore((s) => s.preferManual);
  const whatIf = useStudiesStore((s) => s.whatIfAverage);

  return useMemo(() => {
    const graded = averageGrade(assessments);
    const gradedCount = gradeHistory(assessments).length;
    const own = resolveAverage({ graded, manual, preferManual });
    const useWhatIf = !ignoreWhatIf && whatIf !== null && whatIf !== own.value;
    return {
      own,
      graded,
      gradedCount,
      effective: useWhatIf ? whatIf : own.value,
      isWhatIf: useWhatIf,
    };
  }, [assessments, manual, preferManual, whatIf, ignoreWhatIf]);
}

/** Programme, Vg2 area, level (from the year) and the "Hva om jeg tar påbygg?" toggle. */
export function useStudentContext({ ignoreWhatIf = false }: { ignoreWhatIf?: boolean } = {}): StudentContext & {
  programmeName: string;
  year: string;
} {
  const profile = useSettingsStore((s) => s.profile);
  const whatIfPabygg = useStudiesStore((s) => s.whatIfPabygg);
  return {
    programmeId: profile.programmeId,
    areaId: profile.areaId,
    withPabygg: !ignoreWhatIf && whatIfPabygg,
    level: levelFromYear(profile.year),
    programmeName: profile.programme,
    year: profile.year,
  };
}

/** Every study evaluated for the student (`studies` defaults to the relevant ones). */
export function useStudyResults(
  options: { ignoreWhatIf?: boolean; studies?: readonly Study[] } = {},
): StudyResult[] {
  const { ignoreWhatIf = false, studies } = options;
  const { effective } = useAverage({ ignoreWhatIf });
  const { programmeId, areaId, withPabygg, level } = useStudentContext({ ignoreWhatIf });
  const home = useSettingsStore((s) => s.home);

  return useMemo(() => {
    const list = studies ?? relevantStudies(STUDIES, programmeId);
    return evaluateStudies(list, effective, { programmeId, areaId, withPabygg, level }, home);
  }, [studies, effective, programmeId, areaId, withPabygg, level, home]);
}

/** One study, evaluated (also when it is not on the student's list). */
export function useStudyResult(id: string | undefined): StudyResult | undefined {
  const study = findStudy(id);
  const list = useMemo(() => (study ? [study] : []), [study]);
  const [result] = useStudyResults({ studies: list });
  return study ? result : undefined;
}

/** Saved studies in saved order (newest first); the home widget passes `ignoreWhatIf`. */
export function useSavedStudyResults({ ignoreWhatIf = false }: { ignoreWhatIf?: boolean } = {}): StudyResult[] {
  const savedIds = useStudiesStore((s) => s.savedIds);
  const saved = useMemo(
    () => savedIds.map((id) => findStudy(id)).filter((s): s is Study => s !== undefined),
    [savedIds],
  );
  return useStudyResults({ ignoreWhatIf, studies: saved });
}
