import type { TripFit, TripPattern, TripPurpose } from '@shared/types';
import {
  CircleCheck,
  Clock,
  Footprints,
  History,
  Hourglass,
  Timer,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatCountdown, formatDuration, formatTime } from '@/lib/date';
import { formatDistance, transitLegs, tripMinutes } from '../lib/format';
import { LineBadge } from './LineBadge';

export interface TripHeroProps {
  purpose: TripPurpose;
  pattern: TripPattern;
  fit: TripFit;
  minutesEarly?: number;
  warning?: string;
  /** The class the trip is for (to_school/between). */
  eventTitle?: string;
  /** Shows the countdown and "Har gått" when the day is today. */
  now: Date | null;
  /** `primary` for the day's main trip, `default` for the others. */
  tone?: 'primary' | 'default';
  /** Small context line above the answer, e.g. "I dag · til skolen". */
  context?: string;
  /** Renders without its own card, for use as the top of a larger card. */
  bare?: boolean;
}

const LEAVE_LABEL: Record<TripPurpose, string> = {
  to_school: 'Gå hjemmefra kl.',
  between: 'Dra videre kl.',
  home: 'Dra hjem kl.',
};

/** The one big number of the page (`--text-hero`). */
const HERO_SIZE = 'text-hero';

type StateTone ='good' | 'heads-up' | 'bad' | 'quiet';

interface TripState {
  label: string;
  icon: LucideIcon;
  tone: StateTone;
}

/** The trip's state in words and an icon, so it never depends on colour alone. */
function tripState(fit: TripFit, purpose: TripPurpose, gone: boolean): TripState | null {
  if (gone) return { label: 'Avgangen har gått', icon: History, tone: 'quiet' };
  if (purpose === 'home') return null;
  switch (fit) {
    case 'in_window':
      return { label: 'Du rekker det', icon: CircleCheck, tone: 'good' };
    case 'early':
      return { label: 'God tid', icon: Hourglass, tone: 'good' };
    case 'tight':
      return { label: 'Litt knapt', icon: Timer, tone: 'heads-up' };
    case 'late':
      return { label: 'Du kommer for sent', icon: TriangleAlert, tone: 'bad' };
    default:
      return null;
  }
}

/*
 * State as text plus icon (identity v3). Only "tight" and "late" get a tinted block,
 * because they are the warnings; "good" is green text, "quiet" is grey text.
 */
const STATE_STYLE: Record<StateTone, string> = {
  good: 'text-success-soft-ink',
  'heads-up': 'rounded-sm bg-accent-soft px-2 text-accent-soft-ink',
  bad: 'rounded-sm bg-danger-soft px-2 text-danger-soft-ink',
  quiet: 'text-ink-2',
};

function arrivalLine(props: TripHeroProps): string {
  const arrive = formatTime(props.pattern.endTime);
  if (props.purpose === 'home') return `Du er hjemme ${arrive}`;
  const minutes = props.minutesEarly;
  const what = props.eventTitle ?? 'timen';
  if (minutes === undefined) return `Du er fremme ${arrive}`;
  if (minutes > 0) return `Du er fremme ${arrive} – ${minutes} min før ${what}`;
  if (minutes === 0) return `Du er fremme ${arrive} – akkurat når ${what} starter`;
  return `Du er fremme ${arrive} – ${Math.abs(minutes)} min etter at ${what} har startet`;
}

/** The answer to "when do I leave?": one big time, the state as text and icon above it. */
export function TripHero(props: TripHeroProps) {
  const { pattern, purpose, warning, now, fit, context, tone = 'primary', bare = false } = props;
  const primary = tone === 'primary';
  const leavesIn = now ? Date.parse(pattern.startTime) - now.getTime() : null;
  const gone = leavesIn !== null && leavesIn < -60_000;
  const legs = transitLegs(pattern);
  const state = tripState(fit, purpose, gone);
  const quiet = 'text-ink-2';
  const countdown =
    leavesIn !== null && !gone ? (leavesIn < 60_000 ? 'Gå nå' : `Gå ${formatCountdown(leavesIn)}`) : null;

  return (
    <Wrapper bare={bare}>
      <div>
        {context || state || countdown ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {state ? (
              <span
                className={cn(
                  'inline-flex h-6 items-center gap-1.5 text-small font-semibold',
                  STATE_STYLE[state.tone],
                )}
              >
                <state.icon aria-hidden className="size-4 shrink-0" />
                {state.label}
              </span>
            ) : null}
            {countdown ? (
              <span className="text-small font-semibold text-primary tabular-nums">
                {state ? <span aria-hidden className="text-ink-3">· </span> : null}
                {countdown}
              </span>
            ) : null}
            {context ? (
              <span className={cn('text-small', quiet)}>
                {countdown ? <span aria-hidden>· </span> : null}
                {context}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="mt-3 tracking-tight">
          <span className="block text-small font-semibold tracking-normal text-ink-2">
            {LEAVE_LABEL[purpose]}
          </span>
          <span
            className={cn(
              'block font-bold text-ink tabular-nums',
              primary ? HERO_SIZE : 'text-display',
              gone && 'line-through decoration-2 opacity-70',
            )}
          >
            {formatTime(pattern.startTime)}
          </span>
        </p>
        <p className="mt-1 text-body text-ink">
          <span className="tabular-nums">{arrivalLine(props)}</span>
        </p>

        <ul className={cn('mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-small', quiet)}>
          <li className="inline-flex items-center gap-1.5">
            <Clock aria-hidden className="size-4" />
            <span className="tabular-nums">{formatDuration(tripMinutes(pattern))}</span>
          </li>
          {pattern.walkDistance > 0 ? (
            <li className="inline-flex items-center gap-1.5">
              <Footprints aria-hidden className="size-4" />
              <span className="tabular-nums">Gå {formatDistance(pattern.walkDistance)}</span>
            </li>
          ) : null}
          {legs.length > 0 ? (
            <li className="inline-flex flex-wrap items-center gap-1">
              {legs.map((leg, index) => (
                <LineBadge key={index} leg={leg} size="sm" />
              ))}
            </li>
          ) : null}
        </ul>

        {warning ? (
          <p
            role={fit === 'late' ? 'alert' : undefined}
            className="mt-4 flex items-start gap-2 rounded-md bg-accent-soft p-3 text-small font-medium text-accent-soft-ink"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{warning}</span>
          </p>
        ) : null}
      </div>
    </Wrapper>
  );
}

function Wrapper({ bare, children }: { bare: boolean; children: ReactNode }) {
  return bare ? <div className="p-5">{children}</div> : <Card padding="lg">{children}</Card>;
}
