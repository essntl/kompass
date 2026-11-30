import { SlidersHorizontal, UserX } from 'lucide-react';
import { useEffect, type Ref } from 'react';
import { Button, ButtonLink, useIsDesktop } from '@/components/ui';
import { formatDayLong, toISODate } from '@/lib/date';
import { useSettingsStore } from '@/stores/settings';
import { firstName, greetingFor } from '../logic/schedule';

export interface GreetingProps {
  now: Date;
  /** Opens edit mode ("Tilpass"). */
  onCustomise: () => void;
  customiseRef?: Ref<HTMLButtonElement>;
}

/**
 * The page heading, like a timetable header: today's date on a small line, the greeting
 * large under it (identity v3). On a phone "Tilpass" sits on the date line and "Meld
 * fravær" under the greeting, both with a text label; on desktop both sit beside the greeting.
 */
export function Greeting({ now, onCustomise, customiseRef }: GreetingProps) {
  const isDesktop = useIsDesktop();
  const name = useSettingsStore((s) => firstName(s.profile.name));
  const greeting = greetingFor(now);
  const today = toISODate(now);

  useEffect(() => {
    document.title = 'Hjem – Kompass';
    return () => {
      document.title = 'Kompass';
    };
  }, []);

  const absence = (
    <ButtonLink to={`/meldinger?fravaer=${today}`} variant="secondary" size="sm" icon={<UserX />}>
      Meld fravær
    </ButtonLink>
  );

  const date = (
    <p className="text-small font-semibold text-ink-2 first-letter:uppercase">
      <time dateTime={today}>{formatDayLong(now)}</time>
    </p>
  );
  const title = (
    <h1 className="text-display font-bold tracking-tight text-ink">
      {name ? `${greeting}, ${name}` : greeting}
    </h1>
  );

  if (isDesktop) {
    return (
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          {date}
          <div className="mt-0.5">{title}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2 pb-1">
          <Button ref={customiseRef} variant="ghost" size="sm" icon={<SlidersHorizontal />} onClick={onCustomise}>
            Tilpass
          </Button>
          {absence}
        </div>
      </header>
    );
  }

  // Phone (375px): the date line has room for one labelled button, not two. "Tilpass"
  // belongs to the page, so it sits by the date; "Meld fravær" gets its own line under the
  // greeting, where it never squeezes the date onto two lines.
  return (
    <header>
      <div className="flex min-h-11 items-center justify-between gap-2">
        <div className="min-w-0 flex-1">{date}</div>
        <Button
          ref={customiseRef}
          variant="ghost"
          size="sm"
          icon={<SlidersHorizontal />}
          onClick={onCustomise}
          aria-label="Tilpass Hjem"
          className="-mr-2 px-2"
        >
          Tilpass
        </Button>
      </div>
      {title}
      <div className="mt-3">{absence}</div>
    </header>
  );
}
