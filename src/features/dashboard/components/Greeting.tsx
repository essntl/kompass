import { UserX } from 'lucide-react';
import { useEffect } from 'react';
import { BrandMark, ButtonLink, useIsDesktop } from '@/components/ui';
import { formatDayLong, toISODate } from '@/lib/date';
import { useSettingsStore } from '@/stores/settings';
import { firstName, greetingFor } from '../logic/schedule';

export interface GreetingProps {
  now: Date;
}

/**
 * The page heading: "God morgen, Sara" with today's date, and the "Meld fravær" shortcut.
 *
 * On a phone the Kompass mark sits at the top left (there is no sidebar to carry it) and
 * "Meld fravær" is a quiet pill beside it, so the greeting below has the stage to itself.
 * On desktop the sidebar shows the mark, and the shortcut sits beside the greeting.
 */
export function Greeting({ now }: GreetingProps) {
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

  const heading = (
    <div className="min-w-0">
      <p className="text-small font-semibold text-ink-2 first-letter:uppercase">
        <time dateTime={today}>{formatDayLong(now)}</time>
      </p>
      <h1 className="mt-0.5 font-display text-display font-bold tracking-tight text-ink">
        {name ? `${greeting}, ${name}` : greeting}
      </h1>
    </div>
  );

  if (isDesktop) {
    return (
      <header className="flex items-end justify-between gap-4">
        {heading}
        <div className="shrink-0 pb-1">{absence}</div>
      </header>
    );
  }

  return (
    <header className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <BrandMark className="size-9" title="Kompass" />
        {absence}
      </div>
      {heading}
    </header>
  );
}
