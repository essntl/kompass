import type { WidgetSize } from '@shared/types';
import { GraduationCap } from 'lucide-react';
import { useMemo } from 'react';
import { Badge, ListRow, RowList } from '@/components/ui';
import { buildSchoolYear, buildSeedExams, type ExamItem } from '@/data/seed/school';
import { formatDayShort, formatDaysUntil, toISODate } from '@/lib/date';
import { formatDateRange } from '../logic/format';
import { useNow } from '@/lib/timetable';
import { useSubjectMap } from '@/stores/timetable';
import { upcomingExams } from '../logic/widgets';
import { BigLine, WidgetPanel } from './WidgetPanel';

const LARGE_ROWS = 4;

function useExams(now: Date) {
  const today = toISODate(now);
  return useMemo(() => {
    const at = new Date(`${today}T12:00`);
    const exams = upcomingExams(buildSeedExams(at), at);
    const periods = buildSchoolYear(at).items.filter((item) => item.kind === 'exam');
    return { exams, periods };
  }, [today]);
}

function whenText(exam: ExamItem): string {
  return exam.start && exam.end ? `${formatDayShort(exam.date)}, ${exam.start}–${exam.end}` : formatDayShort(exam.date);
}

/**
 * Heldagsprøver and the exams a Vg1 student can be drawn for (demo data).
 * Small: the next one. Large: the list, with the exam period under it.
 */
export function ExamsWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const { exams, periods } = useExams(now);
  const subjects = useSubjectMap();

  if (exams.length === 0) {
    return (
      <WidgetPanel title="Eksamen">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <GraduationCap aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          Ingen flere prøver eller eksamener dette skoleåret.
        </p>
      </WidgetPanel>
    );
  }

  if (size === 'small') {
    const next = exams[0]!;
    return (
      <WidgetPanel title="Eksamen">
        <BigLine
          value={formatDaysUntil(next.date, now)}
          detail={
            <>
              <p className="line-clamp-2 font-semibold text-ink">{next.title}</p>
              <p className="truncate nums">{whenText(next)}</p>
              {next.status === 'possible' ? <p className="mt-1">Du kan bli trukket ut.</p> : null}
            </>
          }
        />
      </WidgetPanel>
    );
  }

  return (
    <WidgetPanel
      title="Eksamen"
      padding="none"
      footer={
        periods.length > 0 ? (
          <dl className="flex flex-col gap-1 px-4 py-3 text-small">
            {periods.map((period) => (
              <div key={period.id} className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-ink-2">{period.title}</dt>
                <dd className="nums font-semibold text-ink">
                  {formatDateRange(period.start, period.end)}
                </dd>
              </div>
            ))}
          </dl>
        ) : undefined
      }
    >
      <RowList className="border-t border-line">
        {exams.slice(0, LARGE_ROWS).map((exam) => {
          const subject = subjects.get(exam.subjectId);
          return (
            <ListRow
              key={exam.id}
              rail={subject?.color ?? 'neutral'}
              title={exam.title}
              subtitle={whenText(exam)}
              meta={
                exam.status === 'possible' ? (
                  <Badge tone="neutral">Mulig, du kan bli trukket ut</Badge>
                ) : undefined
              }
              trailing={formatDaysUntil(exam.date, now)}
            />
          );
        })}
      </RowList>
    </WidgetPanel>
  );
}
