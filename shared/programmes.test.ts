import { describe, expect, it } from 'vitest';
import { buildSeedListings } from '../src/data/seed/listings';
import {
  EDUCATION_PROGRAMMES,
  areasFor,
  findArea,
  findProgramme,
  findProgrammeByName,
  programmeOfArea,
  programmeOfTrade,
  tradesFor,
} from './programmes';

describe('programme catalogue', () => {
  it('has the ten vocational programmes with unique ids', () => {
    expect(EDUCATION_PROGRAMMES).toHaveLength(10);
    expect(new Set(EDUCATION_PROGRAMMES.map((p) => p.id)).size).toBe(10);
  });

  it('has unique area ids prefixed with their programme id, all Vg2', () => {
    const areas = EDUCATION_PROGRAMMES.flatMap((p) => p.areas.map((a) => ({ p, a })));
    expect(new Set(areas.map(({ a }) => a.id)).size).toBe(areas.length);
    for (const { p, a } of areas) {
      expect(a.id.startsWith(`${p.id}-`)).toBe(true);
      expect(a.level).toBe('Vg2');
    }
  });

  it('only points crossovers at areas of other programmes', () => {
    for (const p of EDUCATION_PROGRAMMES) {
      for (const id of p.crossAreaIds ?? []) {
        expect(findArea(id), id).toBeDefined();
        expect(programmeOfArea(id)?.id).not.toBe(p.id);
      }
    }
  });

  it('never repeats a trade within an area', () => {
    for (const a of EDUCATION_PROGRAMMES.flatMap((p) => p.areas)) {
      expect(new Set(a.trades).size, a.id).toBe(a.trades.length);
    }
  });
});

describe('lookups', () => {
  it('finds programmes and areas by id', () => {
    expect(findProgramme('tp')?.name).toBe('Teknologi- og industrifag');
    expect(findArea('tp-industriteknologi')?.name).toBe('Industriteknologi');
    expect(findProgramme('nope')).toBeUndefined();
    expect(findProgramme(null)).toBeUndefined();
    expect(findArea(undefined)).toBeUndefined();
  });

  it('matches programme names loosely', () => {
    expect(findProgrammeByName('Teknologi- og industrifag')?.id).toBe('tp');
    expect(findProgrammeByName('  vg1 teknologi og  industrifag ')?.id).toBe('tp');
    expect(findProgrammeByName('Elektro og datateknologi')?.id).toBe('el');
    expect(findProgrammeByName('Studiespesialisering')).toBeUndefined();
    expect(findProgrammeByName('')).toBeUndefined();
  });

  it('lists own areas before crossover areas', () => {
    const areas = areasFor('el').map((a) => a.id);
    expect(areas[0]).toBe('el-automatisering');
    expect(areas).toContain('tp-industriteknologi');
    expect(areas.indexOf('el-flyfag')).toBeLessThan(areas.indexOf('tp-industriteknologi'));
    expect(areasFor('nope')).toEqual([]);
  });

  it('gives the trades of an area or of the whole programme', () => {
    expect(tradesFor('tp', 'tp-industriteknologi')).toContain('Industrimekaniker');
    expect(tradesFor('tp', 'tp-kjoretoy')).not.toContain('Industrimekaniker');
    const all = tradesFor('ba');
    expect(all).toContain('Tømrer');
    expect(all).toContain('Stillasbygger'); // direct trade after Vg1
    expect(all).not.toContain('Møbelsnekker'); // crossover area, not included
    expect(new Set(all).size).toBe(all.length);
    expect(tradesFor('nope')).toEqual([]);
    expect(tradesFor('tp', 'nope')).toEqual([]);
  });

  it('returns a copy, so callers cannot change the catalogue', () => {
    tradesFor('tp', 'tp-industriteknologi').push('X');
    expect(tradesFor('tp', 'tp-industriteknologi')).not.toContain('X');
  });

  it('finds the programme of a trade', () => {
    expect(programmeOfTrade('Elektriker')?.id).toBe('el');
    expect(programmeOfTrade('Kokk')?.id).toBe('rm');
    expect(programmeOfTrade('Astronaut')).toBeUndefined();
  });
});

describe('seed listings', () => {
  it('use trade names from the catalogue, within the listing programme', () => {
    for (const listing of buildSeedListings(new Date(2026, 10, 27))) {
      const programme = findProgrammeByName(listing.programme);
      expect(programme, listing.programme).toBeDefined();
      expect(tradesFor(programme!.id), `${listing.id}: ${listing.trade}`).toContain(listing.trade);
    }
  });
});
