import { useMemo } from 'react';
import { buildSeedAbsence } from '@/data/seed/school';
import { toISODate } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useAssessmentStore } from '@/stores/assessments';
import { useMessagesStore } from '@/stores/messages';
import { useSubjectMap, useTimetableStore } from '@/stores/timetable';
import { useAbsenceDocsStore } from './absenceDocsStore';
import { buildAbsenceOverview } from './logic/absence';
import { groupAssessments, summarise, summariseSubjects } from './logic/groups';

/** Everything the overview page shows, derived from the stores and a once-a-minute clock. */
export function useAssessmentOverview() {
  const clock = useNow(60_000);
  const minute = Math.floor(clock.getTime() / 60_000);
  const today = toISODate(clock);
  const assessments = useAssessmentStore((s) => s.assessments);
  const subjectList = useTimetableStore((s) => s.subjects);
  const events = useTimetableStore((s) => s.events);
  const absences = useMessagesStore((s) => s.absences);
  const docs = useAbsenceDocsStore((s) => s.items);
  const subjects = useSubjectMap();

  const seedAbsence = useMemo(() => buildSeedAbsence(new Date(`${today}T12:00`)), [today]);

  return useMemo(() => {
    const now = new Date(minute * 60_000);
    return {
      now,
      subjects,
      groups: groupAssessments(assessments, now),
      summary: summarise(assessments, now),
      bySubject: summariseSubjects(assessments, subjectList, now),
      absence: buildAbsenceOverview(seedAbsence, absences, events, subjectList, docs, new Date(`${today}T12:00`)),
    };
  }, [assessments, subjectList, subjects, minute, seedAbsence, absences, events, docs, today]);
}
