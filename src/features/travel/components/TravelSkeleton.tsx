import { Card, Skeleton } from '@/components/ui';

/**
 * Shaped like the trip that replaces it, row for row (as Hjem's leave card does): the
 * hero (state pill, "Gå hjemmefra kl.", the big time, the arrival line, the facts row),
 * then the leg timeline with "Andre avganger" under it. Same heights on a phone, so
 * nothing below moves when the plan arrives.
 */
export function TravelSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only" role="status">
        Henter reisen
      </span>
      <Card padding="none" className="divide-y divide-line overflow-hidden">
        <div className="p-5">
          <div className="flex h-6 items-center gap-2">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          {/* text-heading line, then the text-hero time */}
          <div className="mt-3 flex h-5 items-center">
            <Skeleton className="h-3.5 w-32" />
          </div>
          <div className="flex h-11.5 items-center">
            <Skeleton className="h-9 w-28" />
          </div>
          {/* The arrival line wraps to two lines on a phone. */}
          <div className="mt-1 flex h-12 flex-col justify-center gap-2.5 desktop:h-6">
            <Skeleton className="h-4 w-11/12 desktop:w-3/5" />
            <Skeleton className="h-4 w-2/5 desktop:hidden" />
          </div>
          <div className="mt-4 flex h-5 items-center gap-4">
            <Skeleton className="h-3.5 w-14" />
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-5 w-10 rounded-full" />
          </div>
        </div>
        <div>
          <div className="flex flex-col px-3 pt-4 pb-3">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div key={row} className="grid h-13 grid-cols-[3.5rem_1.5rem_minmax(0,1fr)] gap-x-2">
                <Skeleton className="mt-1 ml-auto h-4 w-10" />
                <Skeleton className="mx-auto mt-1 size-3 rounded-full" />
                <div className="flex flex-col gap-2 pt-1">
                  <Skeleton className={row % 2 ? 'h-4 w-32' : 'h-4 w-44 max-w-full'} />
                  {row % 2 ? null : <Skeleton className="h-3 w-24" />}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 border-t border-line px-4 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-11 w-full rounded-md" />
          </div>
        </div>
      </Card>
    </div>
  );
}
