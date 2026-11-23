import type { Assessment, Subject } from '@shared/types';
import { CalendarCheck, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Card, cn, CompassRose, EmptyState, SubjectIcon } from '@/components/ui';
import { daysLeftLabel, KIND_LABELS, weekLabel, whenLabel } from '../logic/labels';

export interface NextAssessmentCardProps {
  assessment: Assessment | undefined;
  subject: Subject | undefined;
  now: Date;
  className?: string;
}

/** The hero of the page: one answer first ("om 7 dager"), then what it is. */
export function NextAssessmentCard({ assessment, subject, now, className }: NextAssessmentCardProps) {
  if (!assessment) {
    return (
      <Card className={className}>
        <EmptyState
          size="compact"
          icon={<CalendarCheck />}
          title="Ingen kommende vurderinger"
          description="Du har ingen prøver eller innleveringer på planen akkurat nå."
        />
      </Card>
    );
  }

  return (
    <Card
      as={Link}
      to={`/vurderinger/${assessment.id}`}
      tone="primary"
      padding="lg"
      interactive
      className={cn('relative isolate overflow-hidden', className)}
    >
      <CompassRose className="absolute -right-10 -bottom-14 -z-10 size-44 opacity-15" />
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* Names the week the same way the list below does ("Neste uke"). */}
          <p className="text-small font-semibold opacity-85">
            Neste vurdering, {weekLabel(assessment.date, now).toLocaleLowerCase('nb')}
          </p>
          <p className="mt-0.5 font-display text-display font-semibold tracking-tight">
            <time dateTime={assessment.date}>{daysLeftLabel(assessment, now)}</time>
          </p>
        </div>
        <ChevronRight aria-hidden className="mt-1 size-5 shrink-0 opacity-85" />
      </div>
      <div className="mt-4 flex items-center gap-3">
        {subject ? <SubjectIcon name={subject.name} color={subject.color} size="lg" /> : null}
        <div className="min-w-0">
          <p className="text-heading font-semibold">{assessment.title}</p>
          <p className="nums text-small opacity-90">
            {[subject?.name, KIND_LABELS[assessment.kind], whenLabel(assessment)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
    </Card>
  );
}
