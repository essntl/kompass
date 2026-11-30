import type { WidgetSize } from '@shared/types';
import type { HomeWidget, HomeWidgetId } from '@/stores/homeLayout';

/** Grid columns on Hjem: two on a phone or tablet, three on desktop. */
export const MOBILE_COLUMNS = 2;
export const DESKTOP_COLUMNS = 3;

export interface PlacedWidget extends HomeWidget {
  /** Columns the widget spans in the grid. */
  span: number;
}

/** Columns a size asks for: small takes one, large takes all but one (at least two). */
export function preferredSpan(size: WidgetSize, columns: number): number {
  if (size === 'small') return 1;
  return Math.min(columns, Math.max(2, columns - 1));
}

/**
 * Lays the widgets out in reading order, row by row, without reordering anything (the
 * focus order always matches what the student sees). When the next widget does not fit
 * in what is left of a row, the last widget in that row grows to fill it, so there are
 * never holes: a small widget with no small neighbour simply gets the full width.
 */
export function packWidgets(widgets: HomeWidget[], columns: number): PlacedWidget[] {
  const placed: PlacedWidget[] = [];
  let used = 0;

  const closeRow = () => {
    const last = placed[placed.length - 1];
    if (last && used > 0 && used < columns) last.span += columns - used;
    used = 0;
  };

  for (const widget of widgets) {
    const span = Math.min(columns, preferredSpan(widget.size, columns));
    if (used + span > columns) closeRow();
    placed.push({ ...widget, span });
    used += span;
    if (used === columns) used = 0;
  }
  closeRow();
  return placed;
}

/** Rows of a packed layout (for tests and for reasoning about the grid). */
export function rowsOf(placed: PlacedWidget[], columns: number): HomeWidgetId[][] {
  const rows: HomeWidgetId[][] = [];
  let used = columns;
  for (const widget of placed) {
    if (used + widget.span > columns) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1]!.push(widget.id);
    used += widget.span;
  }
  return rows;
}
