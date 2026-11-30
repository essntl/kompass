import type { Grade } from '@shared/types';
import { cn } from '@/components/ui';
import { gradeLabel } from '../logic/labels';

export interface GradeTileProps {
  grade: Grade | undefined;
  size?: 'md' | 'lg';
  className?: string;
}

const SIZES = {
  md: 'h-12 min-w-8 text-title',
  lg: 'size-20 rounded-lg border border-line text-hero',
} as const;

/**
 * The grade as a large number (identity v3: type, not a tile; the large size keeps a hairline box). Deliberately the same colour for every grade:
 * the number carries the meaning, and a red "2" next to a green "5" would shout.
 * An assessment without a grade shows a dash; the accessible name says "Uten karakter".
 */
export function GradeTile({ grade, size = 'md', className }: GradeTileProps) {
  return (
    <span
      role="img"
      aria-label={gradeLabel(grade)}
      className={cn(
        'nums grid shrink-0 place-items-center font-bold tracking-tight text-ink',
        SIZES[size],
        grade === undefined && 'text-ink-2',
        className,
      )}
    >
      <span aria-hidden>{grade ?? '–'}</span>
    </span>
  );
}
