import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WidgetSize } from '@shared/types';
import { safeJSONStorage } from './persist';

/**
 * The customisable home screen: which widgets are shown, in which order and size.
 * Owner: stream A (home). Edits apply immediately and persist (`kompass:home`); the
 * home page's edit mode only decides how the list is shown.
 */
export type HomeWidgetId =
  | 'next-class'
  | 'travel'
  | 'today'
  | 'reminders'
  | 'assessments'
  | 'grades'
  | 'absence'
  | 'exams'
  | 'year-plan'
  | 'saved-listings'
  | 'quick-links'
  | 'portfolio'
  | 'saved-studies';

export const HOME_WIDGET_IDS: HomeWidgetId[] = [
  'next-class',
  'travel',
  'today',
  'reminders',
  'assessments',
  'grades',
  'absence',
  'exams',
  'year-plan',
  'saved-listings',
  'quick-links',
  'portfolio',
  'saved-studies',
];

export interface HomeWidget {
  id: HomeWidgetId;
  size: WidgetSize;
}

export interface WidgetSizeRule {
  /** Sizes the widget can be shown in, small first. */
  sizes: readonly WidgetSize[];
  /** The size a widget gets when it is added. */
  defaultSize: WidgetSize;
}

const BOTH: readonly WidgetSize[] = ['small', 'large'];

/**
 * Which sizes make sense per widget. Small widgets answer one question with one number;
 * large ones add the list behind it. Quick links are a list by nature, so large only.
 */
export const WIDGET_SIZE_RULES: Record<HomeWidgetId, WidgetSizeRule> = {
  'next-class': { sizes: BOTH, defaultSize: 'large' },
  travel: { sizes: BOTH, defaultSize: 'small' },
  today: { sizes: BOTH, defaultSize: 'large' },
  reminders: { sizes: BOTH, defaultSize: 'small' },
  assessments: { sizes: BOTH, defaultSize: 'large' },
  grades: { sizes: BOTH, defaultSize: 'small' },
  absence: { sizes: BOTH, defaultSize: 'small' },
  exams: { sizes: BOTH, defaultSize: 'small' },
  'year-plan': { sizes: BOTH, defaultSize: 'large' },
  'saved-listings': { sizes: BOTH, defaultSize: 'large' },
  'quick-links': { sizes: ['large'], defaultSize: 'large' },
  portfolio: { sizes: BOTH, defaultSize: 'small' },
  'saved-studies': { sizes: BOTH, defaultSize: 'small' },
};

/**
 * Calm by default (product spec): the next class with its countdown, when to leave, the
 * day's classes and one reminder. On desktop this packs as two rows of large + small.
 */
export const DEFAULT_HOME_LAYOUT: HomeWidget[] = [
  { id: 'next-class', size: 'large' },
  { id: 'travel', size: 'small' },
  { id: 'today', size: 'large' },
  { id: 'reminders', size: 'small' },
];

export interface HomeLayoutState {
  /** Shown widgets in order. Each id appears at most once. */
  widgets: HomeWidget[];

  /** Replaces the layout (drops unknown and duplicate ids, fixes sizes). */
  setLayout: (widgets: HomeWidget[]) => void;
  /** Appends a widget that is not shown yet, in its default size unless given. */
  addWidget: (id: HomeWidgetId, size?: WidgetSize) => void;
  removeWidget: (id: HomeWidgetId) => void;
  /** Ignored when the widget cannot be shown in that size. */
  setWidgetSize: (id: HomeWidgetId, size: WidgetSize) => void;
  /** Moves a shown widget to `toIndex` (clamped). */
  moveWidget: (id: HomeWidgetId, toIndex: number) => void;
  /** Moves a shown widget one or more places up (negative) or down (positive). */
  moveWidgetBy: (id: HomeWidgetId, delta: number) => void;
  reset: () => void;
}

export function isHomeWidgetId(value: unknown): value is HomeWidgetId {
  return typeof value === 'string' && (HOME_WIDGET_IDS as string[]).includes(value);
}

/** The size if the widget allows it, otherwise its default size. */
export function allowedSize(id: HomeWidgetId, size: unknown): WidgetSize {
  const rule = WIDGET_SIZE_RULES[id];
  return rule.sizes.includes(size as WidgetSize) ? (size as WidgetSize) : rule.defaultSize;
}

/**
 * Drops unknown and duplicate widget ids (keeping the first occurrence) and replaces
 * sizes a widget does not support. Safe on anything read back from storage.
 */
export function cleanLayout(widgets: unknown): HomeWidget[] {
  if (!Array.isArray(widgets)) return [];
  const seen = new Set<HomeWidgetId>();
  const result: HomeWidget[] = [];
  for (const item of widgets) {
    const id = (item as Partial<HomeWidget> | null)?.id;
    if (!isHomeWidgetId(id) || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, size: allowedSize(id, (item as Partial<HomeWidget>).size) });
  }
  return result;
}

/** Pure move used by `moveWidget`. Returns the same array when nothing moves. */
export function moveInLayout(widgets: HomeWidget[], id: HomeWidgetId, toIndex: number): HomeWidget[] {
  const from = widgets.findIndex((w) => w.id === id);
  if (from < 0) return widgets;
  const target = Math.max(0, Math.min(toIndex, widgets.length - 1));
  if (target === from) return widgets;
  const next = [...widgets];
  const [moved] = next.splice(from, 1);
  next.splice(target, 0, moved!);
  return next;
}

/** Pure relative move used by `moveWidgetBy` (the up/down buttons). */
export function moveByInLayout(widgets: HomeWidget[], id: HomeWidgetId, delta: number): HomeWidget[] {
  const from = widgets.findIndex((w) => w.id === id);
  if (from < 0) return widgets;
  return moveInLayout(widgets, id, from + delta);
}

/** Pure add used by `addWidget`. */
export function addToLayout(widgets: HomeWidget[], id: HomeWidgetId, size?: WidgetSize): HomeWidget[] {
  if (widgets.some((w) => w.id === id)) return widgets;
  return [...widgets, { id, size: allowedSize(id, size) }];
}

/** Widgets that are not on the home screen, in catalogue order. */
export function hiddenWidgetIds(widgets: HomeWidget[]): HomeWidgetId[] {
  const shown = new Set(widgets.map((w) => w.id));
  return HOME_WIDGET_IDS.filter((id) => !shown.has(id));
}

/** True when the layout is exactly the default (order and sizes). */
export function isDefaultLayout(widgets: HomeWidget[]): boolean {
  return (
    widgets.length === DEFAULT_HOME_LAYOUT.length &&
    widgets.every((w, i) => w.id === DEFAULT_HOME_LAYOUT[i]!.id && w.size === DEFAULT_HOME_LAYOUT[i]!.size)
  );
}

const defaults = () => ({ widgets: DEFAULT_HOME_LAYOUT.map((w) => ({ ...w })) });

/**
 * Version 1 was the foundation's placeholder (seven widgets, never shown to anyone), so
 * it is replaced by the calm default instead of kept.
 */
export function migrateHomeLayout(persisted: unknown, version: number): { widgets: HomeWidget[] } {
  if (version < 2) return defaults();
  return { widgets: cleanLayout((persisted as { widgets?: unknown } | null)?.widgets) };
}

export const useHomeLayoutStore = create<HomeLayoutState>()(
  persist(
    (set) => ({
      ...defaults(),
      setLayout: (widgets) => set({ widgets: cleanLayout(widgets) }),
      addWidget: (id, size) => set((s) => ({ widgets: addToLayout(s.widgets, id, size) })),
      removeWidget: (id) => set((s) => ({ widgets: s.widgets.filter((w) => w.id !== id) })),
      setWidgetSize: (id, size) =>
        set((s) => ({
          widgets: s.widgets.map((w) => (w.id === id ? { ...w, size: allowedSize(id, size) } : w)),
        })),
      moveWidget: (id, toIndex) => set((s) => ({ widgets: moveInLayout(s.widgets, id, toIndex) })),
      moveWidgetBy: (id, delta) => set((s) => ({ widgets: moveByInLayout(s.widgets, id, delta) })),
      reset: () => set(defaults()),
    }),
    {
      name: 'kompass:home',
      version: 2,
      storage: safeJSONStorage<HomeLayoutState>(),
      partialize: (s) => ({ widgets: s.widgets }) as HomeLayoutState,
      migrate: (persisted, version) => migrateHomeLayout(persisted, version) as HomeLayoutState,
      // Whatever is stored, the screen only ever sees known ids in allowed sizes.
      merge: (persisted, current) => ({
        ...current,
        widgets: cleanLayout((persisted as { widgets?: unknown } | null)?.widgets ?? current.widgets),
      }),
    },
  ),
);
