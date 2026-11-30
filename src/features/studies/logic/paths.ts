import { areasFor, findArea, findProgramme, tradesFor } from '@shared/programmes';
import type { Study } from '@/data/seed/studies';
import { isRelevant } from './status';

/** Node ids of the "Utdanningsveier" map (`/info/veier?steg=<id>`). */
export type MapStep = 'vg2' | 'laretid' | 'vg3skole' | 'fagskole' | 'pabygg' | 'yvei' | 'hoyere';

/** How the path relates to påbygg / Y-veien; drives the tag on the row. */
export type PathRequirement = 'none' | 'gives-gsk' | 'yvei' | 'needs-pabygg' | 'pabygg-or-yvei';

export interface ProgrammePath {
  id: MapStep;
  title: string;
  /** One plain line under the title. */
  detail: string;
  requirement: PathRequirement;
  /** Demo offers on this page that belong to the path, when it maps to the list. */
  offerCount: number | null;
}

export const PATH_REQUIREMENT_LABELS: Record<Exclude<PathRequirement, 'none'>, string> = {
  'gives-gsk': 'Gir studiekompetanse',
  yvei: 'Uten påbygg',
  'needs-pabygg': 'Krever påbygg',
  'pabygg-or-yvei': 'Krever påbygg eller Y-veien',
};

function listOf(items: readonly string[], max: number): string {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  if (rest > 0) return `${shown.join(', ')} og ${rest} til`;
  if (shown.length <= 1) return shown.join('');
  return `${shown.slice(0, -1).join(', ')} og ${shown.at(-1)}`;
}

/** "Industrimekaniker" → "industrimekaniker" mid-sentence; "CNC-operatør" stays. */
function occupation(trade: string): string {
  return /^\p{Lu}\p{Ll}/u.test(trade) ? trade.charAt(0).toLowerCase() + trade.slice(1) : trade;
}

/**
 * The paths from the student's programme, in the order they come: Vg2, apprenticeship and
 * trade certificate, Vg3 in school, fagskole, påbygg, Y-veien (only when the demo data has
 * Y-veien studies for the programme) and university/university college.
 */
export function programmePaths(
  programmeId: string,
  areaId: string | null,
  studies: readonly Study[],
): ProgrammePath[] {
  const programme = findProgramme(programmeId);
  const relevant = studies.filter((s) => isRelevant(s, programmeId));
  const count = (pred: (s: Study) => boolean) => relevant.filter(pred).length;

  const own = programme?.areas ?? [];
  const cross = areasFor(programmeId).length - own.length;
  const trades = tradesFor(programmeId, areaId);
  const chosenArea = areaId ? findArea(areaId) : undefined;
  const hasYvei = count((s) => s.basis.type === 'yvei') > 0;

  const paths: ProgrammePath[] = [
    {
      id: 'vg2',
      title: 'Vg2',
      detail:
        own.length > 0
          ? [
              `${own.length === 1 ? '1 programområde' : `${own.length} programområder`}${cross > 0 ? ` og ${cross} kryssløp` : ''}`,
              chosenArea ? `du har valgt ${chosenArea.name}` : null,
            ]
              .filter(Boolean)
              .join(', ')
          : 'Programområdene som bygger på Vg1',
      requirement: 'none',
      offerCount: count((s) => s.kind === 'vg2'),
    },
    {
      id: 'laretid',
      title: 'Læretid og fagbrev',
      detail:
        trades.length > 0
          ? `Ofte 2 år i bedrift, for eksempel som ${listOf(trades.map(occupation), 2)}`
          : 'Ofte 2 år i bedrift, så fag- eller svenneprøve',
      requirement: 'none',
      offerCount: null,
    },
    {
      id: 'vg3skole',
      title: 'Vg3 i skole',
      detail: 'Hvis du ikke får læreplass, ender også med fagbrev',
      requirement: 'none',
      offerCount: null,
    },
    {
      id: 'fagskole',
      title: 'Fagskole',
      detail: 'Praktisk høyere yrkesfaglig utdanning etter fagbrevet',
      requirement: 'none',
      offerCount: count((s) => s.kind === 'fagskole'),
    },
    {
      id: 'pabygg',
      title: 'Påbygg til generell studiekompetanse',
      detail: '1 år på skole, etter Vg2 eller etter fagbrevet',
      requirement: 'gives-gsk',
      offerCount: count((s) => s.basis.type === 'vg2'),
    },
  ];

  if (hasYvei) {
    paths.push({
      id: 'yvei',
      title: 'Y-veien',
      detail: 'Ingeniør og lignende med fagbrevet ditt',
      requirement: 'yvei',
      offerCount: count((s) => s.basis.type === 'yvei'),
    });
  }

  paths.push({
    id: 'hoyere',
    title: 'Universitet og høgskole',
    detail: hasYvei
      ? 'De fleste studier krever påbygg. Noen kan du nå med Y-veien.'
      : 'Med yrkesfag trenger du påbygg først',
    requirement: hasYvei ? 'pabygg-or-yvei' : 'needs-pabygg',
    offerCount: count((s) => s.basis.type === 'gsk'),
  });

  return paths;
}
