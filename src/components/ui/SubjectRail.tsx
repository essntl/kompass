import type { SubjectColor } from '@shared/types';
import { cn } from '@/lib/cn';
import { subjectColor } from './subjectColor';

/** Rail colours that are not a subject: status and event kinds. */
export type RailTone = 'primary' | 'accent' | 'danger' | 'info' | 'success' | 'neutral' | 'none';

const TONE_CLASSES: Record<RailTone, string> = {
  primary: 'bg-primary',
  accent: 'bg-accent',
  danger: 'bg-danger',
  info: 'bg-info',
  success: 'bg-success',
  neutral: 'bg-line-strong',
  none: 'bg-transparent',
};

/** A subject colour (1–8) or a status tone. */
export type RailColor = SubjectColor | RailTone;

/** Static class name for a rail colour (Tailwind needs complete strings). */
export function railClass(color: RailColor): string {
  return typeof color === 'number' ? subjectColor(color).solid : TONE_CLASSES[color];
}

export interface SubjectRailProps {
  color: RailColor;
  /** Fades the rail for finished or cancelled items. */
  muted?: boolean;
  className?: string;
}

/**
 * The 4px colour rail that marks a subject (identity v3, §13 rule 4). Put it first in a
 * flex row; it stretches to the row's height. Decorative: the name is always in text.
 */
export function SubjectRail({ color, muted, className }: SubjectRailProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'block w-1 shrink-0 self-stretch rounded-full transition-opacity duration-200',
        railClass(color),
        muted && 'opacity-35',
        className,
      )}
    />
  );
}
