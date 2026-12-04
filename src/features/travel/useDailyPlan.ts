import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ApiErrorCode } from '@shared/api';
import type { ISODate, LocalDateTime, PlannedTrip } from '@shared/types';
import { arrivalWindowFor, useSettingsStore } from '@/stores/settings';
import { useTimetableStore } from '@/stores/timetable';
import { useDayOverride } from '@/stores/travel';
import { resolveDestination, startPlace, type ResolvedDestination } from './lib/destination';
import { isClock } from './lib/leaveTime';
import { attendedClassesOn, samePlace } from './lib/planDay';
import {
  ensurePlan,
  getPlanEntry,
  planKey,
  pollPlan,
  refreshPlan,
  subscribePlan,
  type PlanEntry,
} from './lib/planStore';

/**
 * CONTRACT (docs/contracts.md §7): the dashboard depends on this exact signature.
 * Workstream C replaces the body; the exported types and the hook signature must not change.
 */
export type DailyPlanStatus =
  /** Nothing to plan: no classes that day. */
  | 'no_classes'
  /** Home or school address is missing in settings. */
  | 'missing_address'
  | 'loading'
  | 'ready'
  | 'error';

export interface DailyPlan {
  date: ISODate;
  status: DailyPlanStatus;
  /** Home → first class of the day. */
  toSchool: PlannedTrip | null;
  /** Trips between locations when a class is somewhere else, in time order. */
  between: PlannedTrip[];
  /** Last class of the day → home. */
  home: PlannedTrip | null;
  /** Set when status is 'error'. `message` is Norwegian and safe to show. */
  error?: { code: ApiErrorCode | 'NO_TRIPS' | 'OFFLINE'; message: string };
  /** True while a background refresh is running and older data is still shown. */
  refreshing: boolean;
  refresh: () => void;
}

/** Extra details for the travel page; `useDailyPlan` is the public contract. */
export interface DailyPlanDetails {
  plan: DailyPlan;
  /** When the shown plan was fetched (ms since epoch), null before the first answer. */
  updatedAt: number | null;
  /** The last background refresh failed and older data is shown. */
  refreshFailed: boolean;
  /** Where the trip home goes today, and why (one-day choice, weekday rule, default). */
  destination: ResolvedDestination;
  /** First class start and last class end of the attended classes, null without classes. */
  firstClassStart: LocalDateTime | null;
  lastClassEnd: LocalDateTime | null;
  /** `HH:mm` when the student leaves school at another time today (override). */
  leaveSchoolAt: string | null;
}

/** Slider changes (walking speed, arrival margin) apply after a brief pause. */
const WALK_SPEED_DEBOUNCE_MS = 450;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    if (Object.is(value, debounced)) return;
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, debounced, delayMs]);
  return debounced;
}

/**
 * The trips of one day: home → first class, between places, last class → home.
 * Results are shared between components (module-level store), refreshed in the
 * background (stale-while-revalidate) and every minute for today's coming trips.
 */
export function useDailyPlan(date: ISODate): DailyPlan {
  return useDailyPlanDetails(date).plan;
}

export function useDailyPlanDetails(date: ISODate): DailyPlanDetails {
  const places = useSettingsStore((s) => s.places);
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const weekdayRules = useSettingsStore((s) => s.weekdayRules);
  const school = useSettingsStore((s) => s.school);
  const override = useDayOverride(date);
  const placesState = useMemo(
    () => ({ places, defaultPlaceId, weekdayRules }),
    [places, defaultPlaceId, weekdayRules],
  );
  // The day starts where the student slept (weekday rule or default) and the trip home goes
  // to the day's destination (a one-day choice on top of that).
  const home = startPlace(placesState, date)?.place ?? null;
  const destination = useMemo(
    () => resolveDestination(placesState, date, override),
    [placesState, date, override],
  );
  const destinationPlace = destination.place?.place ?? null;
  const endPlace = destinationPlace && home && !samePlace(destinationPlace, home) ? destinationPlace : undefined;
  const leaveSchoolAt = isClock(override?.leaveSchoolAt) ? override.leaveSchoolAt : null;
  const walkSpeed = useDebouncedValue(
    useSettingsStore((s) => s.walkSpeed),
    WALK_SPEED_DEBOUNCE_MS,
  );
  const arrivalMinutes = useDebouncedValue(
    useSettingsStore((s) => s.arrivalMinutes),
    WALK_SPEED_DEBOUNCE_MS,
  );
  const arrivalWindow = useMemo(() => arrivalWindowFor(arrivalMinutes), [arrivalMinutes]);
  const events = useTimetableStore((s) => s.events);
  const classes = useMemo(() => attendedClassesOn(events, date), [events, date]);
  const firstClassStart = classes[0]?.start ?? null;
  const lastClassEnd = classes.reduce<LocalDateTime | null>((latest, c) => (latest && latest > c.end ? latest : c.end), null);
  const leaveAt = leaveSchoolAt && classes.length > 0 ? `${date}T${leaveSchoolAt}` : undefined;

  const blocked: DailyPlanStatus | null =
    classes.length === 0 ? 'no_classes' : !home || !school ? 'missing_address' : null;
  const key =
    blocked || !home || !school
      ? null
      : planKey({ date, classes, home, school, walkSpeed, window: arrivalWindow, endPlace, leaveAt });

  const subscribe = useCallback((listener: () => void) => subscribePlan(key, listener), [key]);
  const entry = useSyncExternalStore(subscribe, () => getPlanEntry(key));

  // The latest input, read by the effect without making `events` a dependency: the key
  // already changes whenever something that matters for this day changes.
  const inputRef = useRef({ date, events, home, school, walkSpeed, window: arrivalWindow, endPlace, leaveAt });
  inputRef.current = { date, events, home, school, walkSpeed, window: arrivalWindow, endPlace, leaveAt };

  useEffect(() => {
    if (!key) return;
    const { home: h, school: s, endPlace: to, leaveAt: leave, ...rest } = inputRef.current;
    if (!h || !s) return;
    const input = {
      ...rest,
      home: h,
      school: s,
      ...(to ? { endPlace: to } : {}),
      ...(leave ? { leaveAt: leave } : {}),
    };
    ensurePlan(key, input);
    const stopPolling = pollPlan(key);

    const revalidate = () => {
      if (document.visibilityState === 'visible') ensurePlan(key, input);
    };
    window.addEventListener('online', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    return () => {
      stopPolling();
      window.removeEventListener('online', revalidate);
      document.removeEventListener('visibilitychange', revalidate);
    };
  }, [key]);

  // Stale-while-revalidate across keys: while a changed input (walking speed, a moved
  // class) is planned, keep showing the last plan of the same day.
  const lastShown = useRef<PlanEntry | null>(null);
  let shown: PlanEntry | undefined = entry;
  let fromFallback = false;
  if (entry?.status === 'ready') {
    lastShown.current = entry;
  } else if (
    key &&
    (!entry || entry.status === 'loading') &&
    lastShown.current?.date === date &&
    lastShown.current.result
  ) {
    shown = lastShown.current;
    fromFallback = true;
  }

  const refresh = useCallback(() => {
    if (key) refreshPlan(key);
  }, [key]);

  const plan = useMemo<DailyPlan>(() => {
    const empty = { date, toSchool: null, between: [], home: null, refresh };
    if (blocked) return { ...empty, status: blocked, refreshing: false };
    if (!shown || (shown.status === 'loading' && !shown.result)) {
      return { ...empty, status: 'loading', refreshing: false };
    }
    if (shown.status === 'error' && !fromFallback) {
      return {
        ...empty,
        status: 'error',
        refreshing: shown.refreshing,
        ...(shown.error ? { error: shown.error } : {}),
      };
    }
    const result = shown.result!;
    return {
      date,
      status: 'ready',
      toSchool: result.toSchool,
      between: result.between,
      home: result.home,
      refreshing: fromFallback || shown.refreshing,
      refresh,
    };
  }, [blocked, date, fromFallback, refresh, shown]);

  return {
    plan,
    updatedAt: shown?.updatedAt ?? null,
    refreshFailed: shown?.refreshFailed ?? false,
    destination,
    firstClassStart,
    lastClassEnd,
    leaveSchoolAt,
  };
}
