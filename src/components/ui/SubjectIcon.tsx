import type { SubjectColor } from '@shared/types';
import { cn } from '@/lib/cn';
import { subjectColor } from './subjectColor';
import { subjectGlyph } from './subjectGlyph';

export type SubjectIconSize = 'sm' | 'md' | 'lg';

const SIZES: Record<SubjectIconSize, { tile: string; icon: string }> = {
  sm: { tile: 'size-8 rounded-sm', icon: 'size-4' },
  md: { tile: 'size-10 rounded-md', icon: 'size-5' },
  lg: { tile: 'size-12 rounded-md', icon: 'size-6' },
};

export interface SubjectIconProps {
  /** The subject's name; it decides the glyph. */
  name: string;
  color: SubjectColor;
  size?: SubjectIconSize;
  /** `soft` = tinted tile (default), `solid` = full subject colour with a white glyph. */
  variant?: 'soft' | 'solid';
  className?: string;
}

/**
 * The subject's icon on a tile in the subject's colour. Decorative: always pair it
 * with the subject name in text.
 */
export function SubjectIcon({ name, color, size = 'md', variant = 'soft', className }: SubjectIconProps) {
  const Glyph = subjectGlyph(name);
  const colors = subjectColor(color);
  const { tile, icon } = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center',
        tile,
        variant === 'solid' ? cn(colors.solid, 'text-surface') : cn(colors.soft, colors.ink),
        className,
      )}
    >
      <Glyph className={icon} strokeWidth={2} />
    </span>
  );
}
