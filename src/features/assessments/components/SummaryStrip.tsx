import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Fragment } from 'react';
import { cn } from '@/components/ui';
import { summaryParts, type AssessmentSummary } from '../logic/groups';

export interface SummaryStripProps {
  summary: AssessmentSummary;
  className?: string;
}

/**
 * One quiet line under the hero: "1 prøve igjen · 1 levert · 1 ikke levert". The hero
 * already shows the next one large, so this only adds the counts, the same ones the list
 * below shows under "Denne uken", "Neste uke" and "Ikke levert". The overall average
 * lives on the "Fag" tab.
 */
export function SummaryStrip({ summary, className }: SummaryStripProps) {
  const parts = summaryParts(summary);
  return (
    <p className={cn('nums flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-small text-ink-2', className)}>
      {parts.map((part, index) => (
        <Fragment key={part.text}>
          {index > 0 ? <span aria-hidden>·</span> : null}
          <span
            className={cn(
              'inline-flex items-center gap-1',
              part.tone === 'warning' && 'font-semibold text-danger-soft-ink',
            )}
          >
            {part.tone === 'warning' ? <TriangleAlert aria-hidden className="size-4 shrink-0" /> : null}
            {part.tone === 'done' ? (
              <CircleCheck aria-hidden className="size-4 shrink-0 text-success-soft-ink" />
            ) : null}
            {part.text}
          </span>
        </Fragment>
      ))}
    </p>
  );
}
