import type { WidgetSize } from '@shared/types';
import { CircleCheck, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { ListRow, RowList, StatusText } from '@/components/ui';
import { daysLeftLabel, KIND_LABELS } from '@/features/assessments/logic/labels';
import { daysUntil } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useAssessmentStore } from '@/stores/assessments';
import { useSubjectMap } from '@/stores/timetable';
import { assessmentTodos, type AssessmentTodo } from '../logic/widgets';
import { BigLine, PanelLink, WidgetPanel } from './WidgetPanel';

/** Assessments this close get the amber "soon" text. */
const SOON_DAYS = 2;
const LARGE_ROWS = 4;

/** Small: the next thing to do or sit. Large: the next four, overdue hand-ins first. */
export function AssessmentsWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const assessments = useAssessmentStore((s) => s.assessments);
  const subjects = useSubjectMap();
  const minute = Math.floor(now.getTime() / 60_000);
  const todos = useMemo(() => assessmentTodos(assessments, new Date(minute * 60_000)), [assessments, minute]);

  if (todos.length === 0) {
    return (
      <WidgetPanel title="Vurderinger" to="/vurderinger">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          Ingen prøver eller innleveringer foran deg.
        </p>
      </WidgetPanel>
    );
  }

  if (size === 'small') {
    const { assessment, overdue } = todos[0]!;
    const subject = subjects.get(assessment.subjectId);
    const days = daysUntil(assessment.date, now);
    return (
      <WidgetPanel title="Vurderinger" to={`/vurderinger/${assessment.id}`}>
        <BigLine
          value={overdue ? 'Ikke levert' : daysLeftLabel(assessment, now)}
          tone={overdue ? 'danger' : days <= SOON_DAYS ? 'warning' : 'default'}
          detail={
            <>
              <p className="line-clamp-2 font-semibold text-ink">{assessment.title}</p>
              <p className="truncate">{[subject?.name, KIND_LABELS[assessment.kind]].filter(Boolean).join(' · ')}</p>
            </>
          }
        />
      </WidgetPanel>
    );
  }

  return (
    <WidgetPanel
      title="Vurderinger"
      padding="none"
      footer={<PanelLink to="/vurderinger">Se alle vurderinger</PanelLink>}
    >
      <RowList className="border-t border-line">
        {todos.slice(0, LARGE_ROWS).map((todo) => (
          <AssessmentRow key={todo.assessment.id} todo={todo} now={now} subjects={subjects} />
        ))}
      </RowList>
    </WidgetPanel>
  );
}

function AssessmentRow({
  todo,
  now,
  subjects,
}: {
  todo: AssessmentTodo;
  now: Date;
  subjects: ReturnType<typeof useSubjectMap>;
}) {
  const { assessment, overdue } = todo;
  const subject = subjects.get(assessment.subjectId);
  const days = daysUntil(assessment.date, now);
  return (
    <ListRow
      to={`/vurderinger/${assessment.id}`}
      rail={subject?.color ?? 'neutral'}
      title={assessment.title}
      subtitle={[subject?.name, KIND_LABELS[assessment.kind]].filter(Boolean).join(' · ')}
      chevron={false}
      trailing={
        overdue ? (
          <StatusText tone="danger">Ikke levert</StatusText>
        ) : days <= SOON_DAYS ? (
          <StatusText tone="warning" icon={<Clock />}>
            <span className="sr-only">Snart: </span>
            {daysLeftLabel(assessment, now)}
          </StatusText>
        ) : (
          daysLeftLabel(assessment, now)
        )
      }
    />
  );
}
