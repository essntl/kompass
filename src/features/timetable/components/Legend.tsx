import type { Subject } from '@shared/types';
import { CalendarDays, Flag, GraduationCap, UserX } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn, subjectGlyph, SubjectRail } from '@/components/ui';
import { ABSENT_HATCH } from '../logic/appearance';
import { spokenSubjectName } from '../logic/labels';

function Item({ swatch, icon, label }: { swatch: string; icon: ReactNode; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className={cn('h-3 w-1 shrink-0 rounded-full', swatch)} />
      <span aria-hidden className="inline-flex text-ink-2 [&_svg]:size-3.5">
        {icon}
      </span>
      <span>{label}</span>
    </li>
  );
}

export interface LegendProps {
  /**
   * The subjects in the shown week. Given in the week view on a phone, where some blocks
   * show only their glyph: the key then names every glyph (short and full name).
   */
  subjects?: Subject[];
}

/** The one key under the timetable: the subjects of the week (on a phone) and the kinds. */
export function Legend({ subjects }: LegendProps) {
  const withSubjects = subjects !== undefined && subjects.length > 0;
  const kinds = (
    <ul aria-label="Forklaring" className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-ink-2">
      {withSubjects ? null : (
        <Item swatch="bg-subj-1" icon={<GraduationCap />} label="Time (farge per fag)" />
      )}
      <Item swatch="bg-info" icon={<CalendarDays />} label="Annet" />
      <Item swatch="bg-accent" icon={<Flag />} label="Søknadsfrist" />
      <Item swatch={cn('border-danger bg-surface', ABSENT_HATCH)} icon={<UserX />} label="Fravær" />
    </ul>
  );
  if (!withSubjects) return kinds;

  return (
    <section aria-labelledby="timetable-key-title" className="flex flex-col gap-3">
      <h2 id="timetable-key-title" className="text-small font-semibold text-ink">
        Fag denne uken
      </h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5">
        {subjects.map((subject) => {
          const short = spokenSubjectName(subject.name);
          // The compact week blocks show this glyph, so the key pairs it with the name.
          const Glyph = subjectGlyph(subject.name);
          return (
            <li key={subject.id} className="flex min-w-0 items-center gap-2">
              <SubjectRail color={subject.color} className="min-h-8" />
              <Glyph aria-hidden className="size-4 shrink-0 text-ink-2" />
              <span className="flex min-w-0 flex-col">
                <span className="text-small leading-5 font-semibold text-ink">{short}</span>
                {short === subject.name ? null : (
                  <span className="text-caption leading-4 break-words text-ink-2">{subject.name}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {kinds}
    </section>
  );
}
