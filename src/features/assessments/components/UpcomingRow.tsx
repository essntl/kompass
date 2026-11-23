import type { Assessment, Subject } from '@shared/types';
import { Clock } from 'lucide-react';
import { Link } from 'react-router';
import { Badge, cn, SubjectIcon } from '@/components/ui';
import { daysUntil } from '@/lib/date';
import { daysLeftLabel, KIND_LABELS, whenLabel } from '../logic/labels';
import { assessmentStatus, isHandIn } from '../logic/status';
import { ROW_INTERACTIVE } from './RowGroup';
import { StatusBadge } from './StatusBadge';
import { SubmitToggle } from './SubmitToggle';

/** Days ahead that get the yellow "soon" badge; everything later stays plain text. */
const SOON_DAYS = 7;

export interface UpcomingRowProps {
  assessment: Assessment;
  subject: Subject;
  now: Date;
}

/**
 * An assessment without a result, as a row in a grouped list. The title is a link
 * stretched over the row; the hand-in button sits above it, so the row holds two
 * separate targets instead of a button nested in a link.
 */
export function UpcomingRow({ assessment, subject, now }: UpcomingRowProps) {
  const status = assessmentStatus(assessment, now);
  const days = daysUntil(assessment.date, now);
  const future = status === 'upcoming' || (status === 'submitted' && days >= 0);
  const handIn = isHandIn(assessment);
  const soon = future && days <= SOON_DAYS;
  const showStatus = status !== 'upcoming' || handIn;

  return (
    <div className={cn('relative flex items-start gap-3 px-4 py-3.5', ROW_INTERACTIVE)}>
      <SubjectIcon name={subject.name} color={subject.color} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <h3 className="min-w-0 flex-1 font-semibold text-ink">
            <Link
              to={`/vurderinger/${assessment.id}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-solid focus-visible:after:outline-(color:--focus-ring)"
            >
              {assessment.title}
            </Link>
          </h3>
          {future ? (
            soon ? (
              <Badge tone="accent" icon={<Clock />} className="mt-px">
                <span className="sr-only">Snart: </span>
                {daysLeftLabel(assessment, now)}
              </Badge>
            ) : (
              <span className="nums shrink-0 text-small text-ink-2">{daysLeftLabel(assessment, now)}</span>
            )
          ) : null}
        </div>
        <p className="text-small text-ink-2">
          {subject.name} · {KIND_LABELS[assessment.kind]}
        </p>
        <p className="nums text-small text-ink-2">
          <time dateTime={assessment.date}>{whenLabel(assessment)}</time>
        </p>

        {showStatus ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <StatusBadge status={status} handIn={handIn} />
            {handIn ? <SubmitToggle assessment={assessment} className="relative z-10" /> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
