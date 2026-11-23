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
import { Card, CompassRose } from '@/components/ui';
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
}

const LEAVE_LABEL: Record<TripPurpose, string> = {
  to_school: 'Gå hjemmefra kl.',
  between: 'Dra videre kl.',
  home: 'Dra hjem kl.',
};

/**
 * The hero font size (`--text-hero`). The hero colours are `hero-fill` and `hero-ink`.
 */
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

/** State pill colours: on the emerald hero they stay tonal, on a white card they use status tokens. */
const STATE_ON_PRIMARY: Record<StateTone, string> = {
  good: 'bg-hero-ink text-hero-fill',
  'heads-up': 'bg-accent text-accent-ink',
  bad: 'bg-danger-soft text-danger-soft-ink',
  quiet: 'bg-hero-ink/15 text-hero-ink',
};
const STATE_ON_SURFACE: Record<StateTone, string> = {
  good: 'bg-success-soft text-success-soft-ink',
  'heads-up': 'bg-accent-soft text-accent-soft-ink',
  bad: 'bg-danger-soft text-danger-soft-ink',
  quiet: 'bg-surface-2 text-ink-2',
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

/** The answer to "when do I leave?": one big time in the display font, the state beside it. */
export function TripHero(props: TripHeroProps) {
  const { pattern, purpose, warning, now, fit, context, tone = 'primary' } = props;
  const primary = tone === 'primary';
  const leavesIn = now ? Date.parse(pattern.startTime) - now.getTime() : null;
  const gone = leavesIn !== null && leavesIn < -60_000;
  const legs = transitLegs(pattern);
  const state = tripState(fit, purpose, gone);
  const quiet = primary ? 'text-hero-ink/85' : 'text-ink-2';
  const countdown =
    leavesIn !== null && !gone ? (leavesIn < 60_000 ? 'Gå nå' : `Gå ${formatCountdown(leavesIn)}`) : null;

  return (
    <Card tone={primary ? 'primary' : 'default'} padding="lg" className="relative overflow-hidden">
      {primary ? (
        <CompassRose className="absolute -top-10 -right-12 size-52 text-hero-ink opacity-10" />
      ) : null}
      <div className="relative">
        {context || state || countdown ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {state ? (
              <span
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-small font-semibold',
                  (primary ? STATE_ON_PRIMARY : STATE_ON_SURFACE)[state.tone],
                )}
              >
                <state.icon aria-hidden className="size-4 shrink-0" />
                {state.label}
              </span>
            ) : null}
            {countdown ? <span className="text-small font-semibold tabular-nums">{countdown}</span> : null}
            {context ? (
              <span className={cn('text-small', quiet)}>
                {countdown ? <span aria-hidden>· </span> : null}
                {context}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="mt-3 font-display tracking-tight">
          <span className={cn('block text-heading font-semibold', primary ? 'text-hero-ink' : 'text-ink')}>
            {LEAVE_LABEL[purpose]}
          </span>
          <span
            className={cn(
              'block font-semibold tabular-nums',
              primary ? HERO_SIZE : 'text-display',
              gone && 'line-through decoration-2 opacity-70',
            )}
          >
            {formatTime(pattern.startTime)}
          </span>
        </p>
        <p className={cn('mt-1 text-body', primary ? 'text-hero-ink' : 'text-ink')}>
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
            className="mt-4 flex items-start gap-2 rounded-md bg-accent-soft px-3 py-2.5 text-small font-medium text-accent-soft-ink"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>{warning}</span>
          </p>
        ) : null}
      </div>
    </Card>
  );
}
