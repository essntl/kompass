import { areasFor, EDUCATION_PROGRAMMES, findProgramme, programmeOfArea } from '@shared/programmes';
import { SCHOOLS } from '@/data/seed/schools';

/**
 * Pure data and search for the profile pickers (school, programme, Vg2 area).
 * Unit tested in picker.test.ts.
 */

export interface PickerOption {
  id: string;
  label: string;
  /** One quiet line under the label. */
  description?: string;
  /** Extra words that should find the option (trades, county) but are not shown. */
  keywords?: string;
}

export interface PickerGroup {
  id: string;
  /** Group heading; omit for a single unlabelled group. */
  label?: string;
  options: PickerOption[];
}

const LOCALE = 'nb';

/** Lower case, hyphens and punctuation as spaces, single spaces. "Bygg- og anlegg" → "bygg og anlegg". */
export function normaliseSearch(text: string): string {
  return text
    .toLocaleLowerCase(LOCALE)
    .replace(/[-–—,.()/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Keeps the options where every typed word appears in the label, description or keywords.
 * Within a group, options whose label starts with the query come first, then those whose
 * label contains it, then keyword-only hits; otherwise the original order is kept. Empty
 * groups are dropped. A blank query returns the groups unchanged.
 */
export function filterPickerGroups(groups: readonly PickerGroup[], query: string): PickerGroup[] {
  const q = normaliseSearch(query);
  if (!q) return groups.map((g) => ({ ...g, options: [...g.options] }));
  const tokens = q.split(' ');
  const rank = (option: PickerOption) => {
    const label = normaliseSearch(option.label);
    if (label.startsWith(q)) return 0;
    if (label.includes(q)) return 1;
    return 2;
  };
  return groups
    .map((group) => ({
      ...group,
      options: group.options
        .filter((option) => {
          const haystack = normaliseSearch(
            [option.label, option.description ?? '', option.keywords ?? ''].join(' '),
          );
          return tokens.every((t) => haystack.includes(t));
        })
        .map((option, index) => ({ option, index, rank: rank(option) }))
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .map(({ option }) => option),
    }))
    .filter((group) => group.options.length > 0);
}

export function flattenGroups(groups: readonly PickerGroup[]): PickerOption[] {
  return groups.flatMap((g) => g.options);
}

/** "Industrimekaniker, CNC-operatør og 22 til"; a short list is written out in full. */
export function tradesPreview(trades: readonly string[], shown = 2): string {
  if (trades.length === 0) return 'Fører til Vg3 på skolen, ikke til læreplass';
  if (trades.length <= shown + 1) {
    return trades.length === 1 ? trades[0]! : `${trades.slice(0, -1).join(', ')} og ${trades.at(-1)}`;
  }
  return `${trades.slice(0, shown).join(', ')} og ${trades.length - shown} til`;
}

/** "1 programområde", "8 programområder" */
function areaCount(n: number): string {
  return `${n} ${n === 1 ? 'programområde' : 'programområder'} på Vg2`;
}

// ---------------------------------------------------------------- programmes

export function programmeGroups(): PickerGroup[] {
  const options = [...EDUCATION_PROGRAMMES]
    .sort((a, b) => a.name.localeCompare(b.name, LOCALE))
    .map((p) => ({
      id: p.id,
      label: p.name,
      description: areaCount(p.areas.length),
      // Typing a trade ("elektriker") or an area finds its programme.
      keywords: [...p.areas.map((a) => a.name), ...p.areas.flatMap((a) => a.trades), ...(p.directTrades ?? [])].join(
        ' ',
      ),
    }));
  return [{ id: 'programmes', options }];
}

// ---------------------------------------------------------------- Vg2 areas

/** Option id for "Ikke bestemt ennå" (no Vg2 area). */
export const NO_AREA_ID = 'none';

export function areaGroups(programmeId: string): PickerGroup[] {
  const programme = findProgramme(programmeId);
  if (!programme) return [];
  const ownIds = new Set(programme.areas.map((a) => a.id));
  const toOption = (area: (typeof programme.areas)[number]): PickerOption => ({
    id: area.id,
    label: area.name,
    description: tradesPreview(area.trades),
    keywords: area.trades.join(' '),
  });
  const own = programme.areas.map(toOption);
  const cross = areasFor(programmeId)
    .filter((a) => !ownIds.has(a.id))
    .map((a) => ({
      ...toOption(a),
      description: `Kryssløp fra ${programmeOfArea(a.id)?.name ?? 'et annet program'} · ${tradesPreview(a.trades, 1)}`,
    }));
  return [
    { id: 'own', label: `Vg2 i ${programme.name}`, options: own },
    ...(cross.length ? [{ id: 'cross', label: 'Kryssløp', options: cross }] : []),
    {
      id: 'undecided',
      label: 'Ikke bestemt',
      options: [
        {
          id: NO_AREA_ID,
          label: 'Ikke bestemt ennå',
          description: 'Du ser læreplasser for hele utdanningsprogrammet',
        },
      ],
    },
  ];
}

// ---------------------------------------------------------------- schools

/** Schools offering the programme first, then the rest; each A–Å within its group. */
export function schoolGroups(programmeId: string): PickerGroup[] {
  const programme = findProgramme(programmeId);
  const byName = [...SCHOOLS].sort((a, b) => a.name.localeCompare(b.name, LOCALE));
  const toOption = (s: (typeof SCHOOLS)[number]): PickerOption => ({
    id: s.id,
    label: s.name,
    description: s.place.label,
    keywords: s.county,
  });
  if (!programme) return [{ id: 'all', options: byName.map(toOption) }];
  const offering = byName.filter((s) => s.programmeIds.includes(programme.id));
  const others = byName.filter((s) => !s.programmeIds.includes(programme.id));
  return [
    ...(offering.length ? [{ id: 'offering', label: `Har ${programme.name}`, options: offering.map(toOption) }] : []),
    ...(others.length ? [{ id: 'others', label: 'Andre skoler', options: others.map(toOption) }] : []),
  ];
}
