import { describe, expect, it } from 'vitest';
import { DEFAULT_HOME_LAYOUT, cleanLayout, moveInLayout, useHomeLayoutStore } from './homeLayout';
import { resetDemoData } from './reset';
import { useSettingsStore } from './settings';
import { useStudiesStore } from './studies';
import { mergeOverride, useTravelStore } from './travel';

describe('home layout store', () => {
  const layout = () => useHomeLayoutStore.getState();

  it('adds, resizes, moves and removes widgets', () => {
    layout().reset();
    layout().addWidget('saved-studies', 'small');
    layout().addWidget('saved-studies'); // already shown
    expect(layout().widgets.filter((w) => w.id === 'saved-studies')).toEqual([{ id: 'saved-studies', size: 'small' }]);
    layout().setWidgetSize('saved-studies', 'large');
    layout().moveWidget('saved-studies', 0);
    expect(layout().widgets[0]).toEqual({ id: 'saved-studies', size: 'large' });
    layout().removeWidget('saved-studies');
    expect(layout().widgets).toEqual(DEFAULT_HOME_LAYOUT);
  });

  it('cleans unknown and duplicate ids, and clamps moves', () => {
    expect(
      cleanLayout([
        { id: 'travel', size: 'large' },
        { id: 'travel', size: 'small' },
        { id: 'nope' as never, size: 'small' },
      ]),
    ).toEqual([{ id: 'travel', size: 'large' }]);
    const moved = moveInLayout(DEFAULT_HOME_LAYOUT, 'next-class', 99);
    expect(moved.at(-1)?.id).toBe('next-class');
    expect(moveInLayout(DEFAULT_HOME_LAYOUT, 'exams', 0)).toBe(DEFAULT_HOME_LAYOUT);
  });
});

describe('travel store', () => {
  const travel = () => useTravelStore.getState();

  it('merges and clears day overrides', () => {
    travel().reset();
    travel().setOverride('2026-11-27', { leaveSchoolAt: '13:00' });
    travel().setOverride('2026-11-27', { placeId: 'place-pappa' });
    expect(travel().overrides['2026-11-27']).toEqual({ leaveSchoolAt: '13:00', placeId: 'place-pappa' });
    travel().setOverride('2026-11-27', { leaveSchoolAt: undefined });
    expect(travel().overrides['2026-11-27']).toEqual({ placeId: 'place-pappa' });
    travel().clearOverride('2026-11-27');
    expect(travel().overrides).toEqual({});
  });

  it('drops a day when its last field is removed, and prunes old days', () => {
    expect(mergeOverride({ '2026-11-27': { leaveSchoolAt: '13:00' } }, '2026-11-27', { leaveSchoolAt: undefined })).toEqual({});
    travel().setOverride('2026-11-26', { leaveSchoolAt: '12:00' });
    travel().setOverride('2026-11-27', { leaveSchoolAt: '13:00' });
    travel().pruneBefore('2026-11-27');
    expect(Object.keys(travel().overrides)).toEqual(['2026-11-27']);
  });
});

describe('studies store', () => {
  it('toggles saved ids, newest first', () => {
    const studies = () => useStudiesStore.getState();
    studies().reset();
    studies().toggleSaved('a');
    studies().toggleSaved('b');
    expect(studies().savedIds).toEqual(['b', 'a']);
    studies().toggleSaved('a');
    expect(studies().savedIds).toEqual(['b']);
  });
});

describe('resetDemoData', () => {
  it('also resets the phase 4 stores and the saved places', async () => {
    useHomeLayoutStore.getState().removeWidget('travel');
    useTravelStore.getState().setOverride('2026-11-27', { leaveSchoolAt: '13:00' });
    useStudiesStore.getState().toggleSaved('x');
    useSettingsStore.getState().removePlace('place-pappa');
    await resetDemoData();
    expect(useHomeLayoutStore.getState().widgets).toEqual(DEFAULT_HOME_LAYOUT);
    expect(useTravelStore.getState().overrides).toEqual({});
    expect(useStudiesStore.getState().savedIds).toEqual([]);
    expect(useSettingsStore.getState().places).toHaveLength(3);
  });
});
