import type { Assessment, Subject } from '@shared/types';
import { CalendarCheck, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Card, EmptyState, SubjectRail } from '@/components/ui';
import { daysLeftLabel, KIND_LABELS, weekLabel, whenLabel } from '../logic/labels';

export interface NextAssessmentCardProps {
  assessment: Assessment | undefined;
  subject: Subject | undefined;
  now: Date;
  className?: string;
}

/** The page's first card: one answer first ("om 7 dager") in large type, then what it is. */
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
      padding="lg"
      interactive
      className={className}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* Names the week the same way the list below does ("Neste uke"). */}
          <p className="text-small font-semibold text-ink-2">
            Neste vurdering, {weekLabel(assessment.date, now).toLocaleLowerCase('nb')}
          </p>
          <p className="nums mt-0.5 text-display font-bold tracking-tight">
            <time dateTime={assessment.date}>{daysLeftLabel(assessment, now)}</time>
          </p>
        </div>
        <ChevronRight aria-hidden className="mt-1 size-5 shrink-0 text-ink-3" />
      </div>
      <div className="mt-4 flex gap-3 border-t border-line pt-4">
        {subject ? <SubjectRail color={subject.color} /> : null}
        <div className="min-w-0">
          <p className="text-heading font-bold tracking-tight">{assessment.title}</p>
          <p className="nums text-small text-ink-2">
            {[subject?.name, KIND_LABELS[assessment.kind], whenLabel(assessment)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
    </Card>
  );
}
