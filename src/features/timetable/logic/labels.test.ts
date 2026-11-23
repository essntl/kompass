import { describe, expect, it } from 'vitest';
import { SEED_SUBJECTS } from '@/data/seed/subjects';
import {
  compactNameMaxChars,
  dayTitles,
  firstWord,
  fitsCompactColumn,
  spokenSubjectName,
  upperFirst,
} from './labels';

describe('labels', () => {
  it('capitalises only the first letter', () => {
    expect(upperFirst('mandag 16. november')).toBe('Mandag 16. november');
    expect(upperFirst('')).toBe('');
  });

  it('gives a long and a short day title with lower-case months', () => {
    expect(dayTitles('2026-11-16')).toEqual({
      long: 'Mandag 16. november',
      short: 'Mandag 16. nov.',
    });
  });
});

describe('spokenSubjectName', () => {
  it('gives every seed subject the name a student would say', () => {
    expect(Object.fromEntries(SEED_SUBJECTS.map((s) => [s.name, spokenSubjectName(s.name)]))).toEqual({
      'Produksjon og tjenester': 'Produksjon',
      'Konstruksjons- og styringsteknikk': 'Konstruksjon',
      'Yrkesfaglig fordypning': 'YFF',
      Norsk: 'Norsk',
      Engelsk: 'Engelsk',
      'Matematikk 1P-Y': 'Matte',
      Naturfag: 'Naturfag',
      Kroppsøving: 'Gym',
    });
  });

  it('recognises names the way imported timetables write them', () => {
    expect(spokenSubjectName('KROPPSØVING VG1')).toBe('Gym');
    expect(spokenSubjectName('Matematikk 2P')).toBe('Matte');
    expect(spokenSubjectName('Norsk hovedmål')).toBe('Norsk');
    expect(spokenSubjectName('YFF – utplassering')).toBe('YFF');
    expect(spokenSubjectName('Samfunnskunnskap')).toBe('Samfunn');
    expect(spokenSubjectName('Konstruksjon og styring')).toBe('Konstruksjon');
  });

  it('falls back to the whole first word, never a cut one', () => {
    expect(spokenSubjectName('Historie og filosofi')).toBe('Historie');
    expect(spokenSubjectName('elektrofag, praksis')).toBe('Elektrofag');
    expect(spokenSubjectName('Kommunikasjon')).toBe('Kommunikasjon');
  });
});

describe('compact week column names', () => {
  it('shows short spoken names in a five-day week on a phone and leaves long ones to the glyph', () => {
    const max = compactNameMaxChars(5);
    const fits = (name: string) => fitsCompactColumn(spokenSubjectName(name), max);
    expect(SEED_SUBJECTS.filter((s) => fits(s.name)).map((s) => spokenSubjectName(s.name))).toEqual([
      'YFF',
      'Norsk',
      'Engelsk',
      'Matte',
      'Gym',
    ]);
    expect(fits('Produksjon og tjenester')).toBe(false);
    expect(fits('Konstruksjons- og styringsteknikk')).toBe(false);
    expect(fits('Naturfag')).toBe(false);
  });

  it('allows fewer characters in a seven-day week and on very narrow phones', () => {
    expect(compactNameMaxChars(7)).toBeLessThan(compactNameMaxChars(5));
    expect(compactNameMaxChars(5, true)).toBeLessThan(compactNameMaxChars(5));
    expect(fitsCompactColumn('Engelsk', compactNameMaxChars(7))).toBe(false);
    expect(fitsCompactColumn('Matte', compactNameMaxChars(7))).toBe(true);
  });

  it('never fits empty names or names with spaces', () => {
    expect(fitsCompactColumn('', 7)).toBe(false);
    expect(fitsCompactColumn('Ny time', 7)).toBe(false);
  });
});

describe('firstWord', () => {
  it('takes the first word without trailing punctuation', () => {
    expect(firstWord('  Utviklingssamtale med kontaktlærer ')).toBe('Utviklingssamtale');
    expect(firstWord('Søknadsfrist: læreplass')).toBe('Søknadsfrist');
    expect(firstWord('')).toBe('');
  });
});
