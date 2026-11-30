import { describe, expect, it } from 'vitest';
import { findArea, findProgramme } from '@shared/programmes';
import { findSchool } from './schools';
import { findStudy, findStudySource, STUDIES, STUDY_SOURCES } from './studies';

const ALLOWED_HOSTS = ['www.vilbli.no', 'www.samordnaopptak.no', 'utdanning.no'];

describe('studies seed', () => {
  it('has unique ids and every kind of offer', () => {
    expect(new Set(STUDIES.map((s) => s.id)).size).toBe(STUDIES.length);
    for (const kind of ['vg2', 'vg3', 'fagskole', 'hoyere'] as const) {
      expect(STUDIES.some((s) => s.kind === kind), kind).toBe(true);
    }
    expect(findStudy('nope')).toBeUndefined();
  });

  it('covers Teknologi- og industrifag and at least four other programmes at Vg2', () => {
    const programmes = new Set(
      STUDIES.filter((s) => s.kind === 'vg2' && s.areaId).map((s) => s.areaId!.split('-')[0]),
    );
    expect(programmes.has('tp')).toBe(true);
    expect(programmes.size).toBeGreaterThanOrEqual(5);
  });

  it('has Y-veien, fagskole and påbygg-only studies for the demo student', () => {
    expect(STUDIES.some((s) => s.basis.type === 'yvei' && s.basis.programmeIds.includes('tp'))).toBe(true);
    expect(STUDIES.some((s) => s.basis.type === 'fagbrev' && s.basis.programmeIds.includes('tp'))).toBe(true);
    expect(STUDIES.filter((s) => s.basis.type === 'gsk').length).toBeGreaterThanOrEqual(3);
  });

  it('uses real schools and known programme areas and programmes', () => {
    for (const s of STUDIES) {
      if (s.schoolId) {
        const school = findSchool(s.schoolId);
        expect(school, s.id).toBeDefined();
        expect(s.institution).toBe(school?.name);
        expect(s.place).toEqual(school?.place);
      }
      if (s.areaId) expect(findArea(s.areaId), s.id).toBeDefined();
      if ('programmeIds' in s.basis && s.basis.programmeIds) {
        for (const id of s.basis.programmeIds) expect(findProgramme(id), `${s.id}: ${id}`).toBeDefined();
      }
      if (s.basis.type === 'vg2-area') for (const id of s.basis.areaIds) expect(findArea(id)).toBeDefined();
    }
  });

  it('keeps cut-offs on the 1–6 scale with one decimal', () => {
    for (const s of STUDIES) {
      if (s.cutoff === null) continue;
      expect(s.cutoff, s.id).toBeGreaterThanOrEqual(1);
      expect(s.cutoff, s.id).toBeLessThanOrEqual(6);
      expect(Math.round(s.cutoff * 10) / 10, s.id).toBe(s.cutoff);
    }
  });

  it('has text, a place and a known official source for every offer', () => {
    for (const s of STUDIES) {
      expect(s.title && s.institution && s.town && s.duration && s.leadsTo && s.about, s.id).toBeTruthy();
      expect(Number.isFinite(s.place.lat) && Number.isFinite(s.place.lon), s.id).toBe(true);
      expect(s.sourceIds.length, s.id).toBeGreaterThan(0);
      for (const id of s.sourceIds) expect(findStudySource(id), `${s.id}: ${id}`).toBeDefined();
    }
  });

  it('only links to the official sites over https', () => {
    for (const source of STUDY_SOURCES) {
      const url = new URL(source.url);
      expect(url.protocol).toBe('https:');
      expect(ALLOWED_HOSTS).toContain(url.host);
    }
  });
});
