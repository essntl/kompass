import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeJSONStorage } from '@/stores/persist';
import { DEFAULT_FILTERS, type ListingFilters } from './logic/filters';
import type { TailorChips, TailorChoice } from './logic/match';

/**
 * Feature-local UI state for Lærlingplass.
 *  - `filters` live in memory only, so they survive opening a listing and coming back.
 *  - `drafts` (one unfinished application per listing) and `saveHintShown` are persisted,
 *    so closing the apply sheet – or the app – never throws away a half-written text.
 *  - `tailor` (the programme/area chips the student removed or kept) is persisted with the
 *    profile it was made for; `resolveTailor` re-applies the tailored view when the profile
 *    changes. "Tilbakestill demodata" removes this key, so it starts tailored again.
 */

export type ApplyStep = 'entries' | 'text' | 'review';

export interface ApplyDraft {
  entryIds: string[];
  text: string;
  step: ApplyStep;
  /** True when the current text started as an AI draft that came from mock mode. */
  mock?: boolean;
}

export const EMPTY_DRAFT: ApplyDraft = { entryIds: [], text: '', step: 'entries' };

export interface ApprenticeshipUiState {
  filters: ListingFilters;
  drafts: Record<string, ApplyDraft>;
  /** The first save shows a toast explaining where the deadline shows up. */
  saveHintShown: boolean;
  tailor: TailorChoice | null;

  setFilters: (patch: Partial<ListingFilters>) => void;
  /** Stores the tailored-view chips for the profile identified by `profileKey`. */
  setTailor: (chips: TailorChips, profileKey: string) => void;
  /** Clears every narrowing filter and the search; keeps the sort order and the Alle/Lagret view. */
  resetFilters: () => void;
  updateDraft: (listingId: string, patch: Partial<ApplyDraft>) => void;
  clearDraft: (listingId: string) => void;
  markSaveHintShown: () => void;
}

type PersistedUi = Pick<ApprenticeshipUiState, 'drafts' | 'saveHintShown' | 'tailor'>;

export const useApprenticeshipUi = create<ApprenticeshipUiState>()(
  persist(
    (set) => ({
      filters: DEFAULT_FILTERS,
      drafts: {},
      saveHintShown: false,
      tailor: null,

      setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
      setTailor: (chips, profileKey) => set({ tailor: { ...chips, profileKey } }),
      resetFilters: () =>
        set((s) => ({ filters: { ...DEFAULT_FILTERS, sort: s.filters.sort, savedOnly: s.filters.savedOnly } })),
      updateDraft: (listingId, patch) =>
        set((s) => ({
          drafts: { ...s.drafts, [listingId]: { ...EMPTY_DRAFT, ...s.drafts[listingId], ...patch } },
        })),
      clearDraft: (listingId) =>
        set((s) => {
          if (!(listingId in s.drafts)) return s;
          const drafts = { ...s.drafts };
          delete drafts[listingId];
          return { drafts };
        }),
      markSaveHintShown: () => set({ saveHintShown: true }),
    }),
    {
      name: 'kompass:apprenticeships-ui',
      // v2 added `tailor`; v1 data keeps its drafts and starts with the tailored view.
      version: 2,
      migrate: (persisted) => ({ tailor: null, ...(persisted as object) }) as PersistedUi,
      storage: safeJSONStorage<PersistedUi>(),
      partialize: (s) => ({ drafts: s.drafts, saveHintShown: s.saveHintShown, tailor: s.tailor }),
    },
  ),
);

export function useDraft(listingId: string | undefined): ApplyDraft {
  return useApprenticeshipUi((s) => (listingId ? s.drafts[listingId] : undefined) ?? EMPTY_DRAFT);
}
