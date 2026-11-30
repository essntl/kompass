import type { WidgetSize } from '@shared/types';
import { ClipboardCheck } from 'lucide-react';
import { useMemo } from 'react';
import { ListRow, RowList } from '@/components/ui';
import { GradeTile } from '@/features/assessments/components/GradeTile';
import { GRADE_DESCRIPTIONS, gradeLabel } from '@/features/assessments/logic/labels';
import { formatDayShort } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useAssessmentStore } from '@/stores/assessments';
import { useSubjectMap } from '@/stores/timetable';
import { latestGraded, latestResults } from '../logic/widgets';
import { PanelLink, WidgetPanel } from './WidgetPanel';

const LARGE_ROWS = 4;

/** Small: the latest grade, large. Large: the latest four results with their grade. */
export function GradesWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const assessments = useAssessmentStore((s) => s.assessments);
  const subjects = useSubjectMap();
  const day = Math.floor(now.getTime() / 3_600_000);
  const results = useMemo(() => latestResults(assessments, new Date(day * 3_600_000)), [assessments, day]);
  const graded = useMemo(() => latestGraded(assessments, new Date(day * 3_600_000)), [assessments, day]);

  if (results.length === 0) {
    return (
      <WidgetPanel title="Karakterer" to="/vurderinger">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <ClipboardCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          Ingen vurderinger med resultat ennå.
        </p>
      </WidgetPanel>
    );
  }

  if (size === 'small') {
    const latest = graded ?? results[0]!;
    const subject = subjects.get(latest.subjectId);
    const grade = latest.result?.grade;
    return (
      <WidgetPanel title="Karakterer" to={`/vurderinger/${latest.id}`}>
        <div className="flex items-end gap-3">
          <p className="nums text-hero leading-none font-bold tracking-tight">
            <span className="sr-only">{gradeLabel(grade)}</span>
            <span aria-hidden>{grade ?? '–'}</span>
          </p>
          {grade ? <p className="pb-1 text-small text-ink-2">{GRADE_DESCRIPTIONS[grade]}</p> : null}
        </div>
        <p className="mt-2 line-clamp-2 font-semibold">{latest.title}</p>
        <p className="truncate text-small text-ink-2">{subject?.name}</p>
      </WidgetPanel>
    );
  }

  return (
    <WidgetPanel title="Karakterer" padding="none" footer={<PanelLink to="/vurderinger">Se alle vurderinger</PanelLink>}>
      <RowList className="border-t border-line">
        {results.slice(0, LARGE_ROWS).map((a) => {
          const subject = subjects.get(a.subjectId);
          return (
            <ListRow
              key={a.id}
              to={`/vurderinger/${a.id}`}
              rail={subject?.color ?? 'neutral'}
              title={a.title}
              subtitle={[subject?.name, a.result ? formatDayShort(a.result.assessedAt) : null].filter(Boolean).join(' · ')}
              chevron={false}
              trailing={<GradeTile grade={a.result?.grade} />}
            />
          );
        })}
      </RowList>
    </WidgetPanel>
  );
}
