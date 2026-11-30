import { useMemo } from 'react';
import type { Listing } from '@shared/types';
import { findArea, findProgramme } from '@shared/programmes';
import { listingPlace } from '@/data/seed/listings';
import { useSettingsStore } from '@/stores/settings';
import {
  buildMatches,
  matchListing,
  profileKey,
  resolveTailor,
  tailorScope,
  type ListingMatch,
  type MatchProfile,
  type TailorChips,
} from './logic/match';
import { useApprenticeshipUi } from './store';

export interface StudentPath extends MatchProfile {
  year: string;
  programmeName: string | null;
  areaName: string | null;
  /** False when the profile has no programme from the catalogue: no labels, no tailoring. */
  hasProgramme: boolean;
}

/** The student's programme, Vg2 area and home, as the matching needs them. */
export function useStudentPath(): StudentPath {
  const programmeId = useSettingsStore((s) => s.profile.programmeId);
  const areaId = useSettingsStore((s) => s.profile.areaId);
  const year = useSettingsStore((s) => s.profile.year);
  const home = useSettingsStore((s) => s.home);
  return useMemo(() => {
    const programme = findProgramme(programmeId);
    const area = programme ? findArea(areaId) : undefined;
    return {
      programmeId,
      areaId: area ? area.id : null,
      home: home ? { lat: home.lat, lon: home.lon } : null,
      year,
      programmeName: programme?.name ?? null,
      areaName: area?.name ?? null,
      hasProgramme: programme !== undefined,
    };
  }, [programmeId, areaId, year, home]);
}

/** Matches for the listings; null without a programme (then nothing is labelled). */
export function useListingMatches(
  listings: readonly Listing[],
  now: Date,
  path: StudentPath,
): Map<string, ListingMatch> | null {
  return useMemo(
    () => (path.hasProgramme ? buildMatches(listings, path, now, listingPlace) : null),
    [listings, now, path],
  );
}

export function useListingMatch(listing: Listing | undefined, now: Date): ListingMatch | null {
  const path = useStudentPath();
  return useMemo(
    () =>
      listing && path.hasProgramme ? matchListing(listing, path, { now, place: listingPlace(listing.id) }) : null,
    [listing, path, now],
  );
}

/** The tailored-view chips in effect for the current profile, and a setter that persists them. */
export function useTailor(path: StudentPath) {
  const stored = useApprenticeshipUi((s) => s.tailor);
  const setTailor = useApprenticeshipUi((s) => s.setTailor);
  const chips = useMemo(() => resolveTailor(stored, path), [stored, path]);
  const key = profileKey(path);
  return {
    chips,
    scope: tailorScope(chips),
    setChips: (next: TailorChips) => setTailor(next, key),
  };
}
