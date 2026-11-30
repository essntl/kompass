import { describe, expect, it } from 'vitest';
import { SEED_HOME } from '@/data/seed/places';
import { STUDIES } from '@/data/seed/studies';
import {
  applyStudyFilters,
  countStatuses,
  DEFAULT_FILTERS,
  distanceKm,
  evaluateStudies,
  formatDistance,
  formatStudyCount,
  matchesType,
  pathRelevance,
  relevantStudies,
  townOptions,
  type StudyResult,
} from './list';
import type { StudentContext } from './status';

/** Vg1 Teknologi- og industrifag, wants Industriteknologi. */
const SARA: StudentContext = { programmeId: 'tp', areaId: 'tp-industriteknologi', withPabygg: false, level: 1 };
/** Vg1 Elektro og datateknologi, chose Elenergi og ekom (the QA case). */
const ELI: StudentContext = { programmeId: 'el', areaId: 'el-elenergi-ekom', withPabygg: false, level: 1 };
const results = (average: number | null, student = SARA, home = SEED_HOME) =>
  evaluateStudies(relevantStudies(STUDIES, student.programmeId), average, student, home);

describe('distance', () => {
  it('measures km between two places', () => {
    // Oslo S → Lillestrøm is about 18 km in a straight line.
    const km = distanceKm({ lat: 59.9111, lon: 10.7528 }, { lat: 59.9559, lon: 11.0504 });
    expect(km).toBeGreaterThan(16);
    expect(km).toBeLessThan(19);
    expect(distanceKm(SEED_HOME, SEED_HOME)).toBe(0);
  });

  it('formats short and long distances', () => {
    expect(formatDistance(0.4)).toBe('under 1 km');
    expect(formatDistance(3.24)).toBe('3,2 km');
    expect(formatDistance(41.6)).toBe('42 km');
  });
});

describe('applyStudyFilters', () => {
  it('filters by type', () => {
    const all = results(4);
    const vgs = applyStudyFilters(all, { ...DEFAULT_FILTERS, type: 'vgs' });
    expect(vgs.length).toBeGreaterThan(0);
    expect(vgs.every((r) => r.study.kind === 'vg2' || r.study.kind === 'vg3')).toBe(true);
    expect(applyStudyFilters(all, { ...DEFAULT_FILTERS, type: 'fagskole' }).every((r) => r.study.kind === 'fagskole')).toBe(true);
    expect(matchesType(STUDIES[0]!, 'alle')).toBe(true);
  });

  it('filters by town and to "Innenfor" only', () => {
    const all = results(4);
    const oslo = applyStudyFilters(all, { ...DEFAULT_FILTERS, town: 'Oslo' });
    expect(oslo.every((r) => r.study.town === 'Oslo')).toBe(true);
    const reachable = applyStudyFilters(all, { ...DEFAULT_FILTERS, reachableOnly: true });
    expect(reachable.length).toBeGreaterThan(0);
    expect(reachable.every((r) => r.assessment.status === 'innenfor')).toBe(true);
  });

  it('sorts best match: next steps first, by path relevance together with status', () => {
    const sorted = applyStudyFilters(results(4), DEFAULT_FILTERS, SARA);
    // With 4.0, Industriteknologi at Stovner (3.0) and Skedsmo (3.3) are "Innenfor" and lead,
    // and Kuben (3.6, "Nært") beats the other areas that are "Innenfor".
    expect(sorted.slice(0, 3).map((r) => r.study.id)).toEqual([
      'vg2-stovner-tp-industriteknologi',
      'vg2-skedsmo-tp-industriteknologi',
      'vg2-kuben-tp-industriteknologi',
    ]);
    // Every Vg2 offer the student can apply for comes before later steps; a different path is last.
    const block = (r: StudyResult) =>
      r.assessment.status === 'senere' ? 1 : !r.assessment.requirement.met ? 2 : 0;
    const blocks = sorted.map(block);
    expect(blocks).toEqual([...blocks].sort((x, y) => x - y));
    expect(sorted.filter((r) => block(r) === 0).every((r) => r.study.kind === 'vg2')).toBe(true);
    // Later steps in the order they come: Vg2, fagbrev, påbygg.
    const later = sorted.filter((r) => r.assessment.status === 'senere').map((r) => r.assessment.detail);
    expect(later.indexOf('Etter Vg2')).toBe(0);
    expect(later.lastIndexOf('Etter fagbrev')).toBeLessThan(later.indexOf('Etter påbygg'));
  });

  it('puts the chosen Vg2 area above kryssløp and påbygg for a Vg1 Elektro student', () => {
    const list = evaluateStudies(relevantStudies(STUDIES, ELI.programmeId), 4, ELI, SEED_HOME);
    const sorted = applyStudyFilters(list, DEFAULT_FILTERS, ELI);
    // Both Elenergi og ekom offers are "Nært" and still come first.
    expect(sorted.slice(0, 2).map((r) => r.study.areaId)).toEqual(['el-elenergi-ekom', 'el-elenergi-ekom']);
    expect(sorted.slice(0, 2).every((r) => r.assessment.status === 'naert')).toBe(true);
    const index = (pred: (r: StudyResult) => boolean) => sorted.findIndex(pred);
    const firstCross = index((r) => r.study.areaId?.startsWith('tp-') ?? false);
    const firstOwnOther = index((r) => r.study.areaId === 'el-datateknologi-elektronikk');
    const pabygg = index((r) => r.study.id === 'vg3-kuben-pabygg');
    expect(firstOwnOther).toBeLessThan(firstCross);
    expect(firstCross).toBeLessThan(pabygg);
    expect(sorted[pabygg]?.assessment).toMatchObject({ status: 'senere', detail: 'Etter Vg2' });
  });

  it('lets reachable alternatives pass a chosen area far below the cut-off', () => {
    // 3.7 is 0.7 under Elvebakken (4.4) but 0.7 over Stovner Industriteknologi (kryssløp, 3.0).
    const list = evaluateStudies(relevantStudies(STUDIES, ELI.programmeId), 3.7, ELI, SEED_HOME);
    const sorted = applyStudyFilters(list, DEFAULT_FILTERS, ELI);
    const ids = sorted.map((r) => r.study.id);
    expect(ids.indexOf('vg2-stovner-tp-industriteknologi')).toBeLessThan(ids.indexOf('vg2-elvebakken-el-elenergi-ekom'));
    // Bjertnes (3.8, "Nært") in the chosen area still leads.
    expect(ids[0]).toBe('vg2-bjertnes-el-elenergi-ekom');
  });

  it('rates path relevance: chosen area, own areas, kryssløp', () => {
    const vg2 = (id: string) => STUDIES.find((s) => s.id === id)!;
    expect(pathRelevance(vg2('vg2-bjertnes-el-elenergi-ekom'), ELI)).toBe(0);
    expect(pathRelevance(vg2('vg2-kuben-el-datateknologi-elektronikk'), ELI)).toBe(1);
    expect(pathRelevance(vg2('vg2-kuben-tp-industriteknologi'), ELI)).toBe(2);
    // Without a chosen area every own area is the next step.
    expect(pathRelevance(vg2('vg2-kuben-el-datateknologi-elektronikk'), { ...ELI, areaId: null })).toBe(0);
  });

  it('sorts by cut-off (lowest first, none counts as lowest) and by distance', () => {
    const byCutoff = applyStudyFilters(results(4), { ...DEFAULT_FILTERS, sort: 'cutoff' });
    const cutoffs = byCutoff.map((r) => r.study.cutoff ?? 0);
    expect(cutoffs).toEqual([...cutoffs].sort((a, b) => a - b));
    const byDistance = applyStudyFilters(results(4), { ...DEFAULT_FILTERS, sort: 'distance' });
    const km = byDistance.map((r) => r.distanceKm ?? 0);
    expect(km).toEqual([...km].sort((a, b) => a - b));
  });

  it('leaves distance empty without a home address', () => {
    const noHome = evaluateStudies(STUDIES.slice(0, 3), 4, SARA, null);
    expect(noHome.every((r) => r.distanceKm === null)).toBe(true);
  });
});

describe('the "Hva om?" effect', () => {
  it('moves studies between statuses when the average changes', () => {
    const low = countStatuses(results(3));
    const high = countStatuses(results(5.5));
    expect(high.innenfor).toBeGreaterThan(low.innenfor);
    expect(high.utenfor).toBeLessThan(low.utenfor);
  });

  it('opens the påbygg studies when the student imagines taking påbygg', () => {
    const without = countStatuses(results(5));
    const withPabygg = countStatuses(results(5, { ...SARA, withPabygg: true }));
    expect(withPabygg.senere).toBeLessThan(without.senere);
    expect(withPabygg.innenfor + withPabygg.naert).toBeGreaterThan(without.innenfor + without.naert);
  });

  it('shows later steps for a Vg1 student and opens påbygg in Vg2', () => {
    const vg1 = results(4).find((r) => r.study.id === 'vg3-kuben-pabygg');
    const vg2 = results(4, { ...SARA, level: 2 }).find((r) => r.study.id === 'vg3-kuben-pabygg');
    expect(vg1?.assessment.status).toBe('senere');
    expect(vg2?.assessment.status).toBe('innenfor');
  });
});

describe('helpers', () => {
  it('lists towns with counts, alphabetically', () => {
    const towns = townOptions(STUDIES);
    expect(towns.map((t) => t.town)).toEqual([...towns.map((t) => t.town)].sort((a, b) => a.localeCompare(b, 'nb')));
    expect(towns.find((t) => t.town === 'Oslo')?.count).toBeGreaterThan(5);
  });

  it('counts offers in words', () => {
    expect(formatStudyCount(0)).toBe('Ingen tilbud');
    expect(formatStudyCount(1)).toBe('1 tilbud');
    expect(formatStudyCount(12)).toBe('12 tilbud');
  });
});
