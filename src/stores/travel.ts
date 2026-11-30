import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ISODate } from '@shared/types';
import { safeJSONStorage } from './persist';

/**
 * Travel choices that only hold for one day. Owner: stream B (travel).
 * Foundation version: data and actions only.
 */
export interface DayOverride {
  /** Saved place the day starts and ends at, instead of `placeForDate`. */
  placeId?: string;
  /** `HH:mm`: "done earlier" / "staying longer" – when the student leaves school instead of after the last class. */
  leaveSchoolAt?: string;
}

export interface TravelState {
  /** Keyed by date (`YYYY-MM-DD`). */
  overrides: Record<ISODate, DayOverride>;

  /** Merges into the override for the date; `undefined` fields are removed. */
  setOverride: (date: ISODate, patch: Partial<DayOverride>) => void;
  clearOverride: (date: ISODate) => void;
  /** Removes overrides for dates before `today`. */
  pruneBefore: (today: ISODate) => void;
  reset: () => void;
}

/** Pure merge used by `setOverride`: drops undefined fields, and the day when nothing is left. */
export function mergeOverride(
  overrides: Record<ISODate, DayOverride>,
  date: ISODate,
  patch: Partial<DayOverride>,
): Record<ISODate, DayOverride> {
  const merged: DayOverride = { ...overrides[date], ...patch };
  for (const key of Object.keys(merged) as Array<keyof DayOverride>) {
    if (merged[key] === undefined) delete merged[key];
  }
  const next = { ...overrides };
  if (Object.keys(merged).length === 0) delete next[date];
  else next[date] = merged;
  return next;
}

export const useTravelStore = create<TravelState>()(
  persist(
    (set) => ({
      overrides: {},
      setOverride: (date, patch) => set((s) => ({ overrides: mergeOverride(s.overrides, date, patch) })),
      clearOverride: (date) =>
        set((s) => {
          const next = { ...s.overrides };
          delete next[date];
          return { overrides: next };
        }),
      pruneBefore: (today) =>
        set((s) => ({
          overrides: Object.fromEntries(Object.entries(s.overrides).filter(([date]) => date >= today)),
        })),
      reset: () => set({ overrides: {} }),
    }),
    { name: 'kompass:travel', version: 1, storage: safeJSONStorage<TravelState>() },
  ),
);

export function useDayOverride(date: ISODate): DayOverride | undefined {
  return useTravelStore((s) => s.overrides[date]);
}
