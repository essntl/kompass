import { CalendarClock, CalendarX, Hourglass } from 'lucide-react';
import type { ISODate } from '@shared/types';
import { Badge, cn } from '@/components/ui';
import { formatDayShort } from '@/lib/date';
import { deadlineStatus } from '../logic/deadline';

export interface DeadlineBadgeProps {
  deadline: ISODate;
  /** Includes the date ("Frist fre. 20. nov. · om 4 dager"). Default true. */
  withDate?: boolean;
  now?: Date;
  className?: string;
}

/**
 * The deadline with its distance. Urgent (≤7 days) is a yellow badge with an hourglass, passed
 * is red with a crossed calendar, anything later is quiet text – the icon and the wording
 * carry it, not only the colour.
 */
export function DeadlineBadge({ deadline, withDate = true, now, className }: DeadlineBadgeProps) {
  const status = deadlineStatus(deadline, now);
  if (status.tone === 'expired') {
    return (
      <Badge tone="danger" icon={<CalendarX />} className={className}>
        {status.relative}
      </Badge>
    );
  }
  const text = (
    <span className="nums">
      {withDate ? (
        <>
          Frist <time dateTime={deadline}>{formatDayShort(deadline)}</time> · {status.relative}
        </>
      ) : (
        <>Frist {status.relative}</>
      )}
    </span>
  );
  if (status.tone === 'urgent') {
    return (
      <Badge tone="accent" icon={<Hourglass />} className={className}>
        <span className="sr-only">Snart: </span>
        {text}
      </Badge>
    );
  }
  // A deadline that is not close stays plain text, so the urgent ones stand out.
  return (
    <span className={cn('inline-flex items-center gap-1 text-small text-ink-2', className)}>
      <CalendarClock aria-hidden className="size-3.5 shrink-0" />
      {text}
    </span>
  );
}
