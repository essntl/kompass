import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS } from '@/features/studies/logic/list';
import { migrateStudies, useStudiesStore } from './studies';

const studies = () => useStudiesStore.getState();

describe('studies store', () => {
  it('stores a typed average (clamped, one decimal) and switches to it', () => {
    studies().reset();
    studies().setManualAverage(4.24);
    expect(studies()).toMatchObject({ manualAverage: 4.2, preferManual: true });
    studies().setManualAverage(9);
    expect(studies().manualAverage).toBe(6);
    studies().setManualAverage(null);
    expect(studies()).toMatchObject({ manualAverage: null, preferManual: false });
  });

  it('keeps "Hva om?" separate and resets it in one go', () => {
    studies().reset();
    studies().setWhatIfAverage(5.04);
    studies().setWhatIfPabygg(true);
    expect(studies()).toMatchObject({ whatIfAverage: 5, whatIfPabygg: true, manualAverage: null });
    studies().resetWhatIf();
    expect(studies()).toMatchObject({ whatIfAverage: null, whatIfPabygg: false });
  });

  it('patches filters and resets them but keeps the sort', () => {
    studies().reset();
    studies().setFilters({ type: 'fagskole', sort: 'distance', reachableOnly: true });
    studies().resetFilters();
    expect(studies().filters).toEqual({ ...DEFAULT_FILTERS, sort: 'distance' });
  });

  it('resets everything', () => {
    studies().toggleSaved('a');
    studies().setManualAverage(3);
    studies().setWhatIfAverage(2);
    studies().reset();
    expect(studies()).toMatchObject({
      savedIds: [],
      manualAverage: null,
      preferManual: false,
      filters: DEFAULT_FILTERS,
      whatIfAverage: null,
      whatIfPabygg: false,
    });
  });
});

describe('migrateStudies', () => {
  it('upgrades the v1 shape (saved ids only)', () => {
    expect(migrateStudies({ savedIds: ['a', 3, 'b'] })).toEqual({
      savedIds: ['a', 'b'],
      manualAverage: null,
      preferManual: false,
      filters: DEFAULT_FILTERS,
    });
  });

  it('cleans bad values and fills missing filters', () => {
    expect(migrateStudies(undefined).savedIds).toEqual([]);
    expect(migrateStudies({ manualAverage: 8, preferManual: true, filters: { type: 'hoyere' } })).toEqual({
      savedIds: [],
      manualAverage: 6,
      preferManual: true,
      filters: { ...DEFAULT_FILTERS, type: 'hoyere' },
    });
    expect(migrateStudies({ preferManual: true }).preferManual).toBe(false);
  });
});
