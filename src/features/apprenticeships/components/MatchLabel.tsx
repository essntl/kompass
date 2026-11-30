import { CircleCheck, CircleDashed } from 'lucide-react';
import { cn } from '@/components/ui';
import type { ListingMatch } from '../logic/match';

export interface MatchLabelProps {
  match: ListingMatch;
  className?: string;
}

/**
 * "Passer for deg" (check, emerald) or "Passer delvis" (dashed circle, ink). The icon and
 * the words carry the status; colour only supports it. Nothing for listings off the path.
 */
export function MatchLabel({ match, className }: MatchLabelProps) {
  if (!match.label) return null;
  const strong = match.level === 'strong';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-small font-semibold',
        strong ? 'text-success-soft-ink' : 'text-ink-2',
        className,
      )}
    >
      {strong ? (
        <CircleCheck aria-hidden className="size-4 shrink-0" />
      ) : (
        <CircleDashed aria-hidden className="size-4 shrink-0" />
      )}
      {match.label}
    </span>
  );
}

export interface MatchReasonProps {
  match: ListingMatch;
  className?: string;
}

/**
 * The dot between two parts of a line. It is drawn, not typed, and hidden from assistive
 * technology; a visually hidden comma gives screen readers (and copied text) the pause, so
 * the line reads "Industrimekaniker, 6 km hjemmefra, frist om 12 dager".
 */
export function Separator() {
  return (
    <>
      <span aria-hidden className="mx-1.5 inline-block size-1 rounded-full bg-ink-3 align-middle" />
      <span className="sr-only">, </span>
    </>
  );
}

/**
 * "Industrimekaniker · 6 km hjemmefra · frist om 12 dager". A deadline within a week or
 * passed is set in the warning colour and bold, so it reads as urgent without the colour.
 */
export function MatchReason({ match, className }: MatchReasonProps) {
  const { trade, distance, deadline } = match.reasonParts;
  const urgent = match.deadline !== 'ok';
  return (
    <span className={cn('nums text-small text-ink-2', className)}>
      <span className="font-medium text-ink">{trade}</span>
      {distance ? (
        <>
          <Separator />
          {distance}
        </>
      ) : null}
      <Separator />
      <span
        className={cn(
          urgent && 'font-semibold',
          match.deadline === 'soon' && 'text-accent-soft-ink',
          match.deadline === 'passed' && 'text-danger-soft-ink',
        )}
      >
        {deadline}
      </span>
    </span>
  );
}
