import { describe, expect, it } from 'vitest';
import { DEFAULT_HOME_LAYOUT, type HomeWidget } from '@/stores/homeLayout';
import { DESKTOP_COLUMNS, MOBILE_COLUMNS, packWidgets, preferredSpan, rowsOf } from './layout';

const w = (id: HomeWidget['id'], size: HomeWidget['size']): HomeWidget => ({ id, size });

describe('packWidgets', () => {
  it('asks one column for small and all but one (at least two) for large', () => {
    expect(preferredSpan('small', 2)).toBe(1);
    expect(preferredSpan('large', 2)).toBe(2);
    expect(preferredSpan('large', 3)).toBe(2);
  });

  it('pairs neighbouring small widgets on a phone and widens a lone one', () => {
    const placed = packWidgets(
      [w('next-class', 'large'), w('absence', 'small'), w('grades', 'small'), w('exams', 'small'), w('today', 'large')],
      MOBILE_COLUMNS,
    );
    expect(placed.map((p) => p.span)).toEqual([2, 1, 1, 2, 2]);
    expect(rowsOf(placed, MOBILE_COLUMNS)).toEqual([['next-class'], ['absence', 'grades'], ['exams'], ['today']]);
  });

  it('packs the default layout as large + small rows on desktop', () => {
    const placed = packWidgets(DEFAULT_HOME_LAYOUT, DESKTOP_COLUMNS);
    expect(rowsOf(placed, DESKTOP_COLUMNS)).toEqual([
      ['next-class', 'travel'],
      ['today', 'reminders'],
    ]);
    expect(placed.map((p) => p.span)).toEqual([2, 1, 2, 1]);
  });

  it('never leaves a hole: the last widget of a short row fills it', () => {
    const placed = packWidgets([w('today', 'large'), w('year-plan', 'large'), w('grades', 'small')], DESKTOP_COLUMNS);
    expect(placed.map((p) => p.span)).toEqual([3, 2, 1]);
    for (const row of rowsOf(placed, DESKTOP_COLUMNS)) {
      const total = row.reduce((sum, id) => sum + placed.find((p) => p.id === id)!.span, 0);
      expect(total).toBe(DESKTOP_COLUMNS);
    }
  });

  it('keeps the order and handles an empty layout', () => {
    const layout = [w('grades', 'small'), w('today', 'large'), w('exams', 'small')];
    expect(packWidgets(layout, DESKTOP_COLUMNS).map((p) => p.id)).toEqual(['grades', 'today', 'exams']);
    expect(packWidgets([], MOBILE_COLUMNS)).toEqual([]);
  });

  it('does not change the input', () => {
    const layout = [w('grades', 'small')];
    packWidgets(layout, MOBILE_COLUMNS);
    expect(layout).toEqual([{ id: 'grades', size: 'small' }]);
  });
});
