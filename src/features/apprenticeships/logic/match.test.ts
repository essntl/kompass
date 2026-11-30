import { describe, expect, it } from 'vitest';
import type { Listing } from '@shared/types';
import { SEED_HOME } from '@/data/seed/places';
import { buildSeedListings, listingPlace } from '@/data/seed/listings';
import { DEFAULT_FILTERS, groupListings } from './filters';
import {
  buildMatches,
  compareMatches,
  countMatches,
  distanceBand,
  formatDistance,
  haversineKm,
  inScope,
  matchListing,
  profileKey,
  resolveTailor,
  tailorScope,
  tradeRelation,
  type MatchProfile,
} from './match';

// Monday 16 November 2026, noon local time.
const NOW = new Date(2026, 10, 16, 12, 0);

const TORSHOV = { lat: 59.93343, lon: 10.763308 };
const HELSFYR = { lat: 59.9126, lon: 10.8003 }; // ~3 km
const LILLESTROM = { lat: 59.9727, lon: 11.0398 }; // ~16 km
const DRAMMEN = { lat: 59.7362, lon: 10.2258 }; // ~37 km
const BERGEN = { lat: 60.3913, lon: 5.3221 }; // ~305 km

const SARA: MatchProfile = { programmeId: 'tp', areaId: 'tp-industriteknologi', home: TORSHOV };

const listing = (trade: string, deadline = '2026-11-28'): Pick<Listing, 'trade' | 'deadline'> => ({ trade, deadline });
const match = (trade: string, place: { lat: number; lon: number } | null = HELSFYR, deadline?: string, profile = SARA) =>
  matchListing(listing(trade, deadline), profile, { now: NOW, place });

describe('distance', () => {
  it('measures straight-line kilometres', () => {
    expect(haversineKm(TORSHOV, TORSHOV)).toBe(0);
    expect(haversineKm(TORSHOV, BERGEN)).toBeGreaterThan(290);
    expect(haversineKm(TORSHOV, BERGEN)).toBeLessThan(320);
    expect(haversineKm(TORSHOV, LILLESTROM)).toBeCloseTo(haversineKm(LILLESTROM, TORSHOV));
  });

  it('bands the distance and formats it', () => {
    expect(distanceBand(25)).toBe('near');
    expect(distanceBand(25.1)).toBe('commute');
    expect(distanceBand(60)).toBe('commute');
    expect(distanceBand(61)).toBe('far');
    expect(formatDistance(0.4)).toBe('under 1 km hjemmefra');
    expect(formatDistance(6.4)).toBe('6 km hjemmefra');
  });
});

describe('tradeRelation', () => {
  it('finds the area, the programme, direct trades and kryssløp', () => {
    expect(tradeRelation('Industrimekaniker', 'tp', 'tp-industriteknologi').relation).toBe('area');
    expect(tradeRelation('Bilmekaniker, lette kjøretøy', 'tp', 'tp-industriteknologi').relation).toBe('programme');
    expect(tradeRelation('Automatiker', 'tp', 'tp-industriteknologi').relation).toBe('crossover');
    expect(tradeRelation('Stillasbygger', 'ba', 'ba-tomrer').relation).toBe('direct');
    expect(tradeRelation('Kokk', 'tp', 'tp-industriteknologi').relation).toBe('none');
  });

  it('treats a chosen kryssløp area as the student’s own area', () => {
    expect(tradeRelation('Automatiker', 'tp', 'el-automatisering').relation).toBe('area');
    expect(tradeRelation('Industrimekaniker', 'tp', 'el-automatisering').relation).toBe('programme');
  });

  it('has nothing to match without a known programme', () => {
    expect(tradeRelation('Industrimekaniker', '', null).relation).toBe('none');
    expect(tradeRelation('Industrimekaniker', 'xx', null).relation).toBe('none');
  });
});

describe('matchListing', () => {
  it('is a strong match for a trade in the chosen area close to home', () => {
    const m = match('Industrimekaniker');
    expect(m.level).toBe('strong');
    expect(m.label).toBe('Passer for deg');
    expect(m.reason).toBe('Industrimekaniker · 3 km hjemmefra · frist om 12 dager');
    expect(m.notes[0]).toMatchObject({ kind: 'trade', tone: 'good' });
  });

  it('is partial for the rest of the programme, direct trades and kryssløp', () => {
    expect(match('Bilmekaniker, lette kjøretøy').label).toBe('Passer delvis');
    expect(match('Automatiker').label).toBe('Passer delvis');
    expect(match('Stillasbygger', HELSFYR, undefined, { ...SARA, programmeId: 'ba', areaId: 'ba-tomrer' }).level).toBe(
      'partial',
    );
    expect(match('Automatiker').notes[0]!.text).toBe('Automatiker når du med kryssløp til Vg2 Automatisering.');
  });

  it('counts the whole programme as the path before a Vg2 area is chosen', () => {
    const noArea = { ...SARA, areaId: null };
    expect(match('Bilmekaniker, lette kjøretøy', HELSFYR, undefined, noArea).level).toBe('strong');
    expect(match('Stillasbygger', HELSFYR, undefined, { ...noArea, programmeId: 'ba' }).level).toBe('strong');
    expect(match('Automatiker', HELSFYR, undefined, noArea).level).toBe('partial');
  });

  it('gives no label outside the path', () => {
    const m = match('Kokk');
    expect(m.level).toBe('none');
    expect(m.label).toBeNull();
    expect(m.notes[0]!.text).toBe('Kokk hører til Restaurant- og matfag, ikke til utdanningsprogrammet ditt.');
  });

  it('turns a strong match partial when it is far from home', () => {
    expect(match('Industrimekaniker', DRAMMEN).level).toBe('strong'); // commute
    const far = match('Industrimekaniker', BERGEN);
    expect(far.level).toBe('partial');
    expect(far.distance).toBe('far');
    expect(far.notes.find((n) => n.kind === 'distance')).toMatchObject({ tone: 'warn' });
  });

  it('turns a strong match partial when the deadline has passed, and calls out a deadline soon', () => {
    const passed = match('Industrimekaniker', HELSFYR, '2026-11-15');
    expect(passed.level).toBe('partial');
    expect(passed.deadline).toBe('passed');
    expect(passed.reason).toBe('Industrimekaniker · 3 km hjemmefra · fristen har gått ut');

    const soon = match('Industrimekaniker', HELSFYR, '2026-11-19');
    expect(soon.level).toBe('strong');
    expect(soon.deadline).toBe('soon');
    expect(soon.reason).toBe('Industrimekaniker · 3 km hjemmefra · frist om 3 dager');
    expect(match('Industrimekaniker', HELSFYR, '2026-11-16').reasonParts.deadline).toBe('frist i dag');
  });

  it('leaves the distance out when home or the listing place is unknown', () => {
    expect(match('Sveiser', null).reason).toBe('Sveiser · frist om 12 dager');
    expect(match('Sveiser', BERGEN, undefined, { ...SARA, home: null }).level).toBe('strong');
  });
});

describe('best-match order', () => {
  const places: Record<string, { lat: number; lon: number }> = {
    near: HELSFYR,
    mid: DRAMMEN,
    far: BERGEN,
  };
  const L = (id: string, trade: string, deadline: string, place: string): Listing =>
    ({ id, trade, deadline, place } as unknown as Listing);
  const listings = [
    L('kokk', 'Kokk', '2026-11-18', 'near'),
    L('bil', 'Bilmekaniker, lette kjøretøy', '2026-11-20', 'near'),
    L('far', 'Sveiser', '2026-11-18', 'far'),
    L('late', 'CNC-operatør', '2026-12-20', 'near'),
    L('mid', 'Sveiser', '2026-11-30', 'mid'),
    L('soon', 'Platearbeider', '2026-11-19', 'near'),
    L('gone', 'Industrimekaniker', '2026-11-10', 'near'),
  ];
  const placeOf = (id: string) => places[(listings.find((l) => l.id === id) as unknown as { place: string }).place];
  const matches = buildMatches(listings, SARA, NOW, placeOf);
  const order = [...listings].sort((a, b) => compareMatches(matches.get(a.id)!, matches.get(b.id)!)).map((l) => l.id);

  it('puts strong first (near before further, then the deadline), then partial, passed last, then the rest', () => {
    expect(order).toEqual(['soon', 'late', 'mid', 'far', 'bil', 'gone', 'kokk']);
  });

  it('counts the labels', () => {
    expect(countMatches(listings, matches)).toEqual({ strong: 3, partial: 3 });
  });
});

describe('tailored view', () => {
  const profile = { programmeId: 'tp', areaId: 'tp-industriteknologi' };

  it('starts tailored to the area', () => {
    expect(resolveTailor(null, profile)).toEqual({ programme: true, area: true });
    expect(tailorScope(resolveTailor(null, profile))).toBe('area');
  });

  it('keeps the student’s choice for the same profile', () => {
    const stored = { programme: true, area: false, profileKey: profileKey(profile) };
    expect(tailorScope(resolveTailor(stored, profile))).toBe('programme');
    const all = { programme: false, area: false, profileKey: profileKey(profile) };
    expect(tailorScope(resolveTailor(all, profile))).toBe('all');
  });

  it('re-applies the tailoring when the profile changes', () => {
    const all = { programme: false, area: false, profileKey: profileKey(profile) };
    const electro = { programmeId: 'el', areaId: 'el-elenergi-ekom' };
    expect(resolveTailor(all, electro)).toEqual({ programme: true, area: true });
  });

  it('switches off chips that do not apply', () => {
    expect(resolveTailor(null, { programmeId: 'tp', areaId: null })).toEqual({ programme: true, area: false });
    expect(resolveTailor(null, { programmeId: '', areaId: null })).toEqual({ programme: false, area: false });
    // Area without programme is not possible.
    const stored = { programme: false, area: true, profileKey: profileKey(profile) };
    expect(resolveTailor(stored, profile)).toEqual({ programme: false, area: false });
  });

  it('scopes listings to the area, the path or everything', () => {
    const area = match('Sveiser');
    const programme = match('Logistikkoperatør');
    const cross = match('Automatiker');
    const other = match('Kokk');
    expect([area, programme, cross, other].map((m) => inScope(m, 'area'))).toEqual([true, false, false, false]);
    expect([area, programme, cross, other].map((m) => inScope(m, 'programme'))).toEqual([true, true, true, false]);
    expect([area, programme, cross, other].map((m) => inScope(m, 'all'))).toEqual([true, true, true, true]);
    expect(inScope(undefined, 'area')).toBe(false);
  });
});

describe('the seed data in the tailored view', () => {
  const listings = buildSeedListings(NOW);
  const tailored = (programmeId: string, areaId: string) => {
    const profile: MatchProfile = { programmeId, areaId, home: SEED_HOME };
    const matches = buildMatches(listings, profile, NOW, listingPlace);
    return groupListings(listings, DEFAULT_FILTERS, { savedIds: [], now: NOW, matches, scope: 'area' });
  };

  it('gives the Elektro demo (Vg2 Elenergi og ekom) enough open listings, the expired one hidden', () => {
    const elektro = tailored('el', 'el-elenergi-ekom');
    expect(elektro.main.length).toBeGreaterThanOrEqual(4);
    expect(elektro.main.map((l) => l.id)).not.toContain('l-gnistlia');
    expect(elektro.expiredHidden).toBe(1);
    expect(new Set(elektro.main.map((l) => l.trade)).size).toBeGreaterThanOrEqual(3);
  });

  it('keeps the Teknologi- og industrifag demo full', () => {
    expect(tailored('tp', 'tp-industriteknologi').main.length).toBeGreaterThanOrEqual(8);
  });
});
