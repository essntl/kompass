import type { WidgetSize } from '@shared/types';
import { HOME_WIDGET_IDS, WIDGET_SIZE_RULES, type HomeWidgetId } from '@/stores/homeLayout';

/**
 * The text side of the widget registry: what each widget is called and what it shows.
 * Pure data, so it can be tested; `registry.tsx` adds the components, icons and previews.
 */

export type WidgetGroup = 'day' | 'school' | 'future' | 'other';

export interface WidgetInfo {
  id: HomeWidgetId;
  /** Heading on the card and in the add sheet. Short: it has to fit a small widget. */
  title: string;
  /** One sentence for the add sheet. */
  description: string;
  group: WidgetGroup;
  /** What the small and large sizes show, for the size choice in edit mode. */
  sizeHints: Partial<Record<WidgetSize, string>>;
}

export const WIDGET_GROUPS: ReadonlyArray<{ id: WidgetGroup; title: string }> = [
  { id: 'day', title: 'Skoledagen' },
  { id: 'school', title: 'Skole og vurdering' },
  { id: 'future', title: 'Veien videre' },
  { id: 'other', title: 'Annet' },
];

export const WIDGET_INFO: Record<HomeWidgetId, WidgetInfo> = {
  'next-class': {
    id: 'next-class',
    title: 'Neste time',
    description: 'Nedtelling til neste time, med rom og lærer.',
    group: 'day',
    sizeHints: { small: 'Nedtelling og fag', large: 'Med lærer, rom og timen etter' },
  },
  travel: {
    id: 'travel',
    title: 'Reise',
    description: 'Når du må gå hjemmefra, og neste avgang hjem.',
    group: 'day',
    sizeHints: { small: 'Når du må dra', large: 'Med reisen steg for steg' },
  },
  today: {
    id: 'today',
    title: 'Dagens timer',
    description: 'Timene i dag, eller neste skoledag.',
    group: 'day',
    sizeHints: { small: 'Når dagen er ferdig', large: 'Alle timene' },
  },
  reminders: {
    id: 'reminders',
    title: 'Påminnelser',
    description: 'Det viktigste du må huske: meldinger, frister og prøver.',
    group: 'day',
    sizeHints: { small: 'Den viktigste', large: 'De tre viktigste' },
  },
  assessments: {
    id: 'assessments',
    title: 'Vurderinger',
    description: 'Prøver og innleveringer som kommer.',
    group: 'school',
    sizeHints: { small: 'Den neste', large: 'De neste fire' },
  },
  grades: {
    id: 'grades',
    title: 'Karakterer',
    description: 'De siste karakterene og tilbakemeldingene dine.',
    group: 'school',
    sizeHints: { small: 'Siste karakter', large: 'De siste fire' },
  },
  absence: {
    id: 'absence',
    title: 'Fravær',
    description: 'Fraværet ditt dette skoleåret, og fag nær grensen.',
    group: 'school',
    sizeHints: { small: 'Totalt fravær', large: 'Per fag' },
  },
  exams: {
    id: 'exams',
    title: 'Eksamen',
    description: 'Heldagsprøver og eksamener du kan bli trukket ut til.',
    group: 'school',
    sizeHints: { small: 'Den neste', large: 'Hele lista' },
  },
  'year-plan': {
    id: 'year-plan',
    title: 'Årsplan',
    description: 'Ferier, fridager, YFF-uker og eksamensperioden.',
    group: 'school',
    sizeHints: { small: 'Neste ferie', large: 'Det som kommer' },
  },
  'saved-listings': {
    id: 'saved-listings',
    title: 'Lærlingplasser',
    description: 'Plassene du har lagret, med søknadsfrist.',
    group: 'future',
    sizeHints: { small: 'Nærmeste frist', large: 'Alle lagrede' },
  },
  'saved-studies': {
    id: 'saved-studies',
    title: 'Lagrede studier',
    description: 'Skolene og studiene du har lagret i Videre utdanning.',
    group: 'future',
    sizeHints: { small: 'De to nyeste', large: 'Med skole og status' },
  },
  portfolio: {
    id: 'portfolio',
    title: 'Portefølje',
    description: 'Siste oppføring, og en rask vei til å legge til en ny.',
    group: 'future',
    sizeHints: { small: 'Siste bilde', large: 'Med notat' },
  },
  'quick-links': {
    id: 'quick-links',
    title: 'Snarveier',
    description: 'Lenkene du bruker mest, som skole-e-post og Visma.',
    group: 'other',
    sizeHints: { large: 'Alle snarveiene' },
  },
};

/** Catalogue order for the add sheet: by group, then as listed in `HOME_WIDGET_IDS`. */
export function widgetsByGroup(): Array<{ group: (typeof WIDGET_GROUPS)[number]; ids: HomeWidgetId[] }> {
  return WIDGET_GROUPS.map((group) => ({
    group,
    ids: HOME_WIDGET_IDS.filter((id) => WIDGET_INFO[id].group === group.id),
  })).filter((entry) => entry.ids.length > 0);
}

export function sizesOf(id: HomeWidgetId): readonly WidgetSize[] {
  return WIDGET_SIZE_RULES[id].sizes;
}

export function canResize(id: HomeWidgetId): boolean {
  return sizesOf(id).length > 1;
}

export const SIZE_LABELS: Record<WidgetSize, string> = { small: 'Liten', large: 'Stor' };
