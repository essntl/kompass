import { describe, expect, it } from 'vitest';
import { DEFAULT_HOME_LAYOUT, HOME_WIDGET_IDS, WIDGET_SIZE_RULES } from '@/stores/homeLayout';
import { canResize, WIDGET_GROUPS, WIDGET_INFO, widgetsByGroup } from './catalog';
import { WIDGETS } from './registry';

describe('widget registry', () => {
  it('describes every widget id exactly once', () => {
    expect(Object.keys(WIDGET_INFO).sort()).toEqual([...HOME_WIDGET_IDS].sort());
    expect(Object.keys(WIDGET_SIZE_RULES).sort()).toEqual([...HOME_WIDGET_IDS].sort());
    expect(Object.keys(WIDGETS).sort()).toEqual([...HOME_WIDGET_IDS].sort());
    for (const id of HOME_WIDGET_IDS) {
      expect(WIDGET_INFO[id].id).toBe(id);
      expect(typeof WIDGETS[id].Component).toBe('function');
      expect(typeof WIDGETS[id].Preview).toBe('function');
      expect(WIDGETS[id].icon).toBeTruthy();
    }
  });

  it('has sizes that make sense', () => {
    for (const id of HOME_WIDGET_IDS) {
      const rule = WIDGET_SIZE_RULES[id];
      expect(rule.sizes.length).toBeGreaterThan(0);
      expect(rule.sizes).toContain(rule.defaultSize);
      // Every size it can take has a hint for edit mode.
      for (const size of rule.sizes) expect(WIDGET_INFO[id].sizeHints[size]).toBeTruthy();
    }
    expect(canResize('quick-links')).toBe(false);
    expect(canResize('next-class')).toBe(true);
  });

  it('has short titles that fit a small widget, and one-sentence descriptions', () => {
    for (const id of HOME_WIDGET_IDS) {
      const { title, description } = WIDGET_INFO[id];
      expect(title.length).toBeLessThanOrEqual(16);
      expect(description).toMatch(/^[A-ZÆØÅ].*\.$/);
      expect(description).not.toMatch(/!/);
    }
  });

  it('uses the same name in the add sheet as on the widget itself', () => {
    // The widgets render their own headings; these must match the catalogue.
    expect(WIDGET_INFO['saved-studies'].title).toBe('Lagrede studier');
    expect(WIDGET_INFO['saved-studies'].description).toContain('Videre utdanning');
    expect(WIDGET_INFO['saved-listings'].title).toBe('Lærlingplasser');
  });

  it('puts every widget in exactly one group of the add sheet', () => {
    const grouped = widgetsByGroup().flatMap((g) => g.ids);
    expect(grouped.sort()).toEqual([...HOME_WIDGET_IDS].sort());
    for (const { group } of widgetsByGroup()) expect(WIDGET_GROUPS).toContain(group);
  });

  it('starts calm: 3–4 widgets with the next class, travel, today and one reminder card', () => {
    expect(DEFAULT_HOME_LAYOUT.length).toBeGreaterThanOrEqual(3);
    expect(DEFAULT_HOME_LAYOUT.length).toBeLessThanOrEqual(4);
    expect(DEFAULT_HOME_LAYOUT.map((w) => w.id)).toEqual(['next-class', 'travel', 'today', 'reminders']);
    // The reminder card shows one reminder.
    expect(DEFAULT_HOME_LAYOUT.find((w) => w.id === 'reminders')?.size).toBe('small');
    for (const widget of DEFAULT_HOME_LAYOUT) {
      expect(WIDGET_SIZE_RULES[widget.id].sizes).toContain(widget.size);
    }
  });
});
