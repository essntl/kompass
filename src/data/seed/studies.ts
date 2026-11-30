import type { Place } from '@shared/types';
import { findSchool } from './schools';

/**
 * "Videre utdanning": schools and studies a vocational student can apply for next.
 *
 * Everything here is DEMO DATA. The institutions are real, but the offers, the cut-off
 * grades and the descriptions are examples for the pitch, not official figures.
 *
 * - Cut-offs (`cutoff`) are on the same 1–6 grade-average scale as the student's average
 *   ("Vurderinger"), one decimal. Real admission to fagskole, university and university
 *   college counts points (average × 10 plus extra points); we deliberately keep one scale.
 *   `null` means "every qualified applicant got a place last year".
 * - Vg2/Vg3 places are the real schools from `./schools` (their address and coordinates).
 *   Fagskole, university and university-college coordinates are the campus, approximate
 *   (good enough for a distance in km).
 * - Source URLs: generic official pages only, every one opened on 2026-11-27 (HTTP 200,
 *   content checked). No deep links to individual studies.
 */

export type StudyKind = 'vg2' | 'vg3' | 'fagskole' | 'hoyere';

/**
 * How the student qualifies:
 * - `vg1`: Vg1 in a programme that leads to the Vg2 area (own areas and kryssløp),
 * - `vg2`: any completed Vg2 on a vocational programme (Vg3 påbygg),
 * - `vg2-area`: Vg2 in one of `areaIds` (school-based Vg3),
 * - `fagbrev`: a relevant trade certificate from one of `programmeIds` (fagskole),
 * - `yvei`: Y-veien, a relevant trade certificate from one of `programmeIds`, no påbygg,
 * - `gsk`: generell studiekompetanse (for a vocational student: påbygg).
 */
export type StudyBasis =
  | { type: 'vg1' }
  | { type: 'vg2' }
  | { type: 'vg2-area'; areaIds: string[] }
  | { type: 'fagbrev'; programmeIds: string[] }
  | { type: 'yvei'; programmeIds: string[] }
  | { type: 'gsk'; programmeIds?: string[] };

export interface StudySource {
  id: string;
  title: string;
  url: string;
  publisher: string;
}

export interface Study {
  id: string;
  kind: StudyKind;
  /** "Vg2 Industriteknologi", "Maskiningeniør, Y-veien". */
  title: string;
  institution: string;
  /** For Vg2/Vg3: the school in `./schools`. */
  schoolId?: string;
  /** Town shown on the card and used by the place filter: "Oslo", "Lillestrøm". */
  town: string;
  place: Place;
  /** Vg2 programme area (`@shared/programmes`), for Vg2 offers. */
  areaId?: string;
  basis: StudyBasis;
  /** Demo cut-off on the 1–6 scale; null = everyone qualified got in. */
  cutoff: number | null;
  duration: string;
  /** Requirements beyond the basis, e.g. a maths subject. */
  extraRequirements?: string[];
  /** What it leads to, one sentence. */
  leadsTo: string;
  /** One or two sentences about the offer. */
  about: string;
  /** Ids in `STUDY_SOURCES`; the first is the main link. */
  sourceIds: string[];
}

// ---------------------------------------------------------------- sources

export const STUDY_SOURCES: StudySource[] = [
  {
    id: 'vilbli-programmer',
    title: 'Utdanningsprogrammene – finn programområder, yrker og skoler',
    url: 'https://www.vilbli.no/nb/no',
    publisher: 'vilbli.no (fylkeskommunene)',
  },
  {
    id: 'vilbli-pabygg',
    title: 'Påbygging til generell studiekompetanse',
    url: 'https://www.vilbli.no/nb/no/a/pabygging-til-generell-studiekompetanse-6',
    publisher: 'vilbli.no (fylkeskommunene)',
  },
  {
    id: 'vilbli-opplaering-i-bedrift',
    title: 'Hvordan foregår opplæring i bedrift?',
    url: 'https://www.vilbli.no/nb/no/a/hvordan-foregar-opplaering-i-bedrift-6',
    publisher: 'vilbli.no (fylkeskommunene)',
  },
  {
    id: 'samordna-fagskole-krav',
    title: 'Opptakskrav til fagskole',
    url: 'https://www.samordnaopptak.no/fagskole/opptakskrav/',
    publisher: 'Samordna opptak',
  },
  {
    id: 'utdanning-fagskole',
    title: 'Fagskole',
    url: 'https://utdanning.no/tema/utdanning/fagskole',
    publisher: 'Utdanning.no',
  },
  {
    id: 'utdanning-y-veien',
    title: 'Y-veien',
    url: 'https://utdanning.no/tema/yrkesfag_universitet_og_hogskole/y-veien',
    publisher: 'Utdanning.no',
  },
  {
    id: 'samordna-alternative-veier',
    title: 'Alternative veier til enkelte studier (blant annet Y-veien)',
    url: 'https://www.samordnaopptak.no/universitet-og-hogskole/opptakskrav/alternativt-opptak-til-visse-studier.html',
    publisher: 'Samordna opptak',
  },
  {
    id: 'samordna-opptakskrav',
    title: 'Opptakskrav til universitet og høgskole',
    url: 'https://www.samordnaopptak.no/universitet-og-hogskole/opptakskrav/',
    publisher: 'Samordna opptak',
  },
  {
    id: 'samordna-yrkesfag-pabygg',
    title: 'Yrkesfag med påbygging',
    url: 'https://www.samordnaopptak.no/universitet-og-hogskole/opptakskrav/yrkesfag-med-pabygging.html',
    publisher: 'Samordna opptak',
  },
  {
    id: 'samordna-poenggrenser',
    title: 'Poenggrenser for universitet og høgskole',
    url: 'https://www.samordnaopptak.no/universitet-og-hogskole/poengberegning/poenggrenser.html',
    publisher: 'Samordna opptak',
  },
];

const SOURCES_BY_ID = new Map(STUDY_SOURCES.map((s) => [s.id, s]));

export function findStudySource(id: string): StudySource | undefined {
  return SOURCES_BY_ID.get(id);
}

// ---------------------------------------------------------------- places

/** Campus coordinates (approximate) for institutions outside `./schools`. */
const CAMPUS = {
  fagskolenOslo: { label: 'Fagskolen Oslo, Oslo', lat: 59.9235, lon: 10.7905 },
  vikenKjeller: { label: 'Fagskolen Viken, Kjeller', lat: 59.9727, lon: 11.0398 },
  vikenDrammen: { label: 'Fagskolen Viken, Drammen', lat: 59.7395, lon: 10.2045 },
  oslometPilestredet: { label: 'OsloMet, Pilestredet, Oslo', lat: 59.9196, lon: 10.7355 },
  oslometKjeller: { label: 'OsloMet, Kjeller', lat: 59.9739, lon: 11.0441 },
  uioBlindern: { label: 'Universitetet i Oslo, Blindern', lat: 59.94, lon: 10.722 },
  usnKongsberg: { label: 'USN, Kongsberg', lat: 59.665, lon: 9.645 },
  usnPorsgrunn: { label: 'USN, Porsgrunn', lat: 59.1395, lon: 9.664 },
  ntnuTrondheim: { label: 'NTNU, Gløshaugen, Trondheim', lat: 63.419, lon: 10.402 },
} satisfies Record<string, Place>;

// ---------------------------------------------------------------- builders

type Vg2Input = Pick<Study, 'cutoff'> & { schoolId: string; areaId: string; title: string; about: string; leadsTo: string };

/** A Vg2 offer at one of the real schools: place and town come from the school. */
function vg2({ schoolId, areaId, title, cutoff, about, leadsTo }: Vg2Input): Study {
  const school = findSchool(schoolId);
  if (!school) throw new Error(`Unknown school ${schoolId}`);
  return {
    id: `vg2-${schoolId}-${areaId}`,
    kind: 'vg2',
    title,
    institution: school.name,
    schoolId,
    town: townOf(school.place.label),
    place: school.place,
    areaId,
    basis: { type: 'vg1' },
    cutoff,
    duration: '1 år på skole',
    leadsTo,
    about,
    sourceIds: ['vilbli-programmer', 'vilbli-opplaering-i-bedrift'],
  };
}

function pabygg(schoolId: string, cutoff: number | null): Study {
  const school = findSchool(schoolId);
  if (!school) throw new Error(`Unknown school ${schoolId}`);
  return {
    id: `vg3-${schoolId}-pabygg`,
    kind: 'vg3',
    title: 'Vg3 Påbygging til generell studiekompetanse',
    institution: school.name,
    schoolId,
    town: townOf(school.place.label),
    place: school.place,
    basis: { type: 'vg2' },
    cutoff,
    duration: '1 år på skole',
    leadsTo: 'Generell studiekompetanse, så du kan søke de fleste studier på universitet og høgskole.',
    about:
      'Et år med fellesfag som norsk, historie, matematikk og naturfag. Du kan ta det rett etter Vg2 eller etter fagbrevet.',
    sourceIds: ['vilbli-pabygg', 'samordna-yrkesfag-pabygg'],
  };
}

function schoolPlace(schoolId: string): Place {
  const school = findSchool(schoolId);
  if (!school) throw new Error(`Unknown school ${schoolId}`);
  return school.place;
}

/** "Kabelgata 10, Oslo" → "Oslo"; "Brages vei 1, Asker" → "Asker". */
function townOf(label: string): string {
  const parts = label.split(',');
  return (parts[parts.length - 1] ?? label).trim();
}

// ---------------------------------------------------------------- the offers

export const STUDIES: Study[] = [
  // ------------------------------------------------ Vg2 Teknologi- og industrifag
  vg2({
    schoolId: 'kuben',
    areaId: 'tp-industriteknologi',
    title: 'Vg2 Industriteknologi',
    cutoff: 3.6,
    about: 'Sveising, maskinering, CNC og montering i godt utstyrte verksteder. Mye praksis i bedrift gjennom YFF.',
    leadsTo: 'Læretid og fagbrev, for eksempel som industrimekaniker, CNC-operatør eller sveiser.',
  }),
  vg2({
    schoolId: 'kuben',
    areaId: 'tp-kjoretoy',
    title: 'Vg2 Kjøretøy',
    cutoff: 3.9,
    about: 'Feilsøking, service og reparasjon av personbiler, tunge kjøretøy og motorsykler.',
    leadsTo: 'Læretid og fagbrev som bilmekaniker, motormekaniker eller sykkelmekaniker.',
  }),
  vg2({
    schoolId: 'etterstad',
    areaId: 'tp-kjoretoy',
    title: 'Vg2 Kjøretøy',
    cutoff: 3.4,
    about: 'Bilverksted på skolen og tett samarbeid med bilforhandlere i Oslo.',
    leadsTo: 'Læretid og fagbrev som bilmekaniker, lette eller tunge kjøretøy.',
  }),
  vg2({
    schoolId: 'etterstad',
    areaId: 'tp-bilskade-lakk-karosseri',
    title: 'Vg2 Bilskade, lakk og karosseri',
    cutoff: null,
    about: 'Retting, sveising og lakkering av biler, med egen lakkbod på skolen.',
    leadsTo: 'Læretid og fagbrev som bilskadereparatør eller billakkerer.',
  }),
  vg2({
    schoolId: 'stovner',
    areaId: 'tp-industriteknologi',
    title: 'Vg2 Industriteknologi',
    cutoff: 3.0,
    about: 'Små klasser med mye verkstedtid. Du prøver flere fag før du velger lærefag.',
    leadsTo: 'Læretid og fagbrev, for eksempel som industrimekaniker, platearbeider eller sveiser.',
  }),
  vg2({
    schoolId: 'skedsmo',
    areaId: 'tp-industriteknologi',
    title: 'Vg2 Industriteknologi',
    cutoff: 3.3,
    about: 'Tett på industribedriftene på Romerike, med praksis i bedrift hver uke.',
    leadsTo: 'Læretid og fagbrev som industrimekaniker, CNC-operatør eller industrimontør.',
  }),
  vg2({
    schoolId: 'skedsmo',
    areaId: 'el-flyfag',
    title: 'Vg2 Flyfag',
    cutoff: 4.6,
    about: 'Vedlikehold av fly og helikopter, nær flymiljøet på Kjeller og Gardermoen. Mange søkere.',
    leadsTo: 'Læretid og fagbrev som flymotormekaniker, flysystemmekaniker eller avioniker.',
  }),
  vg2({
    schoolId: 'jessheim',
    areaId: 'tp-transport-logistikk',
    title: 'Vg2 Transport og logistikk',
    cutoff: 3.2,
    about: 'Lager, logistikk og kjøring, med Gardermoen og store lagre i nærheten.',
    leadsTo: 'Læretid og fagbrev som logistikkoperatør eller yrkessjåfør.',
  }),
  vg2({
    schoolId: 'rud',
    areaId: 'tp-kjemiprosess-laboratorie',
    title: 'Vg2 Kjemiprosess- og laboratoriefag',
    cutoff: 4.1,
    about: 'Kjemi, prosessteknikk og laboratoriearbeid. Passer om du liker naturfag og nøyaktig arbeid.',
    leadsTo: 'Læretid og fagbrev som faglaborant eller fagoperatør i kjemisk prosessindustri.',
  }),
  vg2({
    schoolId: 'eidsvoll',
    areaId: 'tp-arbeidsmaskiner',
    title: 'Vg2 Arbeidsmaskiner',
    cutoff: null,
    about: 'Reparasjon av anleggsmaskiner, traktorer og trucker, med mye hydraulikk og elektronikk.',
    leadsTo: 'Læretid og fagbrev som anleggsmaskinmekaniker eller landbruksmaskinmekaniker.',
  }),
  vg2({
    schoolId: 'bleiker',
    areaId: 'el-automatisering',
    title: 'Vg2 Automatisering',
    cutoff: 4.3,
    about: 'Styring av maskiner og prosessanlegg med PLS og robotikk. Åpent for deg fra Vg1 Teknologi- og industrifag også.',
    leadsTo: 'Læretid og fagbrev som automatiker eller tavlemontør.',
  }),
  vg2({
    schoolId: 'ullern',
    areaId: 'el-kulde-varmepumpe-ventilasjon',
    title: 'Vg2 Kulde-, varmepumpe- og ventilasjonsteknikk',
    cutoff: 3.7,
    about: 'Montering og service på varmepumper, kjøleanlegg og ventilasjon i bygg.',
    leadsTo: 'Læretid og fagbrev som kulde- og varmepumpetekniker eller ventilasjonstekniker.',
  }),

  // ------------------------------------------------ Vg2 Elektro og datateknologi
  vg2({
    schoolId: 'elvebakken',
    areaId: 'el-elenergi-ekom',
    title: 'Vg2 Elenergi og ekom',
    cutoff: 4.4,
    about: 'Elektriske installasjoner, energi og ekom. Et av de mest søkte elektrotilbudene i Oslo.',
    leadsTo: 'Læretid og fagbrev som elektriker, energimontør eller heismontør.',
  }),
  vg2({
    schoolId: 'bjertnes',
    areaId: 'el-elenergi-ekom',
    title: 'Vg2 Elenergi og ekom',
    cutoff: 3.8,
    about: 'Installasjon og feilsøking i boliger og næringsbygg, med praksis i lokale elektrobedrifter.',
    leadsTo: 'Læretid og fagbrev som elektriker eller energimontør.',
  }),
  vg2({
    schoolId: 'kuben',
    areaId: 'el-datateknologi-elektronikk',
    title: 'Vg2 Datateknologi og elektronikk',
    cutoff: 4.0,
    about: 'Elektronikk, nettverk og datamaskiner, fra lodding til feilsøking.',
    leadsTo: 'Læretid og fagbrev som dataelektroniker eller produksjonselektroniker.',
  }),

  // ------------------------------------------------ Vg2 Helse- og oppvekstfag
  vg2({
    schoolId: 'ulsrud',
    areaId: 'hs-helsearbeiderfag',
    title: 'Vg2 Helsearbeiderfag',
    cutoff: 3.5,
    about: 'Pleie og omsorg for mennesker i alle aldre, med praksis på sykehjem og sykehus.',
    leadsTo: 'Læretid og fagbrev som helsefagarbeider.',
  }),
  vg2({
    schoolId: 'sandvika',
    areaId: 'hs-barne-ungdomsarbeider',
    title: 'Vg2 Barne- og ungdomsarbeiderfag',
    cutoff: 3.4,
    about: 'Lek, læring og omsorg for barn og unge, med praksis i barnehage og skole.',
    leadsTo: 'Læretid og fagbrev som barne- og ungdomsarbeider.',
  }),
  vg2({
    schoolId: 'ullern',
    areaId: 'hs-ambulansefag',
    title: 'Vg2 Ambulansefag',
    cutoff: 4.8,
    about: 'Akuttmedisin, førstehjelp og pasientbehandling. Få plasser og mange søkere.',
    leadsTo: 'Læretid og fagbrev som ambulansearbeider.',
  }),
  vg2({
    schoolId: 'mailand',
    areaId: 'hs-helseservicefag',
    title: 'Vg2 Helseservicefag',
    cutoff: 3.9,
    about: 'Kontorarbeid, kommunikasjon og service i helsevesenet.',
    leadsTo: 'Vg3 i skole som helsesekretær, apotektekniker eller tannhelsesekretær.',
  }),

  // ------------------------------------------------ Vg2 Bygg- og anleggsteknikk
  vg2({
    schoolId: 'hellerud',
    areaId: 'ba-tomrer',
    title: 'Vg2 Tømrer',
    cutoff: 3.6,
    about: 'Du bygger hus fra grunnmur til tak, både på skolen og ute på byggeplass.',
    leadsTo: 'Læretid og svennebrev som tømrer.',
  }),
  vg2({
    schoolId: 'hellerud',
    areaId: 'ba-rorlegger',
    title: 'Vg2 Rørlegger',
    cutoff: 3.3,
    about: 'Vann, varme og sanitær i boliger og næringsbygg.',
    leadsTo: 'Læretid og svennebrev som rørlegger.',
  }),
  vg2({
    schoolId: 'nesbru',
    areaId: 'ba-tomrer',
    title: 'Vg2 Tømrer',
    cutoff: 3.2,
    about: 'Praktisk byggfag med eget byggeprosjekt gjennom året.',
    leadsTo: 'Læretid og svennebrev som tømrer.',
  }),
  vg2({
    schoolId: 'kjelle',
    areaId: 'ba-anleggsteknikk',
    title: 'Vg2 Anleggsteknikk',
    cutoff: null,
    about: 'Gravemaskin, hjullaster og veibygging på skolens eget øvingsområde.',
    leadsTo: 'Læretid og fagbrev som anleggsmaskinfører eller vei- og anleggsfagarbeider.',
  }),

  // ------------------------------------------------ Vg2 Informasjonsteknologi og medieproduksjon
  vg2({
    schoolId: 'mailand',
    areaId: 'im-informasjonsteknologi',
    title: 'Vg2 Informasjonsteknologi',
    cutoff: 4.5,
    about: 'Drift av nettverk og servere, programmering og IT-sikkerhet.',
    leadsTo: 'Læretid og fagbrev som IT-utvikler eller IT-driftstekniker.',
  }),
  vg2({
    schoolId: 'bleiker',
    areaId: 'im-medieproduksjon',
    title: 'Vg2 Medieproduksjon',
    cutoff: 4.2,
    about: 'Foto, film, lyd og grafisk design i eget mediestudio.',
    leadsTo: 'Læretid og fagbrev som mediedesigner, medietekniker eller innholdsprodusent.',
  }),

  // ------------------------------------------------ Vg2 Restaurant- og matfag, Naturbruk
  vg2({
    schoolId: 'etterstad',
    areaId: 'rm-kokk-servitor',
    title: 'Vg2 Kokk- og servitørfag',
    cutoff: 3.1,
    about: 'Matlaging og servering i skolens egen restaurant.',
    leadsTo: 'Læretid og fagbrev som kokk eller servitør.',
  }),
  vg2({
    schoolId: 'hvam',
    areaId: 'na-landbruk-gartner',
    title: 'Vg2 Landbruk og gartnernæring',
    cutoff: null,
    about: 'Dyr, planter og maskiner på skolens gårdsbruk.',
    leadsTo: 'Læretid og fagbrev som gartner, eller videre til Vg3 landbruk.',
  }),

  // ------------------------------------------------ Vg3
  pabygg('kuben', 3.4),
  pabygg('etterstad', 3.2),
  pabygg('bjertnes', null),
  pabygg('jessheim', 3.0),
  {
    id: 'vg3-mailand-helsesekretaer',
    kind: 'vg3',
    title: 'Vg3 Helsesekretær',
    institution: 'Mailand videregående skole',
    schoolId: 'mailand',
    town: 'Lørenskog',
    place: schoolPlace('mailand'),
    basis: { type: 'vg2-area', areaIds: ['hs-helseservicefag'] },
    cutoff: 4.0,
    duration: '1 år på skole',
    leadsTo: 'Vitnemål med yrkeskompetanse og autorisasjon som helsesekretær.',
    about: 'Et skoleår der du lærer pasientmottak, journalføring og laboratoriearbeid.',
    sourceIds: ['vilbli-programmer'],
  },

  // ------------------------------------------------ Fagskole
  {
    id: 'fs-oslo-maskinteknikk',
    kind: 'fagskole',
    title: 'Maskinteknikk',
    institution: 'Fagskolen Oslo',
    town: 'Oslo',
    place: CAMPUS.fagskolenOslo,
    basis: { type: 'fagbrev', programmeIds: ['tp'] },
    cutoff: 3.5,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad som tekniker innen maskin, for eksempel som arbeidsleder eller konstruktør.',
    about: 'Konstruksjon, produksjon og vedlikehold av maskiner, med mye prosjektarbeid sammen med bedrifter.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-oslo-elkraft',
    kind: 'fagskole',
    title: 'Elkraft',
    institution: 'Fagskolen Oslo',
    town: 'Oslo',
    place: CAMPUS.fagskolenOslo,
    basis: { type: 'fagbrev', programmeIds: ['el'] },
    cutoff: 3.8,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad innen elkraft, ofte som installatør eller prosjektleder.',
    about: 'Planlegging og ledelse av elektriske anlegg. Bygger videre på fagbrevet som elektriker.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-oslo-bygg',
    kind: 'fagskole',
    title: 'Bygg',
    institution: 'Fagskolen Oslo',
    town: 'Oslo',
    place: CAMPUS.fagskolenOslo,
    basis: { type: 'fagbrev', programmeIds: ['ba'] },
    cutoff: 3.6,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad som byggtekniker, for eksempel som formann eller anleggsleder.',
    about: 'Prosjektering, kalkulasjon og ledelse på byggeplass.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-oslo-nettverk',
    kind: 'fagskole',
    title: 'Nettverksteknologi og IT-sikkerhet',
    institution: 'Fagskolen Oslo',
    town: 'Oslo',
    place: CAMPUS.fagskolenOslo,
    basis: { type: 'fagbrev', programmeIds: ['im', 'el'] },
    cutoff: 3.9,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad innen IT-drift, for eksempel som nettverkstekniker.',
    about: 'Drift og sikring av nettverk, servere og skytjenester.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-oslo-psykisk-helse',
    kind: 'fagskole',
    title: 'Psykisk helsearbeid og rusarbeid',
    institution: 'Fagskolen Oslo',
    town: 'Oslo',
    place: CAMPUS.fagskolenOslo,
    basis: { type: 'fagbrev', programmeIds: ['hs'] },
    cutoff: null,
    duration: '1 år på heltid eller 2 år deltid',
    leadsTo: 'Fagskolegrad som gir deg mer ansvar som helsefagarbeider.',
    about: 'Samtaler, oppfølging og miljøarbeid med mennesker som har psykiske plager eller rusproblemer.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-viken-produksjonsteknikk',
    kind: 'fagskole',
    title: 'Produksjonsteknikk',
    institution: 'Fagskolen Viken',
    town: 'Kjeller',
    place: CAMPUS.vikenKjeller,
    basis: { type: 'fagbrev', programmeIds: ['tp'] },
    cutoff: null,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad innen produksjon, for eksempel som produksjonsleder eller kvalitetsansvarlig.',
    about: 'Planlegging og forbedring av produksjon i industrien, med lean og kvalitetsstyring.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-viken-automatisering',
    kind: 'fagskole',
    title: 'Automatisering og robotikk',
    institution: 'Fagskolen Viken',
    town: 'Kjeller',
    place: CAMPUS.vikenKjeller,
    basis: { type: 'fagbrev', programmeIds: ['tp', 'el'] },
    cutoff: 3.4,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad innen automasjon, for eksempel som automasjonstekniker.',
    about: 'PLS-programmering, robotceller og styringssystemer.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },
  {
    id: 'fs-viken-kjoretoy',
    kind: 'fagskole',
    title: 'Kjøretøyteknikk',
    institution: 'Fagskolen Viken',
    town: 'Drammen',
    place: CAMPUS.vikenDrammen,
    basis: { type: 'fagbrev', programmeIds: ['tp'] },
    cutoff: null,
    duration: '2 år på heltid',
    leadsTo: 'Fagskolegrad innen kjøretøy, for eksempel som verkstedleder eller servicerådgiver.',
    about: 'Elbiler, diagnoseverktøy og ledelse av verksted.',
    sourceIds: ['samordna-fagskole-krav', 'utdanning-fagskole'],
  },

  // ------------------------------------------------ Y-veien
  {
    id: 'yv-oslomet-maskin',
    kind: 'hoyere',
    title: 'Maskiningeniør, Y-veien',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'yvei', programmeIds: ['tp'] },
    cutoff: 4.2,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som maskiningeniør.',
    about: 'Ingeniørstudium lagt til rette for deg med fagbrev. Ekstra matte og fysikk det første året.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },
  {
    id: 'yv-oslomet-elektro',
    kind: 'hoyere',
    title: 'Elektroingeniør, Y-veien',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'yvei', programmeIds: ['el'] },
    cutoff: 4.4,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som elektroingeniør.',
    about: 'Elkraft, elektronikk og automatisering, for deg med fagbrev fra elektrofag.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },
  {
    id: 'yv-oslomet-bygg',
    kind: 'hoyere',
    title: 'Bygningsingeniør, Y-veien',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'yvei', programmeIds: ['ba'] },
    cutoff: 4.0,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som bygningsingeniør.',
    about: 'Konstruksjon og prosjektering av bygg, for deg med fagbrev fra byggfag.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },
  {
    id: 'yv-usn-maskin',
    kind: 'hoyere',
    title: 'Maskiningeniør, Y-veien',
    institution: 'Universitetet i Sørøst-Norge',
    town: 'Kongsberg',
    place: CAMPUS.usnKongsberg,
    basis: { type: 'yvei', programmeIds: ['tp'] },
    cutoff: 3.6,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som maskiningeniør.',
    about: 'Tett på teknologibedriftene i Kongsberg, med mange praktiske prosjekter.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },
  {
    id: 'yv-usn-prosess',
    kind: 'hoyere',
    title: 'Prosessteknologi, Y-veien',
    institution: 'Universitetet i Sørøst-Norge',
    town: 'Porsgrunn',
    place: CAMPUS.usnPorsgrunn,
    basis: { type: 'yvei', programmeIds: ['tp'] },
    cutoff: null,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som prosessingeniør.',
    about: 'Kjemi og prosesstyring, nær prosessindustrien i Grenland.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },
  {
    id: 'yv-ntnu-maskin',
    kind: 'hoyere',
    title: 'Ingeniør maskin, Y-veien',
    institution: 'NTNU',
    town: 'Trondheim',
    place: CAMPUS.ntnuTrondheim,
    basis: { type: 'yvei', programmeIds: ['tp'] },
    cutoff: 4.6,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som maskiningeniør.',
    about: 'Et av de største ingeniørmiljøene i landet. Mange søkere.',
    sourceIds: ['utdanning-y-veien', 'samordna-alternative-veier'],
  },

  // ------------------------------------------------ Universitet og høgskole (generell studiekompetanse)
  {
    id: 'hu-oslomet-maskin',
    kind: 'hoyere',
    title: 'Maskiningeniør',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'gsk' },
    cutoff: 4.5,
    duration: '3 år (bachelor)',
    extraRequirements: ['Matematikk R1 (eller S1 og S2) og fysikk 1 fra videregående.'],
    leadsTo: 'Bachelorgrad som maskiningeniør.',
    about: 'Det vanlige ingeniørstudiet. Med fagbrev fra teknologi- og industrifag kan Y-veien være en kortere vei inn.',
    sourceIds: ['samordna-opptakskrav', 'samordna-yrkesfag-pabygg'],
  },
  {
    id: 'hu-oslomet-sykepleie',
    kind: 'hoyere',
    title: 'Sykepleie',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'gsk' },
    cutoff: 4.6,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad og autorisasjon som sykepleier.',
    about: 'Teori og lange praksisperioder på sykehus og i kommunen.',
    sourceIds: ['samordna-opptakskrav', 'samordna-yrkesfag-pabygg'],
  },
  {
    id: 'hu-oslomet-barnehagelaerer',
    kind: 'hoyere',
    title: 'Barnehagelærer',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Oslo',
    place: CAMPUS.oslometPilestredet,
    basis: { type: 'gsk' },
    cutoff: null,
    duration: '3 år (bachelor)',
    leadsTo: 'Bachelorgrad som barnehagelærer.',
    about: 'Pedagogikk, lek og språk, med praksis i barnehage hvert år.',
    sourceIds: ['samordna-opptakskrav', 'samordna-yrkesfag-pabygg'],
  },
  {
    id: 'hu-oslomet-yrkesfaglaerer-tp',
    kind: 'hoyere',
    title: 'Yrkesfaglærer i teknologi- og industrifag',
    institution: 'OsloMet – storbyuniversitetet',
    town: 'Kjeller',
    place: CAMPUS.oslometKjeller,
    basis: { type: 'gsk', programmeIds: ['tp'] },
    cutoff: null,
    duration: '3 år (bachelor)',
    extraRequirements: ['Fagbrev i et fag fra teknologi- og industrifag og to års relevant arbeid.'],
    leadsTo: 'Bachelorgrad som yrkesfaglærer, så du kan undervise i videregående.',
    about: 'For deg som vil lære bort faget ditt. Du tar det når du har fagbrev og erfaring.',
    sourceIds: ['samordna-opptakskrav', 'samordna-yrkesfag-pabygg'],
  },
  {
    id: 'hu-uio-informatikk',
    kind: 'hoyere',
    title: 'Informatikk: programmering og systemarkitektur',
    institution: 'Universitetet i Oslo',
    town: 'Oslo',
    place: CAMPUS.uioBlindern,
    basis: { type: 'gsk' },
    cutoff: 5.1,
    duration: '3 år (bachelor)',
    extraRequirements: ['Matematikk R1 (eller S1 og S2) fra videregående.'],
    leadsTo: 'Bachelorgrad i informatikk, for eksempel videre til jobb som utvikler.',
    about: 'Programmering, algoritmer og hvordan store datasystemer bygges.',
    sourceIds: ['samordna-opptakskrav', 'samordna-yrkesfag-pabygg'],
  },
];

const STUDIES_BY_ID = new Map(STUDIES.map((s) => [s.id, s]));

export function findStudy(id: string | null | undefined): Study | undefined {
  return id ? STUDIES_BY_ID.get(id) : undefined;
}
