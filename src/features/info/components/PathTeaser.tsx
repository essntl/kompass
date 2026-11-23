import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Card, cn } from '@/components/ui';

/** The usual way, as stops on a line. Purely a preview: the map has the details. */
const STOPS = ['Vg1', 'Vg2', 'Læretid', 'Fagbrev'] as const;

/** Card on /info that leads to the "Utdanningsveier" map, with a small route line as a teaser. */
export function PathTeaser() {
  return (
    <Card as={Link} to="/info/veier" tone="primary-soft" padding="lg" interactive className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-heading font-semibold tracking-tight">Hvor kan yrkesfag ta deg?</p>
          <p className="mt-0.5 text-small">Se veien fra Vg1 til fagbrev, og hva du kan gjøre etterpå.</p>
        </div>
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-ink"
        >
          <ArrowRight className="size-5" />
        </span>
      </div>

      {/* Decorative preview: the text above already says where the link goes. */}
      <div aria-hidden className="relative">
        {/* The route line runs between the first and the last stop. */}
        <span className="absolute top-1.75 right-[12.5%] left-[12.5%] h-0.5 rounded-full bg-primary" />
        <ol className="relative grid grid-cols-4">
          {STOPS.map((stop, index) => (
            <li key={stop} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  'size-4 rounded-full border-2 border-primary',
                  index === STOPS.length - 1 ? 'bg-accent' : 'bg-surface',
                )}
              />
              <span className="text-caption font-semibold">{stop}</span>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  );
}
