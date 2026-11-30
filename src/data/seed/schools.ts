import type { Place } from '@shared/types';
import { SEED_SCHOOL, SEED_SCHOOL_NAME } from './places';

/**
 * Real upper-secondary schools in Oslo and Akershus that offer vocational programmes.
 *
 * - Addresses: the schools' own websites (*.vgs.no, afk.no), looked up 2026-11-27.
 * - Coordinates: the Entur geocoder for that address (through `/api/entur/geocode`), so the
 *   route planner finds real trips. Hvam is the geocoder's point for the school itself.
 * - `programmeIds`: the Vg1 yrkesfag programmes on the schools' pages, mapped to
 *   `@shared/programmes` ids. Demo accuracy: the offer changes from year to year.
 */
export interface UpperSecondarySchool {
  id: string;
  name: string;
  place: Place;
  /** "Oslo" or "Akershus". */
  county: string;
  /** `EducationProgramme.id`s offered at Vg1. */
  programmeIds: string[];
}

export const DEFAULT_SCHOOL_ID = 'kuben';

export const SCHOOLS: UpperSecondarySchool[] = [
  // ------------------------------------------------------------ Oslo
  {
    id: DEFAULT_SCHOOL_ID,
    name: SEED_SCHOOL_NAME,
    place: SEED_SCHOOL,
    county: 'Oslo',
    programmeIds: ['ba', 'el', 'hs', 'im', 'tp'],
  },
  {
    id: 'elvebakken',
    name: 'Elvebakken videregående skole',
    place: { label: 'Vestre Elvebakke 3, Oslo', lat: 59.919001, lon: 10.752918 },
    county: 'Oslo',
    programmeIds: ['el'],
  },
  {
    id: 'etterstad',
    name: 'Etterstad videregående skole',
    place: { label: 'Etterstadsletta 5, Oslo', lat: 59.90968, lon: 10.796448 },
    county: 'Oslo',
    programmeIds: ['el', 'rm', 'sr', 'tp'],
  },
  {
    id: 'hellerud',
    name: 'Hellerud videregående skole',
    place: { label: 'Wilhelm Stenersens vei 6, Oslo', lat: 59.91439, lon: 10.840193 },
    county: 'Oslo',
    programmeIds: ['ba'],
  },
  {
    id: 'stovner',
    name: 'Stovner videregående skole',
    place: { label: 'Karl Fossums vei 25, Oslo', lat: 59.960505, lon: 10.926775 },
    county: 'Oslo',
    programmeIds: ['ba', 'hs', 'na', 'tp'],
  },
  {
    id: 'ullern',
    name: 'Ullern videregående skole',
    place: { label: 'Ullernchausséen 66, Oslo', lat: 59.931133, lon: 10.663453 },
    county: 'Oslo',
    programmeIds: ['el', 'hs'],
  },
  {
    id: 'ulsrud',
    name: 'Ulsrud videregående skole',
    place: { label: 'Tor Jonssons veg 5, Oslo', lat: 59.885789, lon: 10.850675 },
    county: 'Oslo',
    programmeIds: ['hs'],
  },
  // ------------------------------------------------------------ Akershus
  {
    id: 'bjertnes',
    name: 'Bjertnes videregående skole',
    place: { label: 'Kvernstuveien 1, Nittedal', lat: 60.049009, lon: 10.880189 },
    county: 'Akershus',
    programmeIds: ['ba', 'el', 'hs', 'sr'],
  },
  {
    id: 'bleiker',
    name: 'Bleiker videregående skole',
    place: { label: 'Brages vei 1, Asker', lat: 59.826876, lon: 10.445602 },
    county: 'Akershus',
    programmeIds: ['el', 'hs', 'im', 'sr', 'tp'],
  },
  {
    id: 'eidsvoll',
    name: 'Eidsvoll videregående skole',
    place: { label: 'Jon Sørensens veg 8, Eidsvoll', lat: 60.337113, lon: 11.26311 },
    county: 'Akershus',
    programmeIds: ['ba', 'el', 'hs', 'tp'],
  },
  {
    id: 'hvam',
    name: 'Hvam videregående skole',
    place: { label: 'Hvamsalléen 30, Hvam', lat: 60.10428, lon: 11.3762 },
    county: 'Akershus',
    programmeIds: ['na'],
  },
  {
    id: 'jessheim',
    name: 'Jessheim videregående skole',
    place: { label: 'Ringvegen 60, Jessheim', lat: 60.146078, lon: 11.162455 },
    county: 'Akershus',
    programmeIds: ['hs', 'sr', 'tp'],
  },
  {
    id: 'kjelle',
    name: 'Kjelle videregående skole',
    place: { label: 'Haneborgveien 32, Bjørkelangen', lat: 59.88791, lon: 11.57869 },
    county: 'Akershus',
    programmeIds: ['ba', 'na'],
  },
  {
    id: 'mailand',
    name: 'Mailand videregående skole',
    place: { label: 'Mailandveien 24, Lørenskog', lat: 59.929469, lon: 10.960062 },
    county: 'Akershus',
    programmeIds: ['hs', 'im', 'sr'],
  },
  {
    id: 'nannestad',
    name: 'Nannestad videregående skole',
    place: { label: 'Smedstuvegen 2, Nannestad', lat: 60.219915, lon: 11.020279 },
    county: 'Akershus',
    programmeIds: ['hs', 'im', 'rm', 'sr'],
  },
  {
    id: 'nesbru',
    name: 'Nesbru videregående skole',
    place: { label: 'Torstadåsen 7, Asker', lat: 59.867085, lon: 10.485101 },
    county: 'Akershus',
    programmeIds: ['ba'],
  },
  {
    id: 'rud',
    name: 'Rud videregående skole',
    place: { label: 'Hauger skolevei 15, Bærum', lat: 59.908088, lon: 10.500407 },
    county: 'Akershus',
    programmeIds: ['dt', 'el', 'fd', 'hs', 'tp'],
  },
  {
    id: 'sandvika',
    name: 'Sandvika videregående skole',
    place: { label: 'Elias Smiths vei 15, Bærum', lat: 59.892798, lon: 10.517607 },
    county: 'Akershus',
    programmeIds: ['hs'],
  },
  {
    id: 'skedsmo',
    name: 'Skedsmo videregående skole',
    place: { label: 'Vestbygata 61, Lillestrøm', lat: 59.965417, lon: 11.040337 },
    county: 'Akershus',
    programmeIds: ['ba', 'dt', 'el', 'sr', 'tp'],
  },
];

export function findSchool(id: string | null | undefined): UpperSecondarySchool | undefined {
  return id ? SCHOOLS.find((s) => s.id === id) : undefined;
}

/** Matches a school by name, ignoring case and surrounding spaces (for migrating old data). */
export function findSchoolByName(name: string | null | undefined): UpperSecondarySchool | undefined {
  const key = name?.trim().toLowerCase();
  return key ? SCHOOLS.find((s) => s.name.toLowerCase() === key) : undefined;
}

/** Schools that offer the programme at Vg1, in list order. */
export function schoolsOffering(programmeId: string): UpperSecondarySchool[] {
  return SCHOOLS.filter((s) => s.programmeIds.includes(programmeId));
}
