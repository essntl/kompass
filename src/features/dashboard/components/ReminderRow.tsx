import type { Reminder, ReminderKind } from '@shared/types';
import {
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Hourglass,
  MessageCircle,
  UserX,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/components/ui';
import { isUrgent, reminderWhen } from '../logic/reminders';

/*
 * Each kind is a small line icon in ink-3 plus its name in text for screen readers. No
 * coloured tiles (identity v3): the title and the time carry the row, and colour only
 * appears when something is urgent.
 */
export const REMINDER_KIND: Record<ReminderKind, { icon: ReactNode; label: string }> = {
  message: { icon: <MessageCircle />, label: 'Melding' },
  deadline: { icon: <Hourglass />, label: 'Frist' },
  event: { icon: <CalendarDays />, label: 'Avtale' },
  absence: { icon: <UserX />, label: 'Fravær' },
  assessment: { icon: <ClipboardCheck />, label: 'Vurdering' },
};

export interface ReminderRowProps {
  reminder: Reminder;
  now: Date;
  /** Clamp the detail line to one line (lists) or let it show two (the single-reminder card). */
  detailLines?: 1 | 2;
  onNavigate?: () => void;
  /** Narrow cells (a small widget on a phone): no kind icon or chevron, so the text gets the width. */
  compact?: boolean;
  className?: string;
}

/** One reminder as a link row: kind icon, title, detail, and when (amber when urgent). */
export function ReminderRow({ reminder, now, detailLines = 1, onNavigate, compact, className }: ReminderRowProps) {
  const kind = REMINDER_KIND[reminder.kind];
  const when = reminderWhen(reminder, now);
  const urgent = isUrgent(reminder, now);

  return (
    <Link
      to={reminder.href}
      onClick={onNavigate}
      className={cn(
        'relative flex min-h-14 items-start gap-3 px-4 py-3 text-left',
        'transition-[background-color] duration-150 ease-out hover:bg-surface-hover active:bg-surface-2',
        'focus-visible:-outline-offset-2',
        className,
      )}
    >
      {compact ? null : (
        <span aria-hidden className="mt-0.5 shrink-0 text-ink-3 [&_svg]:size-5">
          {kind.icon}
        </span>
      )}
      {/* The time sits under the title, not beside it, so the title gets the row's width. */}
      <span className="min-w-0 flex-1">
        <span className="sr-only">{kind.label}: </span>
        <span className={cn('font-semibold text-ink', compact ? 'line-clamp-3 wrap-break-word' : 'line-clamp-2')}>
          {reminder.title}
        </span>
        {reminder.detail ? (
          <span className={cn('block text-small text-ink-2', detailLines === 1 ? 'truncate' : 'line-clamp-2')}>
            {reminder.detail}
          </span>
        ) : null}
        {when ? (
          urgent ? (
            <span className="nums mt-1 flex items-center gap-1 text-small font-semibold text-accent-soft-ink">
              <Clock aria-hidden className="size-3.5 shrink-0" />
              <span className="sr-only">Snart: </span>
              {when}
            </span>
          ) : (
            <span className="mt-0.5 block text-small text-ink-2 nums">{when}</span>
          )
        ) : null}
      </span>
      {compact ? null : <ChevronRight aria-hidden className="-mr-1 mt-0.5 size-5 shrink-0 text-ink-3" />}
    </Link>
  );
}
