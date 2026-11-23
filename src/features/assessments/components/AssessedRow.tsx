import type { Assessment, Subject } from '@shared/types';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn, SubjectIcon } from '@/components/ui';
import { formatDayShort } from '@/lib/date';
import { KIND_LABELS } from '../logic/labels';
import { GradeTile } from './GradeTile';
import { ROW_INTERACTIVE } from './RowGroup';

export interface AssessedRowProps {
  assessment: Assessment;
  subject: Subject;
}

/** An assessed item as a plain row: what it was on the left, the grade right-aligned. */
export function AssessedRow({ assessment, subject }: AssessedRowProps) {
  const result = assessment.result;
  return (
    <Link
      to={`/vurderinger/${assessment.id}`}
      className={cn('flex min-h-16 items-center gap-3 px-4 py-3.5 focus-visible:-outline-offset-2', ROW_INTERACTIVE)}
    >
      <SubjectIcon name={subject.name} color={subject.color} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{assessment.title}</span>
        <span className="block text-small text-ink-2">
          {subject.name} · {KIND_LABELS[assessment.kind]}
        </span>
        {result ? (
          <span className="nums block text-small text-ink-2">
            Vurdert <time dateTime={result.assessedAt}>{formatDayShort(result.assessedAt)}</time>
          </span>
        ) : null}
      </span>
      <GradeTile grade={result?.grade} />
      <ChevronRight aria-hidden className="-mr-1 size-5 shrink-0 text-ink-3" />
    </Link>
  );
}
