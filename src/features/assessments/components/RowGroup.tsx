import type { ReactNode } from 'react';
import { Card, cn } from '@/components/ui';

export interface RowGroupProps {
  /** Accessible name of the list. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * A grouped list: one soft card with rows divided by hairlines, like a settings list.
 * Children are the rows; each is wrapped in an `<li>`.
 */
export function RowGroup({ label, className, children }: RowGroupProps) {
  return (
    <Card padding="none" className={cn('overflow-hidden', className)}>
      <ul aria-label={label} className="flex flex-col divide-y divide-line">
        {children}
      </ul>
    </Card>
  );
}

/** Shared look of a tappable row inside a `RowGroup`. */
export const ROW_INTERACTIVE =
  'transition-colors duration-150 ease-out hover:bg-surface-hover active:bg-surface-2';
