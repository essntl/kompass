import { formatDayLong, formatDayShort, formatWeekday, type DateInput } from '@/lib/date';

/**
 * Capitalises only the first letter of a label. Norwegian month and weekday names are
 * lower-case inside a sentence, so CSS `text-transform: capitalize` (every word) is wrong
 * for "mandag 16. november".
 */
export function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/*
 * What students call their subjects. Checked in order against the lower-cased name; the
 * first match wins. Kept in plain words: no abbreviations a student has to decode.
 */
const SPOKEN_SUBJECTS: Array<[RegExp, string]> = [
  [/yrkesfaglig fordypning|\byff\b/, 'YFF'],
  [/kroppsøving|\bgym\b/, 'Gym'],
  [/matematikk|\bmatte\b/, 'Matte'],
  [/naturfag/, 'Naturfag'],
  [/norsk/, 'Norsk'],
  [/engelsk/, 'Engelsk'],
  [/samfunnskunnskap|samfunnsfag/, 'Samfunn'],
  [/produksjon/, 'Produksjon'],
  [/konstruksjon/, 'Konstruksjon'],
];

/**
 * The first word of a title, without trailing punctuation: "Utviklingssamtale med
 * kontaktlærer" → "Utviklingssamtale". Never cut inside a word.
 */
export function firstWord(text: string): string {
  const word = text.trim().split(/\s+/)[0] ?? '';
  return word.replace(/[,.:;–-]+$/, '') || text.trim();
}

/**
 * The short name a student would say, for narrow week columns: "Kroppsøving" → "Gym",
 * "Matematikk 1P-Y" → "Matte", "Konstruksjon og styring" → "Konstruksjon". Works from
 * the name, so imported subjects get one too; unknown names fall back to the first word.
 */
export function spokenSubjectName(name: string): string {
  const lower = name.toLocaleLowerCase('nb');
  const match = SPOKEN_SUBJECTS.find(([pattern]) => pattern.test(lower));
  return match ? match[1] : upperFirst(firstWord(name));
}

/**
 * How many characters of a short name fit on one line in a compact week column (12px
 * semibold, ~7px per character at worst). Five columns on a 375px phone leave ~50px
 * ("Engelsk", "Samfunn" fit; "Naturfag", "Produksjon" do not); a weekend column or a
 * phone narrower than 360px leaves less.
 */
export function compactNameMaxChars(columns: number, narrowPhone = false): number {
  const base = columns > 5 ? 5 : 7;
  return narrowPhone ? base - 2 : base;
}

/**
 * Whether a short name is shown on one line in a compact week column. Names are never
 * hyphenated or cut: a name that does not fit is left out and the block shows its glyph
 * (the full name is the block's accessible label and in the key under the grid).
 */
export function fitsCompactColumn(name: string, maxChars: number): boolean {
  const length = [...name.trim()].length;
  return length > 0 && length <= maxChars && !/\s/.test(name.trim());
}

/** "Mandag 16. november" and, for narrow screens, "Mandag 16. nov.". */
export function dayTitles(input: DateInput): { long: string; short: string } {
  const dayAndMonth = formatDayShort(input).replace(/^\S+\s/, '');
  return {
    long: upperFirst(formatDayLong(input)),
    short: upperFirst(`${formatWeekday(input)} ${dayAndMonth}`),
  };
}
