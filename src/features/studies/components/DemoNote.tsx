import { FlaskConical } from 'lucide-react';
import { cn } from '@/components/ui';

export const DEMO_CUTOFF_NOTE = 'Poenggrensene er eksempler og ikke offisielle tall';

/** The always-visible notice that the cut-offs (and all school data) are demo data. */
export function DemoNote({ className, short }: { className?: string; short?: boolean }) {
  return (
    <p
      className={cn(
        'flex items-start gap-2 rounded-md bg-accent-soft px-3 py-2.5 text-small text-accent-soft-ink',
        className,
      )}
    >
      <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        <strong className="font-semibold">{DEMO_CUTOFF_NOTE}.</strong>
        {short ? null : ' Alle skoler og studier her er demodata.'}
      </span>
    </p>
  );
}
