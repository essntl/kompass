import type { Listing } from '@shared/types';
import { cn } from '@/components/ui';

const SIZES = {
  sm: 'size-8 text-caption',
  md: 'size-10 text-small',
  lg: 'size-12 text-body',
} as const;

export interface CompanyMarkProps {
  listing: Pick<Listing, 'company' | 'logo'>;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * The company's initials in a neutral hairline square (identity v3, §13: no pastel tiles in
 * lists). Decorative: the company name is always written next to it.
 */
export function CompanyMark({ listing, size = 'md', className }: CompanyMarkProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-md border border-line font-semibold text-ink-2 select-none',
        SIZES[size],
        className,
      )}
    >
      {listing.logo.initials}
    </span>
  );
}
