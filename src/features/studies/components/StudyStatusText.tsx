import { CalendarClock, CircleCheck, CircleDashed, CircleMinus, Info, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/components/ui';
import type { StudyAssessment, StudyStatus } from '../logic/status';

/** Colour, icon shape and word all differ per status, so none of them is the only signal. */
const STYLES: Record<StudyStatus, { text: string; icon: ReactNode }> = {
  innenfor: { text: 'text-success-soft-ink', icon: <CircleCheck /> },
  naert: { text: 'text-accent-soft-ink', icon: <CircleDashed /> },
  utenfor: { text: 'text-ink-2', icon: <CircleMinus /> },
  ukjent: { text: 'text-ink-2', icon: <Info /> },
  // A later step on the student's own path: calm, not a warning and not a dead end.
  senere: { text: 'text-info-soft-ink', icon: <CalendarClock /> },
};

export function statusIcon(assessment: StudyAssessment): ReactNode {
  return !assessment.requirement.met && !assessment.requirement.later ? <Lock /> : STYLES[assessment.status].icon;
}

export function statusTextClass(status: StudyStatus): string {
  return STYLES[status].text;
}

export interface StudyStatusTextProps {
  assessment: StudyAssessment;
  /** `sm` for rows and cards, `lg` for the detail page. */
  size?: 'sm' | 'lg';
  /** Hide the detail line ("0,6 over grensen"). */
  compact?: boolean;
  /** `span` inside links and other phrasing content (e.g. `ListRow` meta). */
  as?: 'p' | 'span';
  className?: string;
}

/**
 * "Innenfor · 0,6 over grensen" with an icon. A different path shows a lock and the reason;
 * a later step shows "Senere · Etter Vg2" with a calendar icon.
 */
export function StudyStatusText({ assessment, size = 'sm', compact, as: Tag = 'p', className }: StudyStatusTextProps) {
  const style = STYLES[assessment.status];
  return (
    <Tag
      className={cn(
        'flex min-w-0 items-start gap-1.5',
        size === 'lg' ? 'text-body' : 'text-small',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'inline-flex shrink-0',
          style.text,
          size === 'lg' ? 'mt-0.5 [&_svg]:size-5' : 'mt-0.5 [&_svg]:size-4',
        )}
      >
        {statusIcon(assessment)}
      </span>
      <span className="min-w-0">
        <span className={cn('font-bold', style.text)}>{assessment.label}</span>
        {compact ? null : (
          <>
            {/* A drawn dot, hidden from assistive tech; the hidden comma reads as a pause. */}
            <span aria-hidden className="mx-1.5 inline-block size-1 rounded-full bg-ink-3 align-middle" />
            <span className="sr-only">, </span>
            <span className="text-ink-2">{assessment.detail}</span>
          </>
        )}
      </span>
    </Tag>
  );
}
