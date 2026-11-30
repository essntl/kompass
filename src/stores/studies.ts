import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { clampAverage } from '@/features/studies/logic/average';
import { DEFAULT_FILTERS, type StudyFilters } from '@/features/studies/logic/list';
import { safeJSONStorage } from './persist';

/**
 * "Videre utdanning". Owner: stream D. Ids belong to `src/data/seed/studies.ts`.
 *
 * Persisted: saved studies, the manually entered average, and the list filters.
 * Not persisted: the "Hva om?" values, so a reload always starts from "Ditt snitt".
 */
export interface StudiesState {
  savedIds: string[];
  /** The average the student typed in (1–6, one decimal); used when there are no grades. */
  manualAverage: number | null;
  /** True when the student chose their own average over the one from "Vurderinger". */
  preferManual: boolean;
  filters: StudyFilters;
  /** "Hva om?" average; null = use "Ditt snitt". */
  whatIfAverage: number | null;
  /** "Hva om jeg tar påbygg?" */
  whatIfPabygg: boolean;

  /** Saves or unsaves; newly saved ids go first. */
  toggleSaved: (id: string) => void;
  /** Sets (or clears with null) the typed average and switches to it. */
  setManualAverage: (value: number | null) => void;
  setPreferManual: (prefer: boolean) => void;
  setFilters: (patch: Partial<StudyFilters>) => void;
  resetFilters: () => void;
  setWhatIfAverage: (value: number | null) => void;
  setWhatIfPabygg: (on: boolean) => void;
  /** Clears both "Hva om?" values. */
  resetWhatIf: () => void;
  reset: () => void;
}

type PersistedStudies = Pick<StudiesState, 'savedIds' | 'manualAverage' | 'preferManual' | 'filters'>;

const initial = () => ({
  savedIds: [] as string[],
  manualAverage: null as number | null,
  preferManual: false,
  filters: { ...DEFAULT_FILTERS },
  whatIfAverage: null as number | null,
  whatIfPabygg: false,
});

export const useStudiesStore = create<StudiesState>()(
  persist(
    (set) => ({
      ...initial(),
      toggleSaved: (id) =>
        set((s) => ({
          savedIds: s.savedIds.includes(id) ? s.savedIds.filter((x) => x !== id) : [id, ...s.savedIds],
        })),
      setManualAverage: (value) =>
        set(
          value === null
            ? { manualAverage: null, preferManual: false }
            : { manualAverage: clampAverage(value), preferManual: true },
        ),
      setPreferManual: (preferManual) => set({ preferManual }),
      setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
      resetFilters: () => set((s) => ({ filters: { ...DEFAULT_FILTERS, sort: s.filters.sort } })),
      setWhatIfAverage: (value) => set({ whatIfAverage: value === null ? null : clampAverage(value) }),
      setWhatIfPabygg: (whatIfPabygg) => set({ whatIfPabygg }),
      resetWhatIf: () => set({ whatIfAverage: null, whatIfPabygg: false }),
      reset: () => set(initial()),
    }),
    {
      name: 'kompass:studies',
      version: 2,
      storage: safeJSONStorage<PersistedStudies>(),
      partialize: (s): PersistedStudies => ({
        savedIds: s.savedIds,
        manualAverage: s.manualAverage,
        preferManual: s.preferManual,
        filters: s.filters,
      }),
      migrate: (persisted) => migrateStudies(persisted),
      merge: (persisted, current) => ({ ...current, ...migrateStudies(persisted) }),
    },
  ),
);

/** Any older or partial persisted shape → a valid one (v1 had only `savedIds`). Pure. */
export function migrateStudies(persisted: unknown): PersistedStudies {
  const p = (persisted ?? {}) as Partial<PersistedStudies>;
  const manual = typeof p.manualAverage === 'number' ? clampAverage(p.manualAverage) : null;
  return {
    savedIds: Array.isArray(p.savedIds) ? p.savedIds.filter((id): id is string => typeof id === 'string') : [],
    manualAverage: manual,
    preferManual: manual !== null && p.preferManual === true,
    filters: { ...DEFAULT_FILTERS, ...(p.filters ?? {}) },
  };
}

export function useIsStudySaved(id: string): boolean {
  return useStudiesStore((s) => s.savedIds.includes(id));
}
