import { useCallback, useEffect, useRef, useState } from 'react';
import type { Place, TripPattern } from '@shared/types';
import { isAbortError, planTrips } from '@/lib/api';
import { floorToMinute } from './lib/planDay';
import { toPlanError, type PlanError } from './lib/planStore';

/**
 * A one-off trip search for the travel screen: "Jeg drar nå" (from now, kept fresh every
 * minute) or "Velg tidspunkt" (leave at / arrive by a chosen time). Cancelled trips are
 * included and marked, so the list can warn about them.
 */
export type TripSearchMode = 'now' | 'depart' | 'arrive';

export interface TripSearchQuery {
  from: Place;
  to: Place;
  mode: TripSearchMode;
  /** Leave at / arrive by; ignored for 'now'. */
  time?: Date;
  walkSpeed: number;
}

export interface TripSearchState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  patterns: TripPattern[];
  error: PlanError | null;
  /** A refresh is running while older results are shown. */
  refreshing: boolean;
  /** The moment the search started from (now, or the chosen time). */
  searchedAt: Date | null;
  /** When the shown results were fetched (ms), for "oppdatert 08:43". */
  updatedAt: number | null;
  refresh: () => void;
}

const EMPTY = { patterns: [], error: null, refreshing: false, searchedAt: null, updatedAt: null } as const;

/** "From now" results are fetched again this often while shown. */
export const SEARCH_POLL_MS = 60_000;
const PATTERNS = 6;

const coord = (place: Place) => `${place.lat.toFixed(5)},${place.lon.toFixed(5)}`;

function searchKey(query: TripSearchQuery | null): string | null {
  if (!query) return null;
  const time = query.mode === 'now' ? 'now' : (query.time?.toISOString() ?? 'now');
  return [coord(query.from), coord(query.to), query.mode, time, query.walkSpeed.toFixed(2)].join('|');
}

export function useTripSearch(query: TripSearchQuery | null): TripSearchState {
  const key = searchKey(query);
  const queryRef = useRef(query);
  queryRef.current = query;
  const [state, setState] = useState<Omit<TripSearchState, 'refresh'> & { key: string | null }>({
    ...EMPTY,
    patterns: [],
    key: null,
    status: 'idle',
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const current = queryRef.current;
    if (!key || !current) return;
    const controller = new AbortController();
    const at = current.mode === 'now' || !current.time ? floorToMinute(new Date()) : current.time;
    setState((prev) =>
      prev.key === key && prev.status === 'ready'
        ? { ...prev, refreshing: true }
        : { ...EMPTY, patterns: [], key, status: 'loading', searchedAt: at },
    );
    planTrips(
      {
        from: current.from,
        to: current.to,
        dateTime: at.toISOString(),
        arriveBy: current.mode === 'arrive',
        walkSpeed: current.walkSpeed,
        numTripPatterns: PATTERNS,
        includeCancelled: true,
        live: current.mode === 'now',
      },
      { signal: controller.signal },
    )
      .then((response) => {
        if (controller.signal.aborted) return;
        setState({
          ...EMPTY,
          key,
          status: 'ready',
          patterns: response.patterns,
          searchedAt: at,
          updatedAt: Date.now(),
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setState((prev) =>
          prev.key === key && prev.status === 'ready'
            ? { ...prev, refreshing: false }
            : { ...EMPTY, patterns: [], key, status: 'error', error: toPlanError(err), searchedAt: at },
        );
      });
    return () => controller.abort();
  }, [key, tick]);

  // "Jeg drar nå": keep the departures fresh while the tab is visible.
  const live = query?.mode === 'now';
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') setTick((t) => t + 1);
    }, SEARCH_POLL_MS);
    return () => window.clearInterval(timer);
  }, [live, key]);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  if (!key) {
    return { ...EMPTY, patterns: [], status: 'idle', refresh };
  }
  if (state.key !== key) {
    return { ...EMPTY, patterns: [], status: 'loading', refresh };
  }
  const { key: _key, ...rest } = state;
  return { ...rest, refresh };
}
