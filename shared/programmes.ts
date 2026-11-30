/**
 * The Norwegian vocational education programmes (yrkesfaglige utdanningsprogram, LK20),
 * their Vg2 programme areas and the trades (lærefag) each area leads to.
 *
 * Sources (checked 2026-11-27):
 * - Programme names and the Vg2 list of every programme: vilbli.no ("Opplæringsløpet").
 * - Trade names: the occupation titles on vilbli.no ("Yrker"), e.g. "Industrimekaniker" for
 *   industrimekanikerfaget. `Listing.trade` uses exactly these strings.
 * - Which trade belongs to which Vg2 area: vilbli.no does not render that server-side, so it
 *   is based on the LK20 offer structure as described on Wikipedia and udir.no. Good enough
 *   for a demo; not an official mapping.
 *
 * Only apprenticeship trades are listed. Vg2 areas that lead only to a school-based Vg3
 * (e.g. Helseservicefag, Hudpleie) therefore have no trades.
 */

export interface ProgrammeArea {
  /** Stable id, `<programmeId>-<slug>`, e.g. "tp-industriteknologi". */
  id: string;
  /** e.g. "Industriteknologi" (shown as "Vg2 Industriteknologi"). */
  name: string;
  level: 'Vg2';
  /** Trade (lærefag) names as occupation titles, e.g. "Industrimekaniker". */
  trades: string[];
}

export interface EducationProgramme {
  /** Stable id, vilbli's programme code, e.g. "tp". */
  id: string;
  /** e.g. "Teknologi- og industrifag" (shown as "Vg1 Teknologi- og industrifag"). */
  name: string;
  /** The programme's own Vg2 areas. */
  areas: ProgrammeArea[];
  /** Vg2 areas of other programmes open to this Vg1 ("kryssløp"), by area id. */
  crossAreaIds?: string[];
  /** Trades you can start an apprenticeship in straight after Vg1 ("3-årig" løp). */
  directTrades?: string[];
}

const area = (id: string, name: string, trades: string[]): ProgrammeArea => ({
  id,
  name,
  level: 'Vg2',
  trades,
});

export const EDUCATION_PROGRAMMES: EducationProgramme[] = [
  {
    id: 'ba',
    name: 'Bygg- og anleggsteknikk',
    areas: [
      area('ba-anleggsgartner', 'Anleggsgartner', ['Anleggsgartner']),
      area('ba-anleggsteknikk', 'Anleggsteknikk', [
        'Anleggsmaskinfører',
        'Anleggsrørlegger',
        'Asfaltør',
        'Banemontør',
        'Brønnborer fastland',
        'Fjell- og bergverksarbeider',
        'Fundamenteringsarbeider',
        'Vei- og anleggsfagarbeider',
        'Veidrift- og veivedlikeholdsarbeider',
      ]),
      area('ba-betong-og-mur', 'Betong og mur', ['Betongfagarbeider', 'Murer- og flislegger']),
      area('ba-klima-energi-miljo', 'Klima, energi og miljøteknikk', [
        'Blikkenslager',
        'Isolatør',
        'Tak- og membrantekker',
      ]),
      area('ba-overflateteknikk', 'Overflateteknikk', ['Maler', 'Industrimaler']),
      area('ba-rorlegger', 'Rørlegger', ['Rørlegger']),
      area('ba-treteknikk', 'Treteknikk', [
        'Industrisnekker',
        'Snekker',
        'Fagoperatør i trelast- og limtreproduksjon',
      ]),
      area('ba-tomrer', 'Tømrer', ['Tømrer']),
    ],
    crossAreaIds: ['dt-trearbeid'],
    directTrades: [
      'Brannforebygger',
      'Byggdrifter',
      'Byggmontør',
      'Gipsmaker',
      'Glassfagarbeider',
      'Renholdsoperatør',
      'Steinfagarbeider',
      'Stillasbygger',
    ],
  },
  {
    id: 'el',
    name: 'Elektro og datateknologi',
    areas: [
      area('el-automatisering', 'Automatisering', [
        'Automatiker',
        'Tavlemontør',
        'Vikler',
        'Låsesmed',
        'FU-operatør',
      ]),
      area('el-datateknologi-elektronikk', 'Datateknologi og elektronikk', [
        'Dataelektroniker',
        'Produksjonselektroniker',
        'Telekommunikasjonsmontør',
        'Optroniker',
        'Romteknolog',
      ]),
      area('el-drone', 'Drone', ['Droneoperatør']),
      area('el-elenergi-ekom', 'Elenergi og ekom', [
        'Elektriker',
        'Energimontør',
        'Energioperatør',
        'Elektroreparatør',
        'Heismontør',
        'Signalmontør',
        'Togelektriker',
        'Maritim elektriker',
      ]),
      area('el-flyfag', 'Flyfag', [
        'Avioniker',
        'Flymotormekaniker',
        'Flystrukturmekaniker',
        'Flysystemmekaniker',
      ]),
      area('el-kulde-varmepumpe-ventilasjon', 'Kulde-, varmepumpe- og ventilasjonsteknikk', [
        'Kulde- og varmepumpetekniker',
        'Ventilasjonstekniker',
      ]),
    ],
    crossAreaIds: [
      'tp-arbeidsmaskiner',
      'tp-bronnteknikk',
      'tp-industriteknologi',
      'tp-kjemiprosess-laboratorie',
      'tp-kjoretoy',
      'tp-maritime-fag',
      'dt-urmaker',
    ],
  },
  {
    id: 'fd',
    name: 'Frisør, blomster, interiør og eksponeringsdesign',
    areas: [
      area('fd-blomsterdekorator', 'Blomsterdekoratør', ['Blomsterdekoratør']),
      area('fd-frisor', 'Frisør', ['Frisør']),
      area('fd-interior-eksponeringsdesign', 'Interiør og eksponeringsdesign', [
        'Interiørkonsulent',
        'Eksponeringsdesigner',
        'Profileringsdesigner',
      ]),
    ],
    directTrades: ['Maskør- og parykkmaker'],
  },
  {
    id: 'hs',
    name: 'Helse- og oppvekstfag',
    areas: [
      area('hs-aktivitor', 'Aktivitør', ['Aktivitør']),
      area('hs-ambulansefag', 'Ambulansefag', ['Ambulansearbeider']),
      area('hs-barne-ungdomsarbeider', 'Barne- og ungdomsarbeiderfag', [
        'Barne- og ungdomsarbeider',
      ]),
      area('hs-fotterapi-ortopediteknikk', 'Fotterapi og ortopediteknikk', ['Ortopeditekniker']),
      area('hs-helsearbeiderfag', 'Helsearbeiderfag', ['Helsefagarbeider', 'Portør']),
      // Leads to Vg3 in school (apotektekniker, helsesekretær, tannhelsesekretær).
      area('hs-helseservicefag', 'Helseservicefag', []),
      // Leads to Vg3 Hudpleier in school.
      area('hs-hudpleie', 'Hudpleie', []),
    ],
  },
  {
    id: 'dt',
    name: 'Håndverk, design og produktutvikling',
    areas: [
      area('dt-batbygger', 'Båtbygger', ['Komposittbåtbygger', 'Trebåtbygger']),
      area('dt-duodji', 'Duodji', [
        'Horn-, bein- og metallduojár',
        'Skinn- og pelsduojár',
        'Tekstilduojár',
        'Treduojár',
        'Ull- og garnduojár',
      ]),
      area('dt-gull-solvsmed', 'Gull- og sølvsmedhåndverk', [
        'Gullsmed',
        'Sølvsmed',
        'Filigranssølvsmed',
      ]),
      area('dt-smed', 'Smed', ['Smed']),
      area('dt-som-tekstil', 'Søm og tekstilhåndverk', [
        'Kjole- og draktsyer',
        'Herreskredder',
        'Kostymesyer',
        'Bunadstilvirker',
        'Buntmaker',
        'Modist',
        'Salmaker',
        'Bilsalmaker',
        'Skomaker',
        'Strikkehåndverker',
        'Håndvever',
      ]),
      area('dt-trearbeid', 'Trearbeid', [
        'Møbelsnekker',
        'Bøkker',
        'Tredreier',
        'Treskjærer',
        'Orgelbygger',
      ]),
      area('dt-urmaker', 'Urmaker', ['Urmaker']),
    ],
    crossAreaIds: ['ba-treteknikk'],
    directTrades: [
      'Blyglasshåndverker',
      'Forgyller',
      'Gipsmaker',
      'Gjørtler',
      'Glassblåser',
      'Glassliper',
      'Gravør',
      'Håndbokbinder',
      'Keramiker',
      'Kurvmaker',
      'Møbeltapetserer',
      'Repslager',
      'Seilmaker',
      'Taksidermist',
    ],
  },
  {
    id: 'im',
    name: 'Informasjonsteknologi og medieproduksjon',
    areas: [
      area('im-informasjonsteknologi', 'Informasjonsteknologi', ['IT-driftstekniker', 'IT-utvikler']),
      area('im-medieproduksjon', 'Medieproduksjon', [
        'Mediedesigner',
        'Medietekniker',
        'Innholdsprodusent',
      ]),
    ],
  },
  {
    id: 'na',
    name: 'Naturbruk',
    areas: [
      area('na-akvakultur', 'Akvakultur', [
        'Fagoperatør i akvakultur',
        'Fagoperatør i fiskeri- og akvakulturredskapsfaget',
      ]),
      area('na-fiske-fangst', 'Fiske og fangst', ['Fisker']),
      area('na-heste-dyrefag', 'Heste- og dyrefag', ['Dyrefagarbeider', 'Hestefaglært']),
      area('na-landbruk-gartner', 'Landbruk og gartnernæring', ['Gartner']),
      area('na-reindrift', 'Reindrift', ['Fagarbeider i reindriftsfaget']),
      area('na-skogbruk', 'Skogbruk', ['Skogsoperatør']),
    ],
    crossAreaIds: ['ba-anleggsgartner'],
    directTrades: ['Hovslager'],
  },
  {
    id: 'rm',
    name: 'Restaurant- og matfag',
    areas: [
      area('rm-baker-konditor', 'Baker og konditor', ['Baker', 'Konditor']),
      area('rm-kokk-servitor', 'Kokk- og servitørfag', [
        'Kokk',
        'Servitør',
        'Ernæringskokk',
        'Ferskvarehandler',
      ]),
      area('rm-matproduksjon', 'Matproduksjon', [
        'Fagarbeider, industriell matproduksjon',
        'Fagarbeider, sjømatproduksjon',
        'Kjøttskjærer',
        'Pølsemaker',
        'Slakter',
      ]),
    ],
  },
  {
    id: 'sr',
    name: 'Salg, service og reiseliv',
    areas: [
      area('sr-salg-service-reiseliv', 'Salg, service og reiseliv', [
        'Salgsmedarbeider',
        'Service- og administrasjonsmedarbeider',
        'Reiselivsmedarbeider',
        'Vekter',
      ]),
    ],
    crossAreaIds: ['tp-transport-logistikk'],
  },
  {
    id: 'tp',
    name: 'Teknologi- og industrifag',
    areas: [
      area('tp-arbeidsmaskiner', 'Arbeidsmaskiner', [
        'Anleggsmaskinmekaniker',
        'Landbruksmaskinmekaniker',
        'Truck- og liftmekaniker',
      ]),
      area('tp-bilskade-lakk-karosseri', 'Bilskade, lakk og karosseri', [
        'Bilskadereparatør',
        'Billakkerer',
        'Chassispåbygger',
        'Bilpleier',
      ]),
      area('tp-bronnteknikk', 'Brønnteknikk', [
        'Bore- og vedlikeholdsoperatør',
        'Brønnoperatør, komplettering',
        'Brønnoperatør, sementering',
        'Brønnoperatør, mekaniske kabeloperasjoner',
        'Brønnoperatør, elektriske kabeloperasjoner',
        'Brønnoperatør, kveilerør',
        'Brønnoperatør, havbunnsinstallasjoner',
      ]),
      area('tp-borsemaker', 'Børsemaker', ['Børsemaker']),
      area('tp-industriteknologi', 'Industriteknologi', [
        'Industrimekaniker',
        'CNC-operatør',
        'Sveiser',
        'Platearbeider',
        'Industrirørlegger',
        'Fagoperatør i produksjonsteknikk',
        'Aluminiumskonstruktør',
        'Industrimontør',
        'Verktøymaker',
        'Finmekaniker',
        'Dimensjonskontrollør',
        'Industrioppmåler',
        'NDT-kontrollør',
        'Industriell overflatebehandler',
        'Fagoperatør i plastfag',
        'Fagoperatør i polymerkompositt',
        'Gjenvinningsoperatør',
        'Modellbygger',
        'Fagoperatør i grafisk produksjonsteknikk',
        'Fagoperatør i industritekstilfaget',
        'Industritapetserer',
        'Serigraf',
        'Tekstilrenser',
        'Vaskerioperatør',
      ]),
      area('tp-kjemiprosess-laboratorie', 'Kjemiprosess- og laboratoriefag', [
        'Fagoperatør i kjemisk prosessindustri',
        'Faglaborant',
      ]),
      area('tp-kjoretoy', 'Kjøretøy', [
        'Bilmekaniker, lette kjøretøy',
        'Bilmekaniker, tunge kjøretøy',
        'Motorsykkelmekaniker',
        'Motormekaniker',
        'Hjulutrustningsreparatør',
        'Reservedelsekspeditør',
        'Kjøretøydemontør',
        'Sykkelmekaniker',
      ]),
      area('tp-maritime-fag', 'Maritime fag', ['Matros', 'Skipsmotormekaniker']),
      area('tp-transport-logistikk', 'Transport og logistikk', [
        'Logistikkoperatør',
        'Yrkessjåfør',
        'Fagoperatør i kran- og løfteoperasjoner',
      ]),
    ],
    crossAreaIds: [
      'ba-anleggsteknikk',
      'el-automatisering',
      'el-flyfag',
      'el-kulde-varmepumpe-ventilasjon',
      'dt-batbygger',
      'dt-gull-solvsmed',
      'dt-smed',
      'dt-urmaker',
    ],
  },
];

const AREAS: Map<string, { area: ProgrammeArea; programme: EducationProgramme }> = new Map(
  EDUCATION_PROGRAMMES.flatMap((programme) =>
    programme.areas.map((a) => [a.id, { area: a, programme }] as const),
  ),
);

export function findProgramme(id: string | null | undefined): EducationProgramme | undefined {
  return id ? EDUCATION_PROGRAMMES.find((p) => p.id === id) : undefined;
}

export function findArea(id: string | null | undefined): ProgrammeArea | undefined {
  return id ? AREAS.get(id)?.area : undefined;
}

/** The programme that owns an area (not the programmes that reach it as a crossover). */
export function programmeOfArea(areaId: string): EducationProgramme | undefined {
  return AREAS.get(areaId)?.programme;
}

/**
 * Matches a free-text programme name ("Teknologi- og industrifag", "vg1 teknologi og
 * industrifag", "TIF" is not matched) to a programme, ignoring case, a "Vg1" prefix,
 * hyphens and extra spaces.
 */
export function findProgrammeByName(name: string | null | undefined): EducationProgramme | undefined {
  if (!name) return undefined;
  const key = normaliseName(name);
  if (!key) return undefined;
  return EDUCATION_PROGRAMMES.find((p) => normaliseName(p.name) === key);
}

function normaliseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/^\s*vg\s*[1-3]\s+/, '')
    .replace(/[-–]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every Vg2 area a student in the programme can choose: its own first, then crossovers. */
export function areasFor(programmeId: string): ProgrammeArea[] {
  const programme = findProgramme(programmeId);
  if (!programme) return [];
  const cross = (programme.crossAreaIds ?? [])
    .map((id) => findArea(id))
    .filter((a): a is ProgrammeArea => a !== undefined);
  return [...programme.areas, ...cross];
}

/**
 * Trades a student can aim for.
 * - With `areaId`: the trades of that Vg2 area.
 * - Without: every trade of the programme's own areas plus its direct trades (no crossovers),
 *   without duplicates, in catalogue order.
 * Unknown ids give an empty list.
 */
export function tradesFor(programmeId: string, areaId?: string | null): string[] {
  if (areaId) return [...(findArea(areaId)?.trades ?? [])];
  const programme = findProgramme(programmeId);
  if (!programme) return [];
  return [
    ...new Set([...programme.areas.flatMap((a) => a.trades), ...(programme.directTrades ?? [])]),
  ];
}

/** The programme whose catalogue contains the trade (first match), e.g. for a listing. */
export function programmeOfTrade(trade: string): EducationProgramme | undefined {
  return EDUCATION_PROGRAMMES.find((p) => tradesFor(p.id).includes(trade));
}
