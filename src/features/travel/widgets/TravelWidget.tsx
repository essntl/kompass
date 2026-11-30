import type { PlannedTrip, TripPattern, WidgetSize } from '@shared/types';
import { ArrowRight, CalendarClock, CalendarOff, House, RotateCw, SearchX, TriangleAlert, WifiOff } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, ButtonLink, Panel, Skeleton, Spinner, StatusText, cn } from '@/components/ui';
import { daysUntil, formatCountdown, formatDayShort, formatDuration, formatTime, formatWeekday, todayISO } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useSettingsStore } from '@/stores/settings';
import { useTimetableStore } from '@/stores/timetable';
import { useTravelStore } from '@/stores/travel';
import { LineBadge } from '../components/LineBadge';
import { defaultTravelDay, travelDays } from '../lib/days';
import {
  buildDepartureBoard,
  departureLabel,
  formatChanges,
  leadNoticeText,
  type Departure,
} from '../lib/departures';
import { transitLegs } from '../lib/format';
import { arrangeTrips } from '../lib/leadTrip';
import { destinationLabel } from '../lib/destination';
import { describeLeaveShift } from '../lib/leaveTime';
import { tripsInOrder } from '../lib/planDay';
import { PLACES_ANCHOR } from '../settings/PlacesSection';
import { useDailyPlanDetails, type DailyPlanDetails } from '../useDailyPlan';

export interface TravelWidgetProps {
  size: WidgetSize;
}

/** "I morgen", "Torsdag", "Man. 30. nov." – which day the widget plans for. */
function dayName(date: string, now: Date): string {
  const days = daysUntil(date, now);
  const label = days === 1 ? 'i morgen' : days <= 6 ? formatWeekday(date) : formatDayShort(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Home-screen widget for travel. Before school: "Gå hjemmefra kl. …". After the last class
 * (or the overridden leave time): "Neste avgang hjem" with the next departures, where the
 * trip goes and any one-day choice. Small shows the answer; large adds the departures.
 */
export function TravelWidget({ size }: TravelWidgetProps) {
  const now = useNow(30_000);
  const events = useTimetableStore((s) => s.events);
  const todayKey = todayISO();
  const todayLeave = useTravelStore((s) => s.overrides[todayKey]?.leaveSchoolAt ?? null);
  const days = useMemo(() => travelDays(events, new Date()), [events, todayKey]);
  const date = defaultTravelDay(days, events, now, todayLeave);
  const isToday = date === todayKey;
  const details = useDailyPlanDetails(date);
  const { plan } = details;

  const arrangement = plan.status === 'ready' ? arrangeTrips(tripsInOrder(plan), isToday ? now : null) : null;
  const lead = arrangement?.lead ?? null;
  const goingHome = lead?.purpose === 'home';
  const destination = details.destination.place;
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const toDefault = !destination || destination.id === defaultPlaceId;

  const title = goingHome ? (toDefault ? 'Neste avgang hjem' : `Neste avgang til ${destination?.name ?? 'hjem'}`) : 'Reise';
  const link = isToday ? '/reise' : `/reise?dag=${date}`;

  return (
    <Panel
      data-widget="travel"
      data-size={size}
      title={title}
      aria-busy={plan.status === 'loading' || plan.refreshing}
      meta={
        <>
          {plan.refreshing ? <Spinner size="sm" label="Oppdaterer reisen" className="text-ink-2" /> : null}
          {isToday ? null : <span className="font-semibold text-ink-2">{dayName(date, now)}</span>}
        </>
      }
      footer={
        plan.status === 'missing_address' ? undefined : (
          <Link
            to={link}
            className="flex min-h-12 items-center justify-between gap-2 px-4 text-small font-semibold text-primary transition-[background-color] duration-150 hover:bg-surface-hover focus-visible:-outline-offset-2"
          >
            {goingHome ? 'Se alle avganger' : 'Se hele reisen'}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )
      }
    >
      <Body size={size} details={details} lead={lead} now={now} isToday={isToday} />
    </Panel>
  );
}

function Body({
  size,
  details,
  lead,
  now,
  isToday,
}: {
  size: WidgetSize;
  details: DailyPlanDetails;
  lead: PlannedTrip | null;
  now: Date;
  isToday: boolean;
}) {
  const { plan } = details;
  switch (plan.status) {
    case 'loading':
      return <WidgetSkeleton size={size} />;
    case 'missing_address':
      return (
        <Notice icon={<House />} title="Vi mangler en adresse">
          <p>Legg inn hvor du bor, så regner vi ut når du må dra.</p>
          <ButtonLink to={`/innstillinger#${PLACES_ANCHOR}`} variant="secondary" size="sm" className="mt-3">
            Legg inn adresse
          </ButtonLink>
        </Notice>
      );
    case 'no_classes':
      return (
        <Notice icon={<CalendarOff />} title="Ingen timer å rekke">
          <p>Du har ingen timer de neste ukene, så det er ingen reise å planlegge.</p>
        </Notice>
      );
    case 'error':
      return (
        <Notice icon={<WifiOff />} title="Fikk ikke hentet reisen" tone="danger">
          <p>{plan.error?.message ?? 'Sjekk nettet og prøv igjen.'}</p>
          <Button variant="secondary" size="sm" icon={<RotateCw />} onClick={plan.refresh} className="mt-3">
            Prøv igjen
          </Button>
        </Notice>
      );
    case 'ready':
      break;
  }

  if (!lead) {
    return (
      <Notice icon={<House />} title={isToday ? 'Skoledagen er over' : 'Ingen reise trengs'}>
        <p>{isToday ? 'Alle reisene i dag har gått.' : 'Timene denne dagen er der du bor.'}</p>
      </Notice>
    );
  }
  if (lead.purpose === 'home') {
    return <HomeBody size={size} trip={lead} details={details} now={isToday ? now : null} />;
  }
  return <MorningBody size={size} trip={lead} now={isToday ? now : null} />;
}

// ---------------------------------------------------------------- before school

function MorningBody({ size, trip, now }: { size: WidgetSize; trip: PlannedTrip; now: Date | null }) {
  const pattern = trip.pattern;
  if (!pattern) {
    return (
      <StatusText tone="warning" emphasis>
        {trip.warning ?? 'Vi fant ingen reise som passer før timen.'}
      </StatusText>
    );
  }
  const leavesIn = now ? Date.parse(pattern.startTime) - now.getTime() : null;
  return (
    <div>
      <BigTime
        label={trip.purpose === 'to_school' ? 'Gå hjemmefra kl.' : 'Dra videre kl.'}
        time={pattern.startTime}
        countdown={leavesIn !== null && leavesIn > 0 ? formatCountdown(leavesIn) : null}
        size={size}
      />
      <Summary pattern={pattern} />
      {trip.fit !== 'in_window' && trip.warning ? (
        <StatusText tone="warning" emphasis className="mt-3">
          {trip.warning}
        </StatusText>
      ) : null}
      {size === 'large' ? <Lines pattern={pattern} /> : null}
    </div>
  );
}

// ---------------------------------------------------------------- after school

function HomeBody({
  size,
  trip,
  details,
  now,
}: {
  size: WidgetSize;
  trip: PlannedTrip;
  details: DailyPlanDetails;
  now: Date | null;
}) {
  const patterns = [trip.pattern, ...trip.alternatives].filter((p): p is TripPattern => p !== null);
  const board = buildDepartureBoard(patterns, { now, limit: size === 'large' ? 4 : 3 });
  const first = board.lead;
  const { destination, leaveSchoolAt, lastClassEnd } = details;
  const shift = lastClassEnd ? describeLeaveShift(lastClassEnd, leaveSchoolAt ?? undefined) : null;
  const override = destination.source === 'override' && destination.place;

  if (!first) {
    return (
      <Notice icon={<SearchX />} title="Fant ingen avganger">
        <p>{board.notice ? leadNoticeText(board.notice) : (trip.warning ?? 'Prøv igjen om litt.')}</p>
      </Notice>
    );
  }

  const leavesIn = now ? Date.parse(first.start) - now.getTime() : null;
  const next = board.departures.filter((d) => d.id !== first.id && !d.cancelled).slice(0, size === 'large' ? 3 : 2);

  return (
    <div>
      <BigTime
        label="Dra kl."
        time={first.start}
        countdown={leavesIn !== null && leavesIn > 0 ? formatCountdown(leavesIn) : null}
        delay={first.delay}
        size={size}
      />
      <p className="mt-1 text-small text-ink-2 tabular-nums">
        Fremme {formatTime(first.end)} · {formatDuration(first.minutes)} · {formatChanges(first.changes).toLowerCase()}
      </p>

      {board.notice ? (
        <StatusText
          tone={board.notice.kind === 'cancelled' ? 'danger' : 'warning'}
          icon={<TriangleAlert />}
          emphasis
          className="mt-3"
        >
          {leadNoticeText(board.notice)}
        </StatusText>
      ) : null}

      {next.length > 0 ? (
        <div className="@container mt-3">
          <p className="text-caption font-semibold text-ink-2">Deretter</p>
          <ul className="mt-1 flex flex-col divide-y divide-line" aria-label="Neste avganger">
            {next.map((departure) => (
              <NextRow key={departure.id} departure={departure} />
            ))}
          </ul>
        </div>
      ) : null}

      {override || shift ? (
        <p className="mt-3 flex items-start gap-1.5 text-small text-ink-2">
          <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-semibold text-ink">Bare i dag:</span>{' '}
            {[override ? `hjem til ${override.name}` : null, shift?.toLowerCase()].filter(Boolean).join(', ')}
          </span>
        </p>
      ) : destination.source === 'rule' && destination.rule && destination.place ? (
        <p className="mt-3 flex items-start gap-1.5 text-small text-ink-2">
          <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0" />
          {destinationLabel(destination)}
        </p>
      ) : null}
    </div>
  );
}

/**
 * One alternative: leaves, arrives, duration and changes. The list is a size container, so
 * the row fits where the widget is, not its size setting: with room (a full-width small or
 * any large widget) time, lines with the facts under them, arrival on the right; in a
 * half-width cell on a phone, leaves → arrives over the facts, without line badges.
 * Screen readers get one sentence instead of the pieces.
 */
function NextRow({ departure }: { departure: Departure }) {
  const legs = transitLegs(departure.pattern);
  const facts = `${formatDuration(departure.minutes)} · ${formatChanges(departure.changes).toLowerCase()}`;
  const delay =
    departure.delay > 0 ? <span className="font-semibold text-accent-soft-ink">+{departure.delay} min</span> : null;

  return (
    <li className="py-1.5 text-small tabular-nums">
      <span className="sr-only">{departureLabel(departure)}</span>

      {/* Narrow */}
      <span aria-hidden className="flex min-h-8 flex-col justify-center @2xs:hidden">
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="font-semibold text-ink">{formatTime(departure.start)}</span>
          {delay}
          <span className="text-ink-2">→ {formatTime(departure.end)}</span>
        </span>
        <span className="text-caption text-ink-2">{facts}</span>
      </span>

      {/* Wide */}
      <span aria-hidden className="hidden min-h-9 items-center gap-3 @2xs:flex">
        <span className="w-11 shrink-0 font-semibold text-ink">{formatTime(departure.start)}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-1">
            {legs.map((leg, index) => (
              <LineBadge key={index} leg={leg} size="sm" />
            ))}
            {delay ? <span className="ml-1">{delay}</span> : null}
          </span>
          <span className="text-caption text-ink-2">{facts}</span>
        </span>
        <span className="shrink-0 text-ink-2">→ {formatTime(departure.end)}</span>
      </span>
    </li>
  );
}

// ---------------------------------------------------------------- bits

function BigTime({
  label,
  time,
  countdown,
  delay = 0,
  size,
}: {
  label: string;
  time: string;
  countdown: string | null;
  delay?: number;
  size: WidgetSize;
}) {
  return (
    <>
      <p className="text-small font-semibold text-ink-2">{label}</p>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <time
          dateTime={time}
          className={cn('nums font-bold tracking-tight text-ink', size === 'large' ? 'text-hero' : 'text-display')}
        >
          {formatTime(time)}
        </time>
        {countdown ? <span className="nums text-body font-semibold text-primary">{countdown}</span> : null}
        {delay > 0 ? (
          <span className="inline-flex items-center gap-1 text-small font-semibold text-accent-soft-ink">
            <TriangleAlert aria-hidden className="size-4" />
            Forsinket {delay} min
          </span>
        ) : null}
      </p>
    </>
  );
}

function Summary({ pattern }: { pattern: TripPattern }) {
  const rides = transitLegs(pattern).length;
  return (
    <p className="mt-1 text-small text-ink-2 tabular-nums">
      Fremme {formatTime(pattern.endTime)} · {formatDuration(Math.round(pattern.duration / 60))} ·{' '}
      {formatChanges(rides === 0 ? null : rides - 1).toLowerCase()}
    </p>
  );
}

function Lines({ pattern }: { pattern: TripPattern }) {
  const legs = transitLegs(pattern);
  if (legs.length === 0) return null;
  return (
    <p className="mt-3 flex flex-wrap items-center gap-1">
      {legs.map((leg, index) => (
        <LineBadge key={index} leg={leg} size="sm" />
      ))}
    </p>
  );
}

function Notice({
  icon,
  title,
  children,
  tone = 'neutral',
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  tone?: 'neutral' | 'danger';
}) {
  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className="flex items-start gap-3">
      <span
        aria-hidden
        className={cn('mt-0.5 shrink-0 [&_svg]:size-5', tone === 'danger' ? 'text-danger' : 'text-ink-3')}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 text-small text-ink-2">
        <p className="text-body font-semibold text-ink">{title}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}

function WidgetSkeleton({ size }: { size: WidgetSize }) {
  return (
    <div>
      <span className="sr-only" role="status">
        Henter reisen
      </span>
      <div className="flex h-5 items-center">
        <Skeleton className="h-3.5 w-28" />
      </div>
      <div className={cn('flex items-center', size === 'large' ? 'h-11.5' : 'h-9')}>
        <Skeleton className={cn(size === 'large' ? 'h-9 w-32' : 'h-7 w-24')} />
      </div>
      <div className="mt-1 flex h-5 items-center">
        <Skeleton className="h-3.5 w-48 max-w-full" />
      </div>
      {size === 'large' ? (
        <div className="mt-3 flex flex-col gap-2">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      ) : null}
    </div>
  );
}
