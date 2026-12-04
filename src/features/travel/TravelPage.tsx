import type { CalendarEvent, ISODate, Place, PlannedTrip } from '@shared/types';
import {
  ArrowRight,
  CalendarOff,
  ChevronDown,
  CircleAlert,
  History,
  House,
  MapPinOff,
  RotateCw,
  SearchX,
  WifiOff,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  ButtonLink,
  Card,
  cn,
  Collapse,
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
  Section,
} from '@/components/ui';
import { formatDayLong, formatTime, relativeDay, todayISO } from '@/lib/date';
import { fade } from '@/lib/motion';
import { useNow } from '@/lib/timetable';
import { useSettingsStore } from '@/stores/settings';
import { useTimetableStore } from '@/stores/timetable';
import { useTravelStore } from '@/stores/travel';
import { ArrivalMarginControl } from './components/ArrivalMarginControl';
import { DayPicker } from './components/DayPicker';
import { DestinationBar } from './components/DestinationBar';
import { HomeTripCard } from './components/HomeTripCard';
import { TravelSkeleton } from './components/TravelSkeleton';
import { TripPlanCard } from './components/TripPlanCard';
import { WalkSpeedControl } from './components/WalkSpeedControl';
import { defaultTravelDay, oneDayWord, travelDays } from './lib/days';
import { capitalize } from './lib/format';
import { arrangeTrips } from './lib/leadTrip';
import { samePlace, tripsInOrder } from './lib/planDay';
import { useDailyPlanDetails, type DailyPlan, type DailyPlanDetails } from './useDailyPlan';

const DAY_PARAM = 'dag';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function TravelPage() {
  const now = useNow(30_000);
  const events = useTimetableStore((s) => s.events);
  const todayKey = todayISO();
  const todayLeave = useTravelStore((s) => s.overrides[todayKey]?.leaveSchoolAt ?? null);
  const pruneBefore = useTravelStore((s) => s.pruneBefore);
  // One-day choices for days that have passed are of no use any more.
  useEffect(() => pruneBefore(todayKey), [pruneBefore, todayKey]);
  // Recomputed when the timetable or the day changes, not on every clock tick.
  const days = useMemo(() => travelDays(events, new Date()), [events, todayKey]);
  const [params, setParams] = useSearchParams();
  const requested = params.get(DAY_PARAM);
  const date: ISODate =
    requested && ISO_DATE.test(requested) ? requested : defaultTravelDay(days, events, now, todayLeave);
  // A day from a link may not be in the picker (e.g. a weekend): show it anyway.
  const pickerDays = days.some((d) => d.date === date)
    ? days
    : [...days, { date, label: capitalize(formatDayLong(date)), hasClasses: true }];

  const details = useDailyPlanDetails(date);
  const { plan, updatedAt: planUpdatedAt, refreshFailed } = details;
  const canRefresh = plan.status === 'ready' || plan.status === 'error';
  // While "Jeg drar nå" polls, the list is newer than the plan: show when it was fetched.
  const [liveUpdatedAt, setLiveUpdatedAt] = useState<number | null>(null);
  const updatedAt = liveUpdatedAt !== null ? Math.max(liveUpdatedAt, planUpdatedAt ?? 0) : planUpdatedAt;

  const subtitle = (
    <>
      {capitalize(formatDayLong(date))}
      {updatedAt && canRefresh ? (
        <span className="tabular-nums"> · oppdatert {formatTime(new Date(updatedAt))}</span>
      ) : null}
    </>
  );

  const dayLabel = pickerDays.find((d) => d.date === date)?.label ?? capitalize(formatDayLong(date));
  const pickDay = (next: ISODate) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        copy.set(DAY_PARAM, next);
        return copy;
      },
      { replace: true },
    );
  // Where "the school day is over" points to: the next day after this one with classes.
  const nextSchoolDay = pickerDays.find((d) => d.date > date && d.hasClasses)?.date ?? null;
  const dayWord = relativeDay(date, now);
  const onlyDayWord = oneDayWord(date, now);
  const contentProps = {
    plan,
    details,
    date,
    dayLabel,
    dayWord,
    onlyDayWord,
    onLiveUpdated: setLiveUpdatedAt,
    now,
    events,
    nextSchoolDay,
    onPickDay: pickDay,
  };
  const showDestinations = plan.status !== 'missing_address' && plan.status !== 'no_classes';

  return (
    <Page width="wide">
      {/* The header carries the day choice as one quiet row, so the first big thing on the
          page is the answer: when to leave. */}
      <div className="flex flex-col gap-3">
        <PageHeader
          title="Reise"
          subtitle={subtitle}
          actions={
            canRefresh ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCw />}
                loading={plan.refreshing}
                onClick={plan.refresh}
              >
                Oppdater
              </Button>
            ) : null
          }
        />
        <DayPicker days={pickerDays} value={date} onChange={pickDay} />
        {showDestinations ? <DestinationBar date={date} destination={details.destination} dayWord={onlyDayWord} /> : null}
      </div>

      {refreshFailed && plan.status === 'ready' ? (
        <p role="status" className="-mt-2 flex items-center gap-2 text-small text-ink-2">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          Fikk ikke oppdatert reisen. Du ser tidene fra sist.
        </p>
      ) : null}

      {/* One column on phones. On desktop the leading trip (the next one today) gets the main
          column and the rest of the day (later trips, trips that have left, walking speed)
          sits beside it. */}
      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] desktop:items-start desktop:gap-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${date}:${plan.status === 'ready' ? 'ready' : plan.status}`}
            variants={fade}
            initial="hidden"
            animate="show"
            exit="exit"
            className="flex min-w-0 flex-col gap-6"
          >
            <PlanContent part="main" {...contentProps} />
          </motion.div>
        </AnimatePresence>

        <div className="flex min-w-0 flex-col gap-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${date}:${plan.status === 'ready' ? 'ready' : plan.status}`}
              variants={fade}
              initial="hidden"
              animate="show"
              exit="exit"
              className="flex flex-col gap-6 empty:hidden"
            >
              <PlanContent part="side" {...contentProps} />
            </motion.div>
          </AnimatePresence>
          {/* Not while the plan loads: the trips after the lead arrive above it, and it
              would jump down by their height. The skeleton holds the lead's place. */}
          {plan.status === 'loading' ? null : (
            <Card className="flex flex-col gap-5">
              <ArrivalMarginControl variant="compact" />
              <div className="border-t border-line pt-4">
                <WalkSpeedControl variant="compact" />
              </div>
            </Card>
          )}
        </div>
      </div>
    </Page>
  );
}

interface PlanContentProps {
  /**
   * `main`: the trip that leads (the next one today, else the first), or the day's status.
   * `side`: the trips after it, then today's trips that have already left.
   */
  part: 'main' | 'side';
  plan: DailyPlan;
  details: DailyPlanDetails;
  date: ISODate;
  /** "I dag", "I morgen", "Ons. 25. nov." – the hero's context line. */
  dayLabel: string;
  /** "i dag", "i morgen", "på fredag" – running text. */
  dayWord: string;
  /** "i dag", "i morgen", "fre. 4. des." – for one-day choices ("Bare …"). */
  onlyDayWord: string;
  onLiveUpdated: (updatedAt: number | null) => void;
  now: Date;
  events: CalendarEvent[];
  /** The next day with classes after `date`, for "the school day is over". */
  nextSchoolDay: ISODate | null;
  onPickDay: (date: ISODate) => void;
}

function PlanContent({
  part,
  plan,
  details,
  date,
  dayLabel,
  dayWord,
  onlyDayWord,
  onLiveUpdated,
  now,
  events,
  nextSchoolDay,
  onPickDay,
}: PlanContentProps) {
  const places = useSettingsStore((s) => s.places);
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const school = useSettingsStore((s) => s.school);
  const schoolName = useSettingsStore((s) => s.schoolName);
  const passedHeadingId = useId();

  if (part === 'side' && plan.status !== 'ready') return null;

  switch (plan.status) {
    case 'loading':
      return <TravelSkeleton />;
    case 'no_classes':
      return (
        <EmptyState
          icon={<CalendarOff />}
          title="Ingen timer denne dagen"
          description="Du har ingen timer å rekke. Velg en annen dag for å se reisen."
        />
      );
    case 'missing_address':
      return (
        <EmptyState
          icon={<MapPinOff />}
          title="Legg inn adressene dine"
          description="Vi trenger hjemmeadressen og adressen til skolen for å finne reisen."
          action={<ButtonLink to="/innstillinger#steder">Legg inn adresse</ButtonLink>}
        />
      );
    case 'error':
      return <PlanError plan={plan} />;
    case 'ready':
      break;
  }

  const destination = details.destination.place;
  const nameOf = (place: Place) => {
    if (destination && samePlace(place, destination.place)) return destination.name;
    const saved = places.find((p) => samePlace(place, p.place));
    if (saved) return saved.name;
    if (school && samePlace(place, school)) return schoolName || place.label;
    return place.label;
  };
  const eventTitle = (trip: PlannedTrip) => events.find((e) => e.id === trip.eventId)?.title;
  const isToday = date === todayISO();
  const tripNow = isToday ? now : null;
  const { lead, rest, passed } = arrangeTrips(tripsInOrder(plan), tripNow);
  const keyOf = (trip: PlannedTrip) => `${trip.purpose}-${trip.eventId ?? trip.targetTime}`;
  const headingOf = (trip: PlannedTrip) => {
    const title = eventTitle(trip);
    if (trip.purpose === 'to_school') {
      return `Til ${nameOf(trip.to) === schoolName ? 'skolen' : (title ?? nameOf(trip.to))}`;
    }
    if (trip.purpose === 'between') return `Videre til ${title ?? nameOf(trip.to)}`;
    return destination && destination.id !== defaultPlaceId ? `Hjem til ${destination.name}` : 'Hjem';
  };
  const cardFor = (trip: PlannedTrip, tone: 'primary' | 'default', context?: string) =>
    trip.purpose === 'home' && details.firstClassStart && details.lastClassEnd ? (
      <HomeTripCard
        trip={trip}
        date={date}
        now={tripNow}
        dayWord={dayWord}
        onlyDayWord={onlyDayWord}
        onLiveUpdated={onLiveUpdated}
        tone={tone}
        context={context}
        destinationName={destination?.name ?? nameOf(trip.to)}
        toDefaultPlace={!destination || destination.id === defaultPlaceId}
        fromName={nameOf(trip.from)}
        toName={nameOf(trip.to)}
        firstClassStart={details.firstClassStart}
        lastClassEnd={details.lastClassEnd}
        leaveSchoolAt={details.leaveSchoolAt}
      />
    ) : (
      <TripPlanCard
        trip={trip}
        fromName={nameOf(trip.from)}
        toName={nameOf(trip.to)}
        eventTitle={eventTitle(trip)}
        now={tripNow}
        tone={tone}
        context={context}
      />
    );

  if (part === 'main') {
    if (lead) {
      // The lead opens the page on its own: the hero's context line says what it is.
      const heading = headingOf(lead);
      const context = `${dayLabel} · ${heading.charAt(0).toLowerCase()}${heading.slice(1)}`;
      return <div key={keyOf(lead)}>{cardFor(lead, 'primary', context)}</div>;
    }
    if (isToday && passed.length > 0) {
      return <DayOver nextSchoolDay={nextSchoolDay} now={now} onPickDay={onPickDay} />;
    }
    return <EmptyState icon={<House />} title="Ingen reise trengs" description="Timene denne dagen er der du bor." />;
  }

  return (
    <>
      {rest.map((trip) => (
        <Section key={keyOf(trip)} title={headingOf(trip)}>
          {trip.purpose === 'between' ? (
            <p className="-mt-2 text-small text-ink-2">
              {eventTitle(trip) ?? 'Timen'} er på {trip.to.label}.
            </p>
          ) : null}
          {cardFor(trip, 'default')}
        </Section>
      ))}
      {passed.length > 0 ? (
        <section aria-labelledby={passedHeadingId} className="flex flex-col gap-2">
          <h2 id={passedHeadingId} className="text-small font-semibold text-ink-2">
            Tidligere i dag
          </h2>
          {passed.map((trip) => (
            <PassedTrip key={keyOf(trip)} heading={headingOf(trip)} trip={trip}>
              {cardFor(trip, 'default')}
            </PassedTrip>
          ))}
        </section>
      ) : null}
    </>
  );
}

/**
 * A trip that has already left today: one quiet line ("Til skolen · 07:41 · har gått")
 * that opens to the full trip.
 */
function PassedTrip({ heading, trip, children }: { heading: string; trip: PlannedTrip; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const time = trip.pattern ? formatTime(trip.pattern.startTime) : null;
  return (
    <div>
      <Card
        as="button"
        type="button"
        interactive
        tone="sunken"
        padding="none"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-12 items-center gap-3 px-4 py-2 text-small text-ink-2"
      >
        <History aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="font-semibold text-ink">{heading}</span>
          {time ? <span className="tabular-nums"> · {time}</span> : null}
          <span> · har gått</span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 transition-transform duration-200 ease-out', open && 'rotate-180')}
        />
      </Card>
      <Collapse id={panelId} open={open} className="pt-2">
        {children}
      </Collapse>
    </div>
  );
}

/** Every trip today has left: say so, and point to the next school day. */
function DayOver({
  nextSchoolDay,
  now,
  onPickDay,
}: {
  nextSchoolDay: ISODate | null;
  now: Date;
  onPickDay: (date: ISODate) => void;
}) {
  return (
    <EmptyState
      icon={<House />}
      title="Skoledagen er over"
      description="Alle reisene i dag har gått."
      action={
        nextSchoolDay ? (
          <Button iconRight={<ArrowRight />} onClick={() => onPickDay(nextSchoolDay)}>
            Se reisen {relativeDay(nextSchoolDay, now)}
          </Button>
        ) : null
      }
    />
  );
}

function PlanError({ plan }: { plan: DailyPlan }) {
  const error = plan.error;
  if (error?.code === 'NO_TRIPS') {
    return (
      <EmptyState
        icon={<SearchX />}
        title="Fant ingen reiser"
        description={error.message}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" icon={<RotateCw />} onClick={plan.refresh} loading={plan.refreshing}>
              Prøv igjen
            </Button>
            <ButtonLink to="/innstillinger" variant="ghost">
              Sjekk adressene
            </ButtonLink>
          </div>
        }
      />
    );
  }
  if (error?.code === 'OFFLINE') {
    return (
      <ErrorState icon={<WifiOff />} title="Ingen forbindelse" description={error.message} onRetry={plan.refresh} />
    );
  }
  return (
    <ErrorState
      title="Fikk ikke hentet reisen"
      description={error?.message ?? 'Noe gikk galt. Prøv igjen om litt.'}
      onRetry={plan.refresh}
    />
  );
}
