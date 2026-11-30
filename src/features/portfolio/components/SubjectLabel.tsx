import type { Subject } from '@shared/types';
import { cn, SubjectIcon } from '@/components/ui';

export interface SubjectLabelProps {
  subject: Subject;
  className?: string;
}

/** The subject's colour rail with its name, the same mark the subject has in the timetable. */
export function SubjectLabel({ subject, className }: SubjectLabelProps) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2 text-small text-ink-2', className)}>
      <SubjectIcon name={subject.name} color={subject.color} size="sm" />
      <span className="min-w-0 truncate">{subject.name}</span>
    </span>
  );
}
