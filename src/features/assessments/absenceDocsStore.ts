import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { newId } from '@/lib/id';
import { safeJSONStorage } from '@/stores/persist';

export type DocumentationKind = 'lege' | 'tannlege' | 'forerkort' | 'skole';

export const DOCUMENTATION_KINDS: readonly DocumentationKind[] = ['lege', 'tannlege', 'forerkort', 'skole'];

export const DOCUMENTATION_KIND_LABELS: Record<DocumentationKind, string> = {
  lege: 'Legeerklæring',
  tannlege: 'Tannlege eller helse',
  forerkort: 'Førerkort / oppkjøring',
  skole: 'Skolerelatert',
};

export interface AbsenceDocumentation {
  id: string;
  subjectId: string;
  kind: DocumentationKind;
  /** Whole 45-minute lessons covered by this documentation. */
  lessons: number;
  note?: string;
  createdAt: string;
}

export interface AbsenceDocsState {
  items: AbsenceDocumentation[];
  addDocumentation: (entry: Omit<AbsenceDocumentation, 'id' | 'createdAt'>) => AbsenceDocumentation;
  removeDocumentation: (id: string) => void;
  reset: () => void;
}

/**
 * Local demo storage for absence documentation added from the Fravær tab.
 * Persisted under `kompass:absence-docs` so `resetDemoData` clears it automatically.
 */
export const useAbsenceDocsStore = create<AbsenceDocsState>()(
  persist(
    (set) => ({
      items: [],
      addDocumentation: (entry) => {
        const created: AbsenceDocumentation = {
          ...entry,
          id: newId('doc'),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ items: [created, ...state.items] }));
        return created;
      },
      removeDocumentation: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      reset: () => set({ items: [] }),
    }),
    {
      name: 'kompass:absence-docs',
      version: 1,
      storage: safeJSONStorage<AbsenceDocsState>(),
    },
  ),
);
