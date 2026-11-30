import { Ban, ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { Collapse, cn } from '@/components/ui';
import { formatDuration, formatTime } from '@/lib/date';
import { departureLabel, formatChanges, type Departure } from '../lib/departures';
import { transitLegs } from '../lib/format';
import { LegTime } from './LegTime';
import { LineBadge } from './LineBadge';
import { TripTimeline } from './TripTimeline';

export interface DepartureRowProps {
  departure: Departure;
  /** The departure the card leads with. */
  lead: boolean;
  open: boolean;
  onToggle: () => void;
  fromName: string;
  toName: string;
}

/**
 * One departure: leaves (with the delay), lines, arrives, duration and changes. Tap to see
 * the legs. A cancelled departure stays in the list, struck through and labelled.
 */
export function DepartureRow({ departure, lead, open, onToggle, fromName, toName }: DepartureRowProps) {
  const panelId = useId();
  const legs = transitLegs(departure.pattern);
  const { cancelled } = departure;
  const facts = [formatDuration(departure.minutes), formatChanges(departure.changes)];

  return (
    <div className={cn(lead && !open && 'bg-primary-soft/40')}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        // One clean sentence instead of the visual pieces (times, badges, separators).
        aria-label={departureLabel(departure, { lead })}
        onClick={onToggle}
        className={cn(
          'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left',
          'transition-[background-color] duration-150 ease-out hover:bg-surface-hover active:bg-surface-2',
          'focus-visible:-outline-offset-2',
        )}
      >
        <span className={cn('w-13 shrink-0 self-start', cancelled && 'opacity-70')}>
          {cancelled ? (
            <s className="block text-right text-body font-semibold text-ink-2 tabular-nums">
              <span className="sr-only">Innstilt avgang </span>
              {formatTime(departure.aimedStart)}
            </s>
          ) : (
            <LegTime aimed={departure.aimedStart} expected={departure.start} strong />
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-1">
            {legs.length > 0 ? (
              legs.map((leg, index) => <LineBadge key={index} leg={leg} size="sm" />)
            ) : (
              <span className="text-small font-semibold text-ink">Gå</span>
            )}
            {lead && !cancelled ? (
              <span className="ml-1 text-caption font-semibold text-primary-soft-ink">Forslag</span>
            ) : null}
          </span>
          {cancelled ? (
            <span className="inline-flex items-center gap-1 text-small font-semibold text-danger-soft-ink">
              <Ban aria-hidden className="size-4 shrink-0" />
              Innstilt
            </span>
          ) : (
            <span className="text-small text-ink-2 tabular-nums">
              <span aria-hidden>→ </span>
              <span className="font-semibold text-ink">{formatTime(departure.end)}</span>
              {facts.map((fact) => (
                <span key={fact}>
                  <span aria-hidden> · </span>
                  {fact}
                </span>
              ))}
            </span>
          )}
        </span>

        <ChevronDown
          aria-hidden
          className={cn('size-5 shrink-0 text-ink-3 transition-transform duration-200 ease-out', open && 'rotate-180')}
        />
      </button>
      <Collapse id={panelId} open={open}>
        <div className="px-3 pt-1 pb-4">
          <TripTimeline pattern={departure.pattern} fromName={fromName} toName={toName} entrance />
        </div>
      </Collapse>
    </div>
  );
}
