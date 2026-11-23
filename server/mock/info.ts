/**
 * Mock-mode answers for the info corner: canned answers keyed by keywords, each with
 * sources from the curated list. The facts are taken from the pages in
 * shared/infoSources.ts (read 2026-11-16) and kept general on purpose.
 */
import type { RecommendedSource } from '../../shared/types';
import { fallbackSources, resolveSources, type SourcePick } from '../lib/sources';

interface CannedAnswer {
  id: string;
  /** Lower-case stems; a question matches when a word starts with one of them. */
  keywords: string[];
  /** Keywords that count double because they name the topic outright. */
  strong?: string[];
  text: string;
  sources: SourcePick[];
}

export const CANNED_ANSWERS: CannedAnswer[] = [
  {
    id: 'soke-laereplass',
    keywords: ['søke', 'søknad', 'søker', 'frist', 'søknadsfrist', 'vigo', 'formidling'],
    strong: ['læreplass', 'lærlingplass', 'lærebedrift'],
    text:
      'Du søker læreplass på vigo.no, vanligvis innen 1. mars det året du går Vg2.\n\n' +
      '- Logg inn med MinID eller BankID og søk om formidling til læreplass.\n' +
      '- Det er bedriften som velger lærling, så kontakt bedrifter og opplæringskontor selv også, med en kort søknad og CV.\n' +
      '- Svar når bedrifter ringer, for mange kaller inn til intervju.\n\n' +
      'Kildene under viser hvordan søknaden og formidlingen fungerer.',
    sources: [
      { id: 'vilbli-soke-laereplass', why: 'Forklarer søknaden på vigo.no, fristen og hvordan formidlingen skjer.' },
      { id: 'utdanning-finn-laerebedrift', why: 'Viser hvordan du finner bedrifter du kan kontakte selv.' },
      { id: 'oslo-laerling', why: 'Samler det du trenger som læreplassøker i Oslo.' },
    ],
  },
  {
    id: 'ikke-laereplass',
    keywords: ['alternativ', 'alternativt', 'vg3 i skole', 'fagopplæringskontor', 'fagopplæringskontoret'],
    strong: [
      'ikke får læreplass',
      'ikke fikk læreplass',
      'ikke få læreplass',
      'får ikke læreplass',
      'fikk ikke læreplass',
      'uten læreplass',
      'mangler læreplass',
    ],
    text:
      'Får du ikke læreplass, har du rett til et annet opplæringstilbud, ofte Vg3 i skole med praksis i en bedrift.\n\n' +
      '- Retten gjelder hvis du søkte læreplass i Vigo innen fristen, som vanligvis er 1. mars.\n' +
      '- Fortsett å kontakte bedrifter selv, for mange får læreplass også etter fristen.\n' +
      '- Snakk med fagopplæringskontoret i fylket ditt om hva som gjelder for faget ditt.\n\n' +
      'Kildene under forklarer hva du har krav på.',
    sources: [
      { id: 'utdanning-ikke-laereplass', why: 'Forklarer hva du har krav på hvis du ikke får læreplass.' },
      { id: 'vilbli-soke-laereplass', why: 'Forklarer søknaden i Vigo og fristen du må holde.' },
    ],
  },
  {
    id: 'y-veien',
    keywords: ['ingeniør', 'ingeniørfag', 'høgskole', 'høyskole', 'universitet', 'forkurs'],
    // "Uten påbygging" is the point of Y-veien, so it outweighs the påbygging answer.
    strong: ['y-veien', 'y-vei', 'yveien', 'uten påbygg', 'uten påbygging'],
    text:
      'Y-veien lar deg søke noen studier på universitet og høgskole med yrkesfag, uten påbygging eller forkurs først.\n\n' +
      '- Du må ha relevant yrkeskompetanse, som regel et fagbrev som passer til studiet.\n' +
      '- Studiene er oftest innen ingeniørfag, realfag og maritime fag.\n' +
      '- Hvilke studier og fagbrev som gjelder, er ulikt fra sted til sted, så spør gjerne rådgiveren din.\n\n' +
      'Kildene under har detaljene om hvem som kan søke.',
    sources: [
      { id: 'utdanning-y-veien', why: 'Forklarer hva Y-veien er og hvem som kan søke.' },
      { id: 'vilbli-pabygg', why: 'Viser den andre veien til studier: påbygging til studiekompetanse.' },
    ],
  },
  {
    id: 'intervju',
    keywords: ['intervju', 'cv', 'søknadstekst', 'presentere', 'ringe', 'kontakte', 'jobbsøk'],
    text:
      'På et intervju er det viktigste å vise at du er interessert og til å stole på.\n\n' +
      '- Les litt om bedriften, og tenk gjennom hvorfor du vil være lærling akkurat der.\n' +
      '- Ha klar to eller tre ting du har laget, for porteføljen din er fin å vise fram.\n' +
      '- Forbered et par spørsmål, for eksempel om arbeidsoppgavene.\n\n' +
      'Kildene under har flere tips, også om hva du sier når du ringer en bedrift.',
    sources: [
      { id: 'vilbli-soke-laereplass', why: 'Forklarer at bedriften velger lærling selv, ofte etter intervju.' },
      { id: 'utdanning-finn-laerebedrift', why: 'Gir råd om hva du bør si når du kontakter en bedrift.' },
      { id: 'nav-ung-jobb', why: 'Har tips til jobbsøking for deg som mangler erfaring.' },
    ],
  },
  {
    id: 'opplaeringskontor',
    keywords: ['samarbeidsorgan', 'opplæringsring', 'medlemsbedrift'],
    strong: ['opplæringskontor', 'opplæringskontoret', 'opplæringskontorer'],
    text:
      'Et opplæringskontor er et samarbeid mellom flere lærebedrifter som hjelper dem å finne og følge opp lærlinger.\n\n' +
      '- Kontoret følger opp både deg og bedriften gjennom læretiden.\n' +
      '- Er bedriften du vil til medlem av et opplæringskontor, er det lurt å kontakte kontoret først.\n' +
      '- Lærekontrakten skriver du vanligvis med lærebedriften.\n\n' +
      'Kildene under viser hvordan du ser om en bedrift er medlem.',
    sources: [
      { id: 'vilbli-opplaeringskontor', why: 'Forklarer hva lærebedrifter og opplæringskontor gjør.' },
      { id: 'utdanning-finn-laerebedrift', why: 'Viser hvordan du ser om en bedrift er medlem av et opplæringskontor.' },
    ],
  },
  {
    id: 'fagbrev',
    keywords: ['fagarbeider', 'bestå', 'stryke', 'stryker'],
    strong: ['fagbrev', 'svennebrev', 'fagprøve', 'fagprøven', 'svenneprøve', 'svenneprøven'],
    text:
      'Fagbrev får du når du består fagprøven på slutten av læretiden, i håndverksfag kalt svenneprøve og svennebrev.\n\n' +
      '- Prøven har fire deler: du planlegger, gjennomfører, vurderer og dokumenterer arbeidet.\n' +
      '- Lærebedriften melder deg opp når læretiden nærmer seg slutten.\n' +
      '- Består du ikke, kan du ta prøven på nytt.\n\n' +
      'Kildene under forklarer hvordan prøven er bygd opp.',
    sources: [
      { id: 'vilbli-fagprove', why: 'Forklarer hvordan fag- og svenneprøven er bygd opp.' },
      { id: 'vilbli-opplaering-i-bedrift', why: 'Viser hvordan årene på skole og i bedrift fører fram til fagbrev.' },
      { id: 'oslo-laerling', why: 'Lenker til praktisk informasjon om prøven for lærlinger i Oslo.' },
    ],
  },
  {
    id: 'veier',
    keywords: ['vg2', 'vg3', 'videre', 'studere', 'høyskole', 'universitet', 'fagskole', 'bytte', 'omvalg', 'utdanningsløp'],
    strong: ['påbygg', 'påbygging', 'studiekompetanse'],
    text:
      'Det vanlige løpet på yrkesfag er to år på skole og to år som lærling, og det ender med fagbrev.\n\n' +
      '- Vil du studere, kan du ta påbygging til studiekompetanse etter Vg2 eller etter fagbrevet.\n' +
      '- Noen fag har andre løp, for eksempel et tredje år på skole.\n' +
      '- Rådgiveren kan hjelpe deg å se hva som gjelder for deg.\n\n' +
      'Kildene under har detaljene om de ulike veiene.',
    sources: [
      { id: 'vilbli-opplaering-i-bedrift', why: 'Forklarer løpet med to år på skole og to år i bedrift.' },
      { id: 'vilbli-pabygg', why: 'Viser hvordan du får studiekompetanse med påbygging.' },
      { id: 'utdanning-yrkesfaghandboka', why: 'Lar deg se mulighetene dine ut fra hvor du er i løpet.' },
    ],
  },
  {
    id: 'fravaer',
    keywords: ['borte', 'syk', 'prosent', 'grense', 'egenmelding', 'legeerklæring', 'udokumentert', 'dokumentert', 'skulk'],
    strong: ['fravær', 'fraværet', 'fraværsgrense', 'fraværsgrensen', 'fraværsregler'],
    text:
      'Har du mer enn ti prosent fravær i et fag, får du som hovedregel ikke karakter i det faget.\n\n' +
      '- Noe fravær teller ikke når du kan dokumentere det, for eksempel fravær på grunn av helse.\n' +
      '- Rektor kan i helt spesielle tilfeller godta inntil 15 prosent.\n' +
      '- Skolen skal varsle deg hvis du står i fare for å miste en karakter, men snakk gjerne med kontaktlæreren før det.\n\n' +
      'Kildene under forklarer reglene.',
    sources: [
      { id: 'oslo-fravaersregler', why: 'Forklarer reglene enkelt, med hva som teller og ikke teller.' },
      { id: 'udir-fravaersgrensen', why: 'Er det offisielle rundskrivet med alle detaljene om grensen.' },
      { id: 'elev-rettighetshjelpen', why: 'Kan gi deg råd hvis du mener fraværet er ført feil.' },
    ],
  },
  {
    id: 'lonn',
    keywords: ['betalt', 'betaling'],
    strong: ['lønn', 'lønna', 'lønnen', 'lærlinglønn', 'tjene', 'tjener'],
    text:
      'Som lærling får du lønn som øker utover i læretiden, ofte regnet i prosent av begynnerlønnen i faget.\n\n' +
      '- Vanlig er 30 prosent det første halvåret, så 40 og 50, og 80 prosent det siste halvåret.\n' +
      '- Hvor mye det blir i kroner, vet jeg ikke sikkert, for det varierer med fag og tariffavtale.\n' +
      '- Lønnen din skal stå i arbeidsavtalen.\n\n' +
      'Kildene under forklarer hvordan lærlinglønn regnes ut.',
    sources: [
      { id: 'utdanning-laerlinglonn', why: 'Forklarer hvordan lærlinglønn vanligvis regnes ut.' },
      { id: 'utdanning-kontrakt', why: 'Forklarer arbeidsavtalen, der lønnen din skal stå.' },
      { id: 'lanekassen-laerling', why: 'Viser hva du kan få i stipend i tillegg til lønn.' },
    ],
  },
  {
    id: 'okonomi',
    keywords: ['lån', 'støtte', 'økonomi', 'utstyr', 'borteboer', 'hybel', 'flytte', 'kroner', 'penger'],
    strong: ['stipend', 'stipendet', 'lånekassen', 'utstyrsstipend', 'borteboerstipend'],
    text:
      'Som elev i videregående kan du søke stipend fra Lånekassen, og de fleste får utstyrsstipend til utstyret på linja.\n\n' +
      '- Bor du borte fra foreldrene på grunn av lang skolevei, kan du få borteboerstipend.\n' +
      '- Du må ha skoleplass før du søker, og er du under 18 år, må en forelder eller verge signere.\n' +
      '- Hvor mye du får, vet jeg ikke sikkert, for satsene endres hvert år.\n\n' +
      'Kildene under viser hva du kan få.',
    sources: [
      { id: 'lanekassen-vgs', why: 'Viser hvilke stipend elever under 21 år kan få.' },
      { id: 'lanekassen-laerling', why: 'Forklarer hva som gjelder når du blir lærling.' },
      { id: 'utdanning-laerlinglonn', why: 'Forklarer lønnen du får i læretiden.' },
    ],
  },
  {
    id: 'kontrakt',
    keywords: ['avtale', 'signere', 'heve', 'si opp', 'oppsigelse', 'permisjon', 'prøvetid'],
    strong: ['lærekontrakt', 'lærekontrakten', 'kontrakt', 'kontrakten', 'arbeidsavtale', 'arbeidsavtalen'],
    text:
      'Som lærling skal du ha to skriftlige avtaler: en lærekontrakt for opplæringen og en arbeidsavtale for jobben.\n\n' +
      '- Lærekontrakten godkjennes av fylkeskommunen, og arbeidsavtalen sier blant annet noe om lønn og arbeidstid.\n' +
      '- Begge varer til læretiden er over, og skal lærekontrakten heves før det, må fylkeskommunen si ja.\n' +
      '- Les begge før du signerer, og spør om det du ikke forstår.\n\n' +
      'Kildene under har detaljene.',
    sources: [
      { id: 'utdanning-kontrakt', why: 'Forklarer forskjellen på lærekontrakt og arbeidsavtale.' },
      { id: 'vilbli-laerling', why: 'Går gjennom rettigheter og plikter i læretiden.' },
    ],
  },
  {
    id: 'rettigheter',
    keywords: ['rett', 'krav', 'klage', 'urettferdig', 'ombud', 'plikt', 'plikter', 'arbeidstid', 'ferie', 'overtid', 'mobbing', 'behandlet'],
    strong: ['rettighet', 'rettigheter', 'rettighetene'],
    text:
      'Du har rett til videregående opplæring til du har fullført, også om du må ta et fag på nytt.\n\n' +
      '- Som lærling er du også arbeidstaker, så vanlige regler om arbeidstid og ferie gjelder for deg.\n' +
      '- Du har krav på opplæringen som står i læreplanen.\n' +
      '- Føler du deg urettferdig behandlet, kan du snakke med kontaktlæreren, rådgiveren eller elevorganisasjonen.\n\n' +
      'Kildene under går gjennom rettighetene dine.',
    sources: [
      { id: 'vilbli-rett-til-vgo', why: 'Forklarer retten til videregående opplæring og til omvalg.' },
      { id: 'elev-rettighetshjelpen', why: 'Gir råd til elever og lærlinger om rettigheter og plikter.' },
      { id: 'vilbli-laerling', why: 'Forklarer rettigheter og plikter når du er lærling.' },
    ],
  },
  {
    id: 'laerling',
    // The catch-all for apprentice questions: no strong keywords, so a more specific answer wins.
    keywords: ['lærling', 'læretid', 'læretiden', 'bedrift', 'bedriften', 'hverdag', 'hvordan er det'],
    text:
      'Som lærling får du opplæringen i en bedrift, der du er ansatt, får lønn og lærer faget sammen med fagfolk.\n\n' +
      '- I starten er det mest opplæring, og etter hvert gjør du mer selv.\n' +
      '- Du har både en lærekontrakt og en arbeidsavtale.\n' +
      '- Læretiden varer vanligvis to år og avsluttes med fag- eller svenneprøve.\n\n' +
      'Kildene under forteller mer om hverdagen som lærling.',
    sources: [
      { id: 'vilbli-laerling', why: 'Forklarer hva det vil si å være lærling.' },
      { id: 'vilbli-opplaering-i-bedrift', why: 'Viser hvordan opplæringen i bedrift er lagt opp.' },
      { id: 'utdanning-yrkesfaghandboka', why: 'Har en egen del for deg som snart skal ut i lære.' },
    ],
  },
];

const tokenize = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

function matches(tokens: string[], question: string, keyword: string): boolean {
  // Phrases and hyphenated names ("ikke får læreplass", "y-veien") match as text.
  if (/[^\p{L}\p{N}]/u.test(keyword)) return question.includes(keyword);
  return tokens.some((token) => token === keyword || (keyword.length >= 5 && token.startsWith(keyword)));
}

/** How many words a keyword has: "ikke får læreplass" names a narrower topic than "læreplass". */
const wordCount = (keyword: string) => keyword.split(/[^\p{L}\p{N}]+/u).filter(Boolean).length;

/**
 * The canned answer with the most keyword hits, or `null` when nothing matches. On a tie
 * the most specific topic wins: the one whose best hit is the longest phrase.
 */
export function pickCannedAnswer(question: string): CannedAnswer | null {
  const lower = question.toLowerCase();
  const tokens = tokenize(question);

  let best: { answer: CannedAnswer; score: number; specificity: number } | null = null;
  for (const answer of CANNED_ANSWERS) {
    const strongHits = (answer.strong ?? []).filter((keyword) => matches(tokens, lower, keyword));
    const hits = answer.keywords.filter((keyword) => matches(tokens, lower, keyword));
    const score = strongHits.length * 3 + hits.length;
    if (score === 0) continue;
    const specificity = Math.max(...[...strongHits, ...hits].map(wordCount));
    if (
      !best ||
      score > best.score ||
      (score === best.score && specificity > best.specificity)
    ) {
      best = { answer, score, specificity };
    }
  }
  return best?.answer ?? null;
}

export const UNKNOWN_ANSWER_TEXT =
  'Det vet jeg ikke helt, for jeg kan best svare på spørsmål om læreplass og lærlingtid.\n\n' +
  '- Jeg kan også hjelpe med opplæringskontor, fagbrev, veier videre, rettigheter, fravær og økonomi.\n' +
  '- Prøv gjerne å spørre på en annen måte.\n' +
  '- Kontaktlæreren eller rådgiveren din kan også hjelpe.\n\n' +
  'Kildene under er et godt sted å lete videre.';

export interface MockInfoAnswer {
  text: string;
  sources: RecommendedSource[];
}

export function buildMockInfoAnswer(question: string): MockInfoAnswer {
  const canned = pickCannedAnswer(question);
  if (!canned) return { text: UNKNOWN_ANSWER_TEXT, sources: fallbackSources(question) };
  return { text: canned.text, sources: resolveSources(canned.sources, question) };
}
