import {
  BookMarked,
  BookOpen,
  BriefcaseBusiness,
  Calculator,
  ChefHat,
  CircuitBoard,
  Dumbbell,
  Earth,
  FlaskConical,
  Hammer,
  HeartPulse,
  Languages,
  Laptop,
  Music,
  Palette,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/*
 * One glyph per subject, picked from the subject's name so imported timetables get
 * icons too. Order matters: the first rule that matches wins.
 */
const RULES: Array<[RegExp, LucideIcon]> = [
  [/yrkesfaglig|fordypning|\byff\b|utplassering|praksis/, BriefcaseBusiness],
  [/konstruksjon|styring|elektro|elenergi|automatisering/, CircuitBoard],
  [/produksjon|tjenester|verksted|mekanisk|industri|kjøretøy/, Wrench],
  [/bygg|anlegg|tømrer|rør/, Hammer],
  [/matematikk|matte/, Calculator],
  [/naturfag|fysikk|kjemi|biologi/, FlaskConical],
  [/kroppsøving|gym|idrett/, Dumbbell],
  [/engelsk|spansk|tysk|fransk|språk/, Languages],
  [/norsk/, BookOpen],
  [/samfunn|historie|geografi|religion/, Earth],
  [/informasjon|teknologi|data|\bit\b|programmering/, Laptop],
  [/kunst|design|håndverk|frisør|medie/, Palette],
  [/musikk|dans|drama/, Music],
  [/helse|oppvekst|omsorg/, HeartPulse],
  [/restaurant|matfag|kokk/, ChefHat],
];

/** The icon for a subject name. Unknown subjects get a neutral book. */
export function subjectGlyph(name: string): LucideIcon {
  const lower = name.toLocaleLowerCase('nb');
  return RULES.find(([pattern]) => pattern.test(lower))?.[1] ?? BookMarked;
}
