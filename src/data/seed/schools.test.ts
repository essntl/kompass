import { describe, expect, it } from 'vitest';
import { findProgramme } from '@shared/programmes';
import { SEED_SCHOOL, SEED_SCHOOL_NAME } from './places';
import { DEFAULT_SCHOOL_ID, SCHOOLS, findSchool, findSchoolByName, schoolsOffering } from './schools';

describe('schools', () => {
  it('has 15–25 schools with unique ids and names', () => {
    expect(SCHOOLS.length).toBeGreaterThanOrEqual(15);
    expect(SCHOOLS.length).toBeLessThanOrEqual(25);
    expect(new Set(SCHOOLS.map((s) => s.id)).size).toBe(SCHOOLS.length);
    expect(new Set(SCHOOLS.map((s) => s.name)).size).toBe(SCHOOLS.length);
  });

  it('keeps Kuben as the default, equal to the seed school', () => {
    const kuben = findSchool(DEFAULT_SCHOOL_ID);
    expect(kuben?.name).toBe(SEED_SCHOOL_NAME);
    expect(kuben?.place).toEqual(SEED_SCHOOL);
  });

  it('places every school in Oslo or Akershus, with known programmes', () => {
    for (const school of SCHOOLS) {
      expect(['Oslo', 'Akershus']).toContain(school.county);
      expect(school.programmeIds.length).toBeGreaterThan(0);
      for (const id of school.programmeIds) expect(findProgramme(id), `${school.id}: ${id}`).toBeDefined();
      // Roughly the Oslo/Akershus area.
      expect(school.place.lat).toBeGreaterThan(59.5);
      expect(school.place.lat).toBeLessThan(60.5);
      expect(school.place.lon).toBeGreaterThan(10.3);
      expect(school.place.lon).toBeLessThan(11.8);
    }
  });

  it('looks schools up by id, name and programme', () => {
    expect(findSchool('nope')).toBeUndefined();
    expect(findSchool(null)).toBeUndefined();
    expect(findSchoolByName(' kuben videregående skole ')?.id).toBe('kuben');
    expect(findSchoolByName('Ukjent skole')).toBeUndefined();
    const tp = schoolsOffering('tp');
    expect(tp.map((s) => s.id)).toContain('kuben');
    expect(tp.every((s) => s.programmeIds.includes('tp'))).toBe(true);
  });
});
