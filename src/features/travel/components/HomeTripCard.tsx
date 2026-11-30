import type { ISODate, LocalDateTime, PlannedTrip, TripPattern } from '@shared/types';
import {
  CalendarClock,
  Clock,
  Hourglass,
  LogOut,
  Navigation,
  Radio,
  SearchX,
  TriangleAlert,
  Undo2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusText,
  cn,
} from '@/components/ui';
import { formatCountdown, formatDuration, formatTime, parseLocal } from '@/lib/date';
import { useSettingsStore } from '@/stores/settings';
import { useTravelStore } from '@/stores/travel';
import {
  buildDepartureBoard,
  formatChanges,
  leadNoticeText,
  type Departure,
  type DepartureBoard,
} from '../lib/departures';
import { transitLegs, tripMinutes } from '../lib/format';
import { clockOf, describeLeaveShift, leaveShift, minutesToClock, suggestArriveBy } from '../lib/leaveTime';
import { useTripSearch, type TripSearchQuery } from '../useTripSearch';
import { DepartureRow } from './DepartureRow';
import { LeaveTimeSheet } from './LeaveTimeSheet';
import { LineBadge } from './LineBadge';
import { TimePickerSheet, type PickedTime } from './TimePickerSheet';

export interface HomeTripCardProps {
  trip: PlannedTrip;
  date: ISODate;
  /** Set when the day is today: countdown, "Jeg drar nå", gone departures drop off. */
  now: Date | null;
  /** "i dag", "i morgen", "på fredag". */
  dayWord: string;
  /** The day for one-day choices ("Bare fre. 4. des."), see `oneDayWord`. */
  onlyDayWord: string;
  /**
   * Called with the fetch time while "Jeg drar nå" shows live results, and with null when
   * it stops, so the page's "oppdatert" can follow the list.
   */
  onLiveUpdated?: (updatedAt: number | null) => void;
  /** `primary` when the trip home leads the page. */
  tone?: 'primary' | 'default';
  /** Small context line above the answer, e.g. "I dag · hjem". */
  context?: string;
  destinationName: string;
  /** True when the trip goes to the default place ("Dra hjem kl." instead of "Dra til Pappa kl."). */
  toDefaultPlace: boolean;
  fromName: string;
  toName: string;
  firstClassStart: LocalDateTime;
  lastClassEnd: LocalDateTime;
  leaveSchoolAt: string | null;
}

type Search = { kind: 'now' } | ({ kind: 'time' } & PickedTime);

const LIMIT = 5;
/**
 * Quick-action chips: two per row in equal widths (a 2×2 grid), all four in one row when
 * the card is wide, one per row only if a label would not fit (very narrow phones).
 */
const ACTION_CHIP = 'grow basis-2/5 justify-center @xl:basis-1/5';

/**
 * The trip home as a departure board: the one to take in large type, then the next 3–5
 * alternatives (tap one for its legs). Quick actions change what is shown ("Jeg drar nå",
 * "Velg tidspunkt") or move when the student leaves school today ("Ferdig tidligere",
 * "Blir lenger", stored as a one-day override with "Angre").
 */
export function HomeTripCard(props: HomeTripCardProps) {
  const {
    trip,
    date,
    now,
    dayWord,
    onlyDayWord,
    onLiveUpdated,
    tone = 'default',
    context,
    firstClassStart,
    lastClassEnd,
    leaveSchoolAt,
  } = props;
  const walkSpeed = useSettingsStore((s) => s.walkSpeed);
  const setOverride = useTravelStore((s) => s.setOverride);
  const [search, setSearch] = useState<Search | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [leaveSheet, setLeaveSheet] = useState<'earlier' | 'later' | null>(null);
  const [lastLeaveSheet, setLastLeaveSheet] = useState<'earlier' | 'later'>('earlier');
  const [openId, setOpenId] = useState<string | null>(null);

  const leaveAt = leaveSchoolAt ?? clockOf(lastClassEnd);
  // "Velg tidspunkt" starts from when the student leaves (or now, once that has passed),
  // and "Fremme kl." from then plus the usual trip, so neither starts at a useless time.
  const nowClock = now ? minutesToClock(now.getHours() * 60 + now.getMinutes()) : null;
  const pickFrom = nowClock && nowClock > leaveAt ? nowClock : leaveAt;
  const typicalMinutes = trip.pattern ? tripMinutes(trip.pattern) : null;
  const suggestions = useMemo(
    () => ({ depart: pickFrom, arrive: suggestArriveBy(pickFrom, typicalMinutes) }),
    [pickFrom, typicalMinutes],
  );
  const query: TripSearchQuery | null = search
    ? {
        from: trip.from,
        to: trip.to,
        walkSpeed,
        mode: search.kind === 'now' ? 'now' : search.mode,
        ...(search.kind === 'time' ? { time: parseLocal(`${date}T${search.clock}`) } : {}),
      }
    : null;
  const result = useTripSearch(query);

  const liveUpdatedAt = search?.kind === 'now' && result.status === 'ready' ? result.updatedAt : null;
  useEffect(() => {
    if (!onLiveUpdated) return;
    onLiveUpdated(liveUpdatedAt);
    return () => onLiveUpdated(null);
  }, [onLiveUpdated, liveUpdatedAt]);

  const planPatterns = useMemo(
    () => [trip.pattern, ...trip.alternatives].filter((p): p is TripPattern => p !== null),
    [trip.pattern, trip.alternatives],
  );
  const nowMinute = now ? Math.floor(now.getTime() / 60_000) : null;
  const board: DepartureBoard = useMemo(() => {
    const at = nowMinute === null ? null : new Date(nowMinute * 60_000);
    if (!search) return buildDepartureBoard(planPatterns, { now: at, limit: LIMIT });
    if (search.kind === 'now') {
      return buildDepartureBoard(result.patterns, { now: at, time: result.searchedAt, limit: LIMIT });
    }
    return buildDepartureBoard(result.patterns, {
      mode: search.mode,
      time: parseLocal(`${date}T${search.clock}`),
      now: at,
      limit: LIMIT,
    });
  }, [search, planPatterns, result.patterns, result.searchedAt, nowMinute, date]);

  const shift = leaveShift(lastClassEnd, leaveSchoolAt ?? undefined);
  const shiftText = describeLeaveShift(lastClassEnd, leaveSchoolAt ?? undefined);
  const searching = search !== null && (result.status === 'loading' || result.status === 'idle');

  const openLeaveSheet = (direction: 'earlier' | 'later') => {
    setLastLeaveSheet(direction);
    setLeaveSheet(direction);
  };
  const undoLeave = () => setOverride(date, { leaveSchoolAt: undefined });

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="p-5">
        {searching ? (
          <HeroSkeleton />
        ) : search && result.status === 'error' ? (
          <ErrorState
            size="compact"
            title="Fikk ikke hentet avgangene"
            description={result.error?.message ?? 'Prøv igjen om litt.'}
            onRetry={result.refresh}
          />
        ) : (
          <Hero {...props} tone={tone} context={context} board={board} search={search} />
        )}

        <div className="@container mt-4 flex flex-col gap-3">
          {/* Always all visible, never a sideways scroll (see ACTION_CHIP). */}
          <div role="group" aria-label="Endre reisen hjem" className="flex flex-wrap gap-2 py-1">
            {now ? (
              <Chip
                selected={search?.kind === 'now'}
                icon={<Navigation />}
                onClick={() => setSearch(search?.kind === 'now' ? null : { kind: 'now' })}
                className={ACTION_CHIP}
              >
                Jeg drar nå
              </Chip>
            ) : null}
            <Chip
              selected={search?.kind === 'time'}
              icon={<Clock />}
              onClick={() => setTimeOpen(true)}
              className={ACTION_CHIP}
            >
              {search?.kind === 'time'
                ? `${search.mode === 'depart' ? 'Dra' : 'Fremme'} ${search.clock}`
                : 'Velg tidspunkt'}
            </Chip>
            <Chip
              selected={shift < 0}
              icon={<LogOut />}
              onClick={() => openLeaveSheet('earlier')}
              className={ACTION_CHIP}
            >
              Ferdig tidligere
            </Chip>
            <Chip
              selected={shift > 0}
              icon={<Hourglass />}
              onClick={() => openLeaveSheet('later')}
              className={ACTION_CHIP}
            >
              Blir lenger
            </Chip>
          </div>

          {shiftText && leaveSchoolAt ? (
            <TemporaryNote
              icon={<CalendarClock />}
              text={
                <>
                  <span className="font-semibold">Bare {onlyDayWord}:</span> {shiftText.toLowerCase()}. Du drar fra
                  skolen <span className="tabular-nums">{leaveSchoolAt}</span> i stedet for{' '}
                  <span className="tabular-nums">{clockOf(lastClassEnd)}</span>.
                </>
              }
              actionLabel="Angre"
              actionIcon={<Undo2 />}
              onAction={undoLeave}
            />
          ) : null}

          {search ? (
            <TemporaryNote
              icon={search.kind === 'now' ? <Navigation /> : <Clock />}
              text={
                search.kind === 'now' ? (
                  <>Viser avganger fra nå. Oppdateres hvert minutt.</>
                ) : search.mode === 'depart' ? (
                  <>
                    Viser reiser som går etter <span className="tabular-nums">{search.clock}</span>.
                  </>
                ) : (
                  <>
                    Viser reiser som er fremme før <span className="tabular-nums">{search.clock}</span>.
                  </>
                )
              }
              actionLabel="Tilbake til planen"
              actionIcon={<X />}
              onAction={() => setSearch(null)}
            />
          ) : null}
        </div>
      </div>

      <DepartureList
        board={board}
        loading={searching}
        openId={openId}
        onToggle={(id) => setOpenId((current) => (current === id ? null : id))}
        fromName={props.fromName}
        toName={props.toName}
      />

      <TimePickerSheet
        open={timeOpen}
        onOpenChange={setTimeOpen}
        initial={search?.kind === 'time' ? search : { mode: 'depart', clock: suggestions.depart }}
        suggestions={suggestions}
        onPick={(picked) => setSearch({ kind: 'time', ...picked })}
      />
      <LeaveTimeSheet
        open={leaveSheet !== null}
        onOpenChange={(open) => !open && setLeaveSheet(null)}
        direction={leaveSheet ?? lastLeaveSheet}
        date={date}
        dayWord={dayWord}
        onlyDayWord={onlyDayWord}
        firstClassStart={firstClassStart}
        lastClassEnd={lastClassEnd}
        leaveSchoolAt={leaveSchoolAt}
        onChanged={() => setSearch(null)}
      />
    </Card>
  );
}

// ---------------------------------------------------------------- hero

function Hero({
  board,
  search,
  now,
  tone,
  context,
  destinationName,
  toDefaultPlace,
  trip,
}: HomeTripCardProps & { board: DepartureBoard; search: Search | null }) {
  const lead = board.lead;
  const primary = tone === 'primary';
  const notice = board.notice ? leadNoticeText(board.notice) : null;

  if (!lead) {
    return (
      <div className="flex flex-col gap-3">
        {context ? <p className="text-small text-ink-2">{context}</p> : null}
        {notice ? (
          <StatusText tone="danger" emphasis>
            <span role="alert">{notice}</span>
          </StatusText>
        ) : null}
        <EmptyState
          size="compact"
          icon={<SearchX />}
          title="Fant ingen avganger"
          description={
            search
              ? 'Prøv et annet tidspunkt.'
              : (trip.warning ?? 'Vi fant ingen kollektivreise for denne strekningen.')
          }
        />
      </div>
    );
  }

  const leavesIn = now ? Date.parse(lead.start) - now.getTime() : null;
  const countdown = leavesIn === null ? null : leavesIn < 60_000 ? 'Gå nå' : `Gå ${formatCountdown(leavesIn)}`;
  const label =
    search?.kind === 'now'
      ? 'Neste avgang kl.'
      : toDefaultPlace
        ? 'Dra hjem kl.'
        : `Dra til ${destinationName} kl.`;
  const legs = transitLegs(lead.pattern);
  const live = legs.some((leg) => leg.realtime);

  return (
    <div>
      {context ? <p className="mb-1.5 text-small text-ink-2">{context}</p> : null}
      <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1.5">
        <LeadState lead={lead} live={live} />
        {countdown ? <span className="text-small font-semibold text-primary tabular-nums">{countdown}</span> : null}
      </div>

      <p className="mt-3 tracking-tight">
        <span className="block text-small font-semibold tracking-normal text-ink-2">{label}</span>
        <time
          dateTime={lead.start}
          className={cn('block font-bold text-ink tabular-nums', primary ? 'text-hero' : 'text-display')}
        >
          {formatTime(lead.start)}
        </time>
      </p>
      <p className="mt-1 text-body text-ink tabular-nums">
        Fremme {formatTime(lead.end)} · {formatDuration(lead.minutes)} · {formatChanges(lead.changes).toLowerCase()}
      </p>
      {legs.length > 0 ? (
        <p className="mt-3 flex flex-wrap items-center gap-1">
          {legs.map((leg, index) => (
            <LineBadge key={index} leg={leg} size="sm" />
          ))}
        </p>
      ) : null}

      {notice ? (
        <StatusText
          tone={board.notice?.kind === 'cancelled' ? 'danger' : 'warning'}
          icon={<TriangleAlert />}
          emphasis
          className="mt-4"
        >
          <span role="alert">{notice}</span>
        </StatusText>
      ) : null}
    </div>
  );
}

/** "Forsinket 4 min" / "I rute" (real time) / nothing (timetable only). Text and icon. */
function LeadState({ lead, live }: { lead: Departure; live: boolean }) {
  // A minute late is shown in the list (+1 min); the warning starts at two.
  if (lead.delay >= 2) {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-sm bg-accent-soft px-2 text-small font-semibold text-accent-soft-ink">
        <TriangleAlert aria-hidden className="size-4 shrink-0" />
        Forsinket {lead.delay} min
      </span>
    );
  }
  if (live) {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 text-small font-semibold text-success-soft-ink">
        <Radio aria-hidden className="size-4 shrink-0" />
        Sanntid
      </span>
    );
  }
  return null;
}

// ---------------------------------------------------------------- list

function DepartureList({
  board,
  loading,
  openId,
  onToggle,
  fromName,
  toName,
}: {
  board: DepartureBoard;
  loading: boolean;
  openId: string | null;
  onToggle: (id: string) => void;
  fromName: string;
  toName: string;
}) {
  if (loading) {
    return (
      <div aria-busy="true" className="border-t border-line">
        <span className="sr-only" role="status">
          Henter avganger
        </span>
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
            <Skeleton className="h-5 w-12" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-3.5 w-40" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (board.departures.length === 0) return null;
  return (
    <div className="border-t border-line">
      <h3 className="px-4 pt-3 pb-1 text-small font-semibold text-ink-2">
        Neste avganger <span className="font-normal tabular-nums">({board.departures.filter((d) => !d.cancelled).length})</span>
      </h3>
      <ol className="flex flex-col divide-y divide-line" aria-label="Neste avganger">
        {board.departures.map((departure) => (
          <li key={departure.id}>
            <DepartureRow
              departure={departure}
              lead={departure.id === board.lead?.id}
              open={openId === departure.id}
              onToggle={() => onToggle(departure.id)}
              fromName={fromName}
              toName={toName}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------- bits

/** A temporary choice, clearly marked (dashed frame) with a way back. */
function TemporaryNote({
  icon,
  text,
  actionLabel,
  actionIcon,
  onAction,
}: {
  icon: ReactNode;
  text: ReactNode;
  actionLabel: string;
  actionIcon: ReactNode;
  onAction: () => void;
}) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-dashed border-line-strong py-1.5 pr-1.5 pl-3 text-small text-ink"
    >
      <span className="flex min-w-0 flex-1 basis-60 items-start gap-2 py-1">
        <span aria-hidden className="mt-0.5 shrink-0 text-ink-2 [&_svg]:size-4">
          {icon}
        </span>
        <span>{text}</span>
      </span>
      <Button variant="ghost" size="sm" icon={actionIcon} onClick={onAction} className="-ml-2 shrink-0 desktop:ml-0">
        {actionLabel}
      </Button>
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div aria-hidden>
      <div className="flex h-6 items-center">
        <Skeleton className="h-4 w-28" />
      </div>
      <div className="mt-3 flex h-5 items-center">
        <Skeleton className="h-3.5 w-32" />
      </div>
      <div className="flex h-11.5 items-center">
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="mt-1 flex h-6 items-center">
        <Skeleton className="h-4 w-52" />
      </div>
    </div>
  );
}
