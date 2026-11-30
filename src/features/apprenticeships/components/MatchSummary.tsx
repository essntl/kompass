import { CalendarClock, Check, MapPin, TriangleExclamationPoint, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/components/ui';
import type { ListingMatch, MatchNote } from '../logic/match';
import { MatchLabel, MatchReason } from './MatchLabel';

const KIND_ICON: Record<MatchNote['kind'], ReactNode> = {
  trade: <Wrench />,
  distance: <MapPin />,
  deadline: <CalendarClock />,
};

export interface MatchSummaryProps {
  match: ListingMatch;
  className?: string;
}

/**
 * The match on the detail page: the label and reason line, then one sentence each for the
 * trade, the distance and the deadline. A sentence that explains "delvis" or urgency gets
 * a warning icon, so the reason is clear without colour.
 */
export function MatchSummary({ match, className }: MatchSummaryProps) {
  return (
    <section aria-label="Hvor godt læreplassen passer for deg" className={cn('flex flex-col gap-2', className)}>
      <div className="flex flex-col gap-0.5">
        {match.label ? <MatchLabel match={match} className="text-body" /> : (
          <p className="text-body font-semibold text-ink-2">Utenfor utdanningsprogrammet ditt</p>
        )}
        <MatchReason match={match} />
      </div>
      <ul className="flex flex-col gap-1.5">
        {match.notes.map((note) => (
          <li key={note.kind} className="flex items-start gap-2 text-small text-ink-2">
            <span
              aria-hidden
              className={cn(
                'mt-0.5 inline-flex shrink-0 [&_svg]:size-4',
                note.tone === 'warn' ? 'text-accent-soft-ink' : note.tone === 'good' ? 'text-success-soft-ink' : 'text-ink-3',
              )}
            >
              {note.tone === 'warn' ? <TriangleExclamationPoint /> : note.tone === 'good' ? <Check /> : KIND_ICON[note.kind]}
            </span>
            <span>{note.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
