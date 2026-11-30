import type { Listing } from '@shared/types';
import {
  findArea,
  findProgramme,
  programmeOfTrade,
  type EducationProgramme,
  type ProgrammeArea,
} from '@shared/programmes';
import { daysUntil, formatDaysUntil } from '@/lib/date';
import { URGENT_DAYS } from './deadline';

/**
 * How well a listing fits the student's path ("Passer for deg" / "Passer delvis").
 * Pure and deterministic given `now`; unit tested in match.test.ts.
 *
 * Rules
 * 1. The trade decides the base:
 *    - `area`: the trade belongs to the student's chosen Vg2 area → strong.
 *    - `programme`: one of the programme's own areas, `direct`: a trade straight after Vg1.
 *      Strong when no Vg2 area is chosen yet (the whole programme is the path), otherwise
 *      partial.
 *    - `crossover`: reachable through a kryssløp area → partial.
 *    - `none`: another programme → no label ("Andre læreplasser").
 * 2. Distance from home (straight line): more than `FAR_KM` turns strong into partial
 *    (the student would have to move). Unknown home or place: no effect.
 * 3. Deadline: a passed deadline turns strong into partial. "Soon" (≤ 7 days) keeps the
 *    label and is called out in the reason.
 */

export type TradeRelation = 'area' | 'programme' | 'direct' | 'crossover' | 'none';
export type MatchLevel = 'strong' | 'partial' | 'none';
/** near ≤ 25 km, commute ≤ 60 km, far beyond. */
export type DistanceBand = 'near' | 'commute' | 'far';
export type DeadlineState = 'passed' | 'soon' | 'ok';

export const NEAR_KM = 25;
export const FAR_KM = 60;

export const MATCH_LABELS: Record<Exclude<MatchLevel, 'none'>, string> = {
  strong: 'Passer for deg',
  partial: 'Passer delvis',
};

export interface LatLon {
  lat: number;
  lon: number;
}

export interface MatchProfile {
  /** `EducationProgramme.id`; empty or unknown means "no programme chosen". */
  programmeId: string;
  areaId: string | null;
  home: LatLon | null;
}

/** One line of the explanation on the detail page. */
export interface MatchNote {
  kind: 'trade' | 'distance' | 'deadline';
  /** good = supports the match, warn = why it is only partial or urgent. */
  tone: 'good' | 'warn' | 'neutral';
  text: string;
}

export interface ListingMatch {
  level: MatchLevel;
  /** "Passer for deg" / "Passer delvis", null outside the path. */
  label: string | null;
  relation: TradeRelation;
  distanceKm: number | null;
  distance: DistanceBand | null;
  deadline: DeadlineState;
  daysLeft: number;
  /** The pieces of the reason line, in order: trade, distance (optional), deadline. */
  reasonParts: { trade: string; distance: string | null; deadline: string };
  /** "Industrimekaniker · 6 km hjemmefra · frist om 12 dager" */
  reason: string;
  notes: MatchNote[];
}

// ---------------------------------------------------------------- geometry

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in kilometres (haversine). */
export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function distanceBand(km: number): DistanceBand {
  if (km <= NEAR_KM) return 'near';
  if (km <= FAR_KM) return 'commute';
  return 'far';
}

/** "under 1 km hjemmefra", "6 km hjemmefra" */
export function formatDistance(km: number): string {
  return km < 1 ? 'under 1 km hjemmefra' : `${Math.round(km)} km hjemmefra`;
}

// ---------------------------------------------------------------- trade relation

interface RelationResult {
  relation: TradeRelation;
  programme?: EducationProgramme;
  area?: ProgrammeArea;
  /** The kryssløp area that contains the trade. */
  crossArea?: ProgrammeArea;
}

export function tradeRelation(trade: string, programmeId: string, areaId: string | null): RelationResult {
  const programme = findProgramme(programmeId);
  if (!programme) return { relation: 'none' };
  const area = findArea(areaId) ?? undefined;
  if (area?.trades.includes(trade)) return { relation: 'area', programme, area };
  if (programme.areas.some((a) => a.trades.includes(trade))) return { relation: 'programme', programme, area };
  if (programme.directTrades?.includes(trade)) return { relation: 'direct', programme, area };
  const crossArea = (programme.crossAreaIds ?? [])
    .map((id) => findArea(id))
    .find((a) => a?.trades.includes(trade));
  if (crossArea) return { relation: 'crossover', programme, area, crossArea };
  return { relation: 'none', programme, area };
}

// ---------------------------------------------------------------- the match

function deadlineState(days: number): DeadlineState {
  if (days < 0) return 'passed';
  return days <= URGENT_DAYS ? 'soon' : 'ok';
}

function deadlineText(days: number, deadline: string, now: Date): string {
  return days < 0 ? 'fristen har gått ut' : `frist ${formatDaysUntil(deadline, now)}`;
}

function tradeNote(trade: string, r: RelationResult): MatchNote {
  const { programme, area, crossArea } = r;
  switch (r.relation) {
    case 'area':
      return { kind: 'trade', tone: 'good', text: `${trade} er et lærefag i Vg2 ${area!.name}, som du har valgt.` };
    case 'programme':
      return area
        ? {
            kind: 'trade',
            tone: 'warn',
            text: `${trade} hører til ${programme!.name}, men ikke til Vg2 ${area.name}.`,
          }
        : { kind: 'trade', tone: 'good', text: `${trade} er et lærefag i ${programme!.name}.` };
    case 'direct':
      return {
        kind: 'trade',
        tone: area ? 'warn' : 'good',
        text: `${trade} kan du gå rett ut i lære i etter Vg1 ${programme!.name}.`,
      };
    case 'crossover':
      return {
        kind: 'trade',
        tone: 'warn',
        text: `${trade} når du med kryssløp til Vg2 ${crossArea!.name}.`,
      };
    case 'none': {
      const owner = programmeOfTrade(trade);
      return {
        kind: 'trade',
        tone: 'neutral',
        text: owner
          ? `${trade} hører til ${owner.name}, ikke til utdanningsprogrammet ditt.`
          : `${trade} hører ikke til utdanningsprogrammet ditt.`,
      };
    }
  }
}

export interface MatchOptions {
  now: Date;
  /** Coordinates of the listing, if known. */
  place?: LatLon | null;
}

export function matchListing(
  listing: Pick<Listing, 'trade' | 'deadline'>,
  profile: MatchProfile,
  { now, place }: MatchOptions,
): ListingMatch {
  const relation = tradeRelation(listing.trade, profile.programmeId, profile.areaId);
  const hasArea = relation.area !== undefined;

  const distanceKm = profile.home && place ? haversineKm(profile.home, place) : null;
  const distance = distanceKm === null ? null : distanceBand(distanceKm);

  const daysLeft = daysUntil(listing.deadline, now);
  const deadline = deadlineState(daysLeft);

  const strongTrade =
    relation.relation === 'area' ||
    (!hasArea && (relation.relation === 'programme' || relation.relation === 'direct'));
  const level: MatchLevel =
    relation.relation === 'none'
      ? 'none'
      : strongTrade && distance !== 'far' && deadline !== 'passed'
        ? 'strong'
        : 'partial';

  const reasonParts = {
    trade: listing.trade,
    distance: distanceKm === null ? null : formatDistance(distanceKm),
    deadline: deadlineText(daysLeft, listing.deadline, now),
  };
  const reason = [reasonParts.trade, reasonParts.distance, reasonParts.deadline].filter(Boolean).join(' · ');

  const notes: MatchNote[] = [tradeNote(listing.trade, relation)];
  if (distanceKm !== null && distance) {
    notes.push({
      kind: 'distance',
      tone: distance === 'far' ? 'warn' : distance === 'near' ? 'good' : 'neutral',
      text:
        distance === 'far'
          ? `${capitalise(formatDistance(distanceKm))}. Da må du trolig flytte for å ta læreplassen.`
          : distance === 'commute'
            ? `${capitalise(formatDistance(distanceKm))}. Det er langt, men mulig å pendle.`
            : `${capitalise(formatDistance(distanceKm))}.`,
    });
  }
  notes.push({
    kind: 'deadline',
    tone: deadline === 'ok' ? 'neutral' : 'warn',
    text:
      deadline === 'passed'
        ? 'Fristen har gått ut. Du kan likevel ta kontakt med bedriften.'
        : deadline === 'soon'
          ? `Fristen er ${formatDaysUntil(listing.deadline, now)}. Søk snart.`
          : `Fristen er ${formatDaysUntil(listing.deadline, now)}.`,
  });

  return {
    level,
    label: level === 'none' ? null : MATCH_LABELS[level],
    relation: relation.relation,
    distanceKm,
    distance,
    deadline,
    daysLeft,
    reasonParts,
    reason,
    notes,
  };
}

function capitalise(text: string): string {
  return text.charAt(0).toLocaleUpperCase('nb') + text.slice(1);
}

/** Matches for many listings, keyed by id. */
export function buildMatches(
  listings: readonly Listing[],
  profile: MatchProfile,
  now: Date,
  placeOf: (listingId: string) => LatLon | undefined,
): Map<string, ListingMatch> {
  return new Map(listings.map((l) => [l.id, matchListing(l, profile, { now, place: placeOf(l.id) })]));
}

// ---------------------------------------------------------------- best-match order

const LEVEL_RANK: Record<MatchLevel, number> = { strong: 0, partial: 1, none: 2 };
const RELATION_RANK: Record<TradeRelation, number> = { area: 0, programme: 1, direct: 2, crossover: 3, none: 4 };
const DISTANCE_RANK: Record<DistanceBand, number> = { near: 0, commute: 1, far: 2 };

/**
 * Best match first: label (strong, partial, none), open before passed, then how close the
 * trade is to the chosen area, then distance band (unknown counts as "commute"), then the
 * nearest deadline. Returns 0 for ties so the caller can add its own tiebreaker.
 */
export function compareMatches(a: ListingMatch, b: ListingMatch): number {
  return (
    LEVEL_RANK[a.level] - LEVEL_RANK[b.level] ||
    Number(a.deadline === 'passed') - Number(b.deadline === 'passed') ||
    RELATION_RANK[a.relation] - RELATION_RANK[b.relation] ||
    DISTANCE_RANK[a.distance ?? 'commute'] - DISTANCE_RANK[b.distance ?? 'commute'] ||
    a.daysLeft - b.daysLeft
  );
}

// ---------------------------------------------------------------- tailored view

/**
 * The tailored filter shown as removable chips: `programme` limits the list to the
 * student's path (own areas, direct trades and kryssløp), `area` further to the trades of
 * the chosen Vg2 area. Both off = "Se alle".
 */
export interface TailorChips {
  programme: boolean;
  area: boolean;
}

/** What the student last chose, and for which profile (persisted). */
export interface TailorChoice extends TailorChips {
  profileKey: string;
}

export type TailorScope = 'area' | 'programme' | 'all';

export function profileKey(profile: Pick<MatchProfile, 'programmeId' | 'areaId'>): string {
  return `${profile.programmeId}|${profile.areaId ?? ''}`;
}

/**
 * The chips in effect. A choice made for another programme or area does not carry over:
 * when the profile changes, the tailored view comes back on (the demo moment: change
 * programme in Innstillinger, come back, the list follows). Chips that make no sense for
 * the profile (no programme, no area) are off.
 */
export function resolveTailor(
  stored: TailorChoice | null | undefined,
  profile: Pick<MatchProfile, 'programmeId' | 'areaId'>,
): TailorChips {
  const hasProgramme = findProgramme(profile.programmeId) !== undefined;
  const hasArea = hasProgramme && findArea(profile.areaId) !== undefined;
  const base = stored && stored.profileKey === profileKey(profile) ? stored : { programme: true, area: true };
  const programme = hasProgramme && base.programme;
  return { programme, area: programme && hasArea && base.area };
}

export function tailorScope(chips: TailorChips): TailorScope {
  if (chips.area) return 'area';
  if (chips.programme) return 'programme';
  return 'all';
}

export function inScope(match: ListingMatch | undefined, scope: TailorScope): boolean {
  if (scope === 'all') return true;
  if (!match) return false;
  return scope === 'area' ? match.relation === 'area' : match.relation !== 'none';
}

export interface MatchCounts {
  strong: number;
  partial: number;
}

export function countMatches(listings: readonly Listing[], matches: ReadonlyMap<string, ListingMatch>): MatchCounts {
  let strong = 0;
  let partial = 0;
  for (const l of listings) {
    const level = matches.get(l.id)?.level;
    if (level === 'strong') strong += 1;
    else if (level === 'partial') partial += 1;
  }
  return { strong, partial };
}
