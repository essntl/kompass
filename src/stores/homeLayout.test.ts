import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_HOME_LAYOUT,
  HOME_WIDGET_IDS,
  addToLayout,
  allowedSize,
  cleanLayout,
  hiddenWidgetIds,
  isDefaultLayout,
  migrateHomeLayout,
  moveByInLayout,
  moveInLayout,
  useHomeLayoutStore,
} from './homeLayout';

const layout = () => useHomeLayoutStore.getState();

beforeEach(() => {
  layout().reset();
});

describe('home layout helpers', () => {
  it('replaces sizes a widget cannot take, and ignores junk from storage', () => {
    expect(allowedSize('quick-links', 'small')).toBe('large');
    expect(allowedSize('grades', 'huge')).toBe('small');
    expect(
      cleanLayout([
        { id: 'quick-links', size: 'small' },
        null,
        { id: 'grades' },
        { id: 'grades', size: 'large' },
        'travel',
      ]),
    ).toEqual([
      { id: 'quick-links', size: 'large' },
      { id: 'grades', size: 'small' },
    ]);
    expect(cleanLayout(undefined)).toEqual([]);
  });

  it('adds in the default size, never twice', () => {
    expect(addToLayout([], 'year-plan')).toEqual([{ id: 'year-plan', size: 'large' }]);
    expect(addToLayout([], 'exams', 'large')).toEqual([{ id: 'exams', size: 'large' }]);
    const once = addToLayout(DEFAULT_HOME_LAYOUT, 'travel');
    expect(once).toBe(DEFAULT_HOME_LAYOUT);
  });

  it('moves by one place and stops at the ends', () => {
    expect(moveByInLayout(DEFAULT_HOME_LAYOUT, 'travel', -1).map((w) => w.id)).toEqual([
      'travel',
      'next-class',
      'today',
      'reminders',
    ]);
    expect(moveByInLayout(DEFAULT_HOME_LAYOUT, 'next-class', -1)).toBe(DEFAULT_HOME_LAYOUT);
    expect(moveByInLayout(DEFAULT_HOME_LAYOUT, 'reminders', 1)).toBe(DEFAULT_HOME_LAYOUT);
    expect(moveInLayout(DEFAULT_HOME_LAYOUT, 'today', -5)[0]?.id).toBe('today');
  });

  it('lists the hidden widgets in catalogue order and knows the default', () => {
    expect(hiddenWidgetIds(DEFAULT_HOME_LAYOUT)).toEqual(
      HOME_WIDGET_IDS.filter((id) => !['next-class', 'travel', 'today', 'reminders'].includes(id)),
    );
    expect(hiddenWidgetIds([])).toEqual(HOME_WIDGET_IDS);
    expect(isDefaultLayout(DEFAULT_HOME_LAYOUT.map((w) => ({ ...w })))).toBe(true);
    expect(isDefaultLayout(moveByInLayout(DEFAULT_HOME_LAYOUT, 'travel', 1))).toBe(false);
  });

  it('replaces the placeholder layout from version 1 and cleans later versions', () => {
    const v1 = { widgets: [{ id: 'assessments', size: 'small' }, { id: 'quick-links', size: 'large' }] };
    expect(migrateHomeLayout(v1, 1).widgets).toEqual(DEFAULT_HOME_LAYOUT);
    expect(migrateHomeLayout({ widgets: [{ id: 'quick-links', size: 'small' }, { id: 'nope' }] }, 2).widgets).toEqual([
      { id: 'quick-links', size: 'large' },
    ]);
  });
});

describe('home layout store', () => {
  it('edits the layout: add, resize, move, remove, reset', () => {
    layout().addWidget('absence');
    expect(layout().widgets.at(-1)).toEqual({ id: 'absence', size: 'small' });
    layout().setWidgetSize('absence', 'large');
    layout().setWidgetSize('quick-links', 'small'); // not shown: nothing happens
    layout().moveWidgetBy('absence', -2);
    expect(layout().widgets.map((w) => w.id)).toEqual(['next-class', 'travel', 'absence', 'today', 'reminders']);
    expect(layout().widgets[2]).toEqual({ id: 'absence', size: 'large' });
    layout().removeWidget('next-class');
    layout().removeWidget('travel');
    expect(layout().widgets.map((w) => w.id)).toEqual(['absence', 'today', 'reminders']);
    layout().reset();
    expect(layout().widgets).toEqual(DEFAULT_HOME_LAYOUT);
  });

  it('refuses a size the widget does not have', () => {
    layout().addWidget('quick-links', 'small');
    expect(layout().widgets.at(-1)).toEqual({ id: 'quick-links', size: 'large' });
    layout().setWidgetSize('quick-links', 'small');
    expect(layout().widgets.at(-1)?.size).toBe('large');
  });

  it('can be emptied, and stays empty', () => {
    for (const { id } of [...layout().widgets]) layout().removeWidget(id);
    expect(layout().widgets).toEqual([]);
    layout().setLayout([]);
    expect(layout().widgets).toEqual([]);
  });
});
