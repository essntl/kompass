import { describe, expect, it } from 'vitest';
import {
  activeBottomPath,
  BOTTOM_NAV,
  FUTURE_NAV,
  MORE_NAV,
  SETTINGS_NAV,
  SIDEBAR_PRIMARY_NAV,
} from './navigation';

describe('navigation', () => {
  it('keeps five items in the bottom nav', () => {
    expect(BOTTOM_NAV.map((item) => item.label)).toEqual(['Hjem', 'Timeplan', 'Reise', 'Meldinger', 'Mer']);
  });

  it('puts Vurderinger after Meldinger in the sidebar', () => {
    expect(SIDEBAR_PRIMARY_NAV.map((item) => item.path)).toEqual([
      '/',
      '/timeplan',
      '/reise',
      '/meldinger',
      '/vurderinger',
    ]);
    expect(MORE_NAV.every((item) => item.description)).toBe(true);
  });

  it('lists Videre utdanning first on "Mer" and after Lærlingplass in "Veien videre"', () => {
    expect(MORE_NAV.map((item) => item.path).slice(0, 2)).toEqual(['/videre-utdanning', '/vurderinger']);
    expect(FUTURE_NAV.map((item) => item.path)).toEqual([
      '/info',
      '/portefolje',
      '/laerlingplass',
      '/videre-utdanning',
    ]);
  });

  it('lists every destination once in the sidebar, each with its own icon', () => {
    const sidebar = [...SIDEBAR_PRIMARY_NAV, ...FUTURE_NAV, SETTINGS_NAV];
    expect(sidebar).toHaveLength(10);
    expect(new Set(sidebar.map((item) => item.path)).size).toBe(10);
    expect(new Set(sidebar.map((item) => item.icon)).size).toBe(10);
  });

  it('highlights "Mer" on mobile for pages outside the four tabs and their detail pages', () => {
    expect(activeBottomPath('/vurderinger')).toBe('/mer');
    expect(activeBottomPath('/vurderinger/a-matte-likninger')).toBe('/mer');
    expect(activeBottomPath('/videre-utdanning')).toBe('/mer');
    expect(activeBottomPath('/videre-utdanning/vg2-kuben-tp-industriteknologi')).toBe('/mer');
    expect(activeBottomPath('/meldinger/th-amir')).toBe('/meldinger');
  });
});
