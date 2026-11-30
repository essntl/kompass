import { describe, expect, it } from 'vitest';
import { EDUCATION_PROGRAMMES } from '@shared/programmes';
import { SCHOOLS } from '@/data/seed/schools';
import {
  areaGroups,
  filterPickerGroups,
  flattenGroups,
  NO_AREA_ID,
  normaliseSearch,
  programmeGroups,
  schoolGroups,
  tradesPreview,
  type PickerGroup,
} from './picker';

const labels = (groups: PickerGroup[]) => flattenGroups(groups).map((o) => o.label);

describe('search', () => {
  it('normalises case, hyphens and spaces', () => {
    expect(normaliseSearch('  Bygg- og  ANLEGG ')).toBe('bygg og anlegg');
    expect(normaliseSearch('Kulde-, varmepumpe')).toBe('kulde varmepumpe');
  });

  it('needs every word, and searches description and keywords too', () => {
    const groups: PickerGroup[] = [
      {
        id: 'g',
        options: [
          { id: 'a', label: 'Kuben videregående skole', description: 'Kabelgata 10, Oslo', keywords: 'Oslo' },
          { id: 'b', label: 'Skedsmo videregående skole', description: 'Vestbygata 61, Lillestrøm', keywords: 'Akershus' },
        ],
      },
    ];
    expect(labels(filterPickerGroups(groups, 'kuben'))).toEqual(['Kuben videregående skole']);
    expect(labels(filterPickerGroups(groups, 'lillestrøm'))).toEqual(['Skedsmo videregående skole']);
    expect(labels(filterPickerGroups(groups, 'akershus skole'))).toEqual(['Skedsmo videregående skole']);
    expect(filterPickerGroups(groups, 'bergen')).toEqual([]);
    expect(labels(filterPickerGroups(groups, ''))).toHaveLength(2);
  });

  it('ranks label hits before keyword hits and drops empty groups', () => {
    const result = filterPickerGroups(areaGroups('tp'), 'sveis');
    // "Sveiser" is a trade of Industriteknologi (keyword hit); no label starts with it.
    expect(labels(result)).toContain('Industriteknologi');
    expect(result.every((g) => g.options.length > 0)).toBe(true);
    const ranked = filterPickerGroups(programmeGroups(), 'elektro');
    expect(labels(ranked)[0]).toBe('Elektro og datateknologi');
  });
});

describe('programme options', () => {
  it('lists every programme A–Å and finds a programme from a trade', () => {
    const options = flattenGroups(programmeGroups());
    expect(options).toHaveLength(EDUCATION_PROGRAMMES.length);
    expect(options[0]!.label).toBe('Bygg- og anleggsteknikk');
    expect(labels(filterPickerGroups(programmeGroups(), 'elektriker'))).toEqual(['Elektro og datateknologi']);
    expect(labels(filterPickerGroups(programmeGroups(), 'frisør'))).toEqual([
      'Frisør, blomster, interiør og eksponeringsdesign',
    ]);
  });
});

describe('area options', () => {
  it('lists the own areas, then kryssløp, then "Ikke bestemt ennå"', () => {
    const groups = areaGroups('tp');
    expect(groups.map((g) => g.id)).toEqual(['own', 'cross', 'undecided']);
    expect(groups[0]!.label).toBe('Vg2 i Teknologi- og industrifag');
    expect(groups[0]!.options.map((o) => o.id)).toContain('tp-industriteknologi');
    expect(groups[1]!.options.map((o) => o.id)).toContain('el-automatisering');
    expect(groups[1]!.options[0]!.description).toMatch(/^Kryssløp fra /);
    expect(groups[2]!.options).toEqual([expect.objectContaining({ id: NO_AREA_ID, label: 'Ikke bestemt ennå' })]);
  });

  it('has no kryssløp group when the programme has none, and nothing for an unknown programme', () => {
    expect(areaGroups('im').map((g) => g.id)).toEqual(['own', 'undecided']);
    expect(areaGroups('')).toEqual([]);
  });

  it('previews the trades of an area', () => {
    expect(tradesPreview(['Anleggsgartner'])).toBe('Anleggsgartner');
    expect(tradesPreview(['Kokk', 'Servitør', 'Ernæringskokk'])).toBe('Kokk, Servitør og Ernæringskokk');
    expect(tradesPreview(['A', 'B', 'C', 'D', 'E'])).toBe('A, B og 3 til');
    expect(tradesPreview([])).toMatch(/Vg3/);
  });
});

describe('school options', () => {
  it('puts the schools with the programme first', () => {
    const groups = schoolGroups('rm');
    expect(groups.map((g) => g.label)).toEqual(['Har Restaurant- og matfag', 'Andre skoler']);
    const offering = groups[0]!.options.map((o) => o.id);
    expect(offering.sort()).toEqual(SCHOOLS.filter((s) => s.programmeIds.includes('rm')).map((s) => s.id).sort());
    expect(flattenGroups(groups)).toHaveLength(SCHOOLS.length);
  });

  it('shows one list A–Å without a programme, with the address under the name', () => {
    const groups = schoolGroups('');
    expect(groups).toHaveLength(1);
    const options = groups[0]!.options;
    expect(options[0]!.label).toBe('Bjertnes videregående skole');
    expect(options.find((o) => o.id === 'kuben')?.description).toBe('Kabelgata 10, Oslo');
  });
});
