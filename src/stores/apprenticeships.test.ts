import { describe, expect, it } from 'vitest';
import type { Listing } from '@shared/types';
import { buildSeedListings, SEED_LISTING_COUNT } from '@/data/seed/listings';
import { mergeSeedListings, migrateApprenticeships } from './apprenticeships';

const NOW = new Date(2026, 10, 27, 9, 0);

describe('apprenticeship store migration', () => {
  const seed = buildSeedListings(NOW);

  it('adds new seed listings and keeps the dates of listings the student already has', () => {
    const old: Listing[] = [
      { ...seed.find((l) => l.id === 'l-tellverk')!, deadline: '2026-12-01', title: 'Gammel tittel' },
      { ...seed.find((l) => l.id === 'l-granbru')!, deadline: '2026-11-30' },
    ];
    const merged = mergeSeedListings(old, seed);
    expect(merged).toHaveLength(SEED_LISTING_COUNT);
    const tellverk = merged.find((l) => l.id === 'l-tellverk')!;
    expect(tellverk.deadline).toBe('2026-12-01');
    expect(tellverk.title).toBe(seed.find((l) => l.id === 'l-tellverk')!.title);
    expect(merged.find((l) => l.id === 'l-alnafjell')).toBeDefined();
  });

  it('keeps listings that are not in the seed', () => {
    const custom = { ...seed[0]!, id: 'l-custom', company: 'Egen AS' };
    expect(mergeSeedListings([custom], seed).at(-1)?.id).toBe('l-custom');
  });

  it('migrates v1 data without touching saved listings and applications', () => {
    const v1 = {
      listings: seed.slice(0, 20),
      savedIds: ['l-granbru', 'l-dypvik'],
      applications: [{ id: 'a1', listingId: 'l-dypvik', entryIds: [], text: 'Hei', submittedAt: '2026-11-20T10:00:00Z' }],
    };
    const migrated = migrateApprenticeships(v1, 1, NOW);
    expect(migrated.listings).toHaveLength(SEED_LISTING_COUNT);
    expect(migrated.savedIds).toEqual(v1.savedIds);
    expect(migrated.applications).toEqual(v1.applications);
    // v2 stores (phase 4, before the two extra Elektro listings) get the new ones too.
    expect(migrateApprenticeships({ listings: seed.slice(0, 39) }, 2, NOW).listings).toHaveLength(
      SEED_LISTING_COUNT,
    );
    expect(migrateApprenticeships({ listings: [] }, 3, NOW).listings).toEqual([]);
  });
});
