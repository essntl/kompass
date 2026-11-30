import type { SubjectColor } from '@shared/types';
import { cn } from '@/lib/cn';
import { SubjectRail } from './SubjectRail';

export type SubjectIconSize = 'sm' | 'md' | 'lg';

/** Minimum rail height per size; the rail stretches to the row when the row is taller. */
const SIZES: Record<SubjectIconSize, string> = {
  sm: 'min-h-4',
  md: 'min-h-8',
  lg: 'min-h-10',
};

export interface SubjectIconProps {
  /** The subject's name. Kept for compatibility; the rail does not depend on it. */
  name: string;
  color: SubjectColor;
  size?: SubjectIconSize;
  /** Kept for compatibility. Both variants render the solid rail. */
  variant?: 'soft' | 'solid';
  className?: string;
}

/**
 * The subject's mark. Identity v3 (§13 rule 4) replaced the pastel icon tile with a
 * colour rail next to the name, as on a printed timetable. Same props as before, so
 * existing call sites keep working; in a flex row the rail stretches to the row height.
 * Decorative: always pair it with the subject name in text.
 */
export function SubjectIcon({ color, size = 'md', className }: SubjectIconProps) {
  return <SubjectRail color={color} className={cn(SIZES[size], className)} />;
}
