import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface StatProps {
  /** Short label above the value: "Snitt", "Fravær", "Gå kl.". */
  label: ReactNode;
  /** The number or short value. Rendered with tabular figures. */
  value: ReactNode;
  /** Unit after the value, smaller: "min", "dager", "%". */
  unit?: ReactNode;
  /** One quiet line under the value. */
  hint?: ReactNode;
  /** sm = heading (19), md = title (24, default), lg = hero (44, the one big number). */
  size?: 'sm' | 'md' | 'lg';
  /** Colours the value: only for meaning (now = primary, warning = accent ink, danger). */
  tone?: 'default' | 'primary' | 'warning' | 'danger';
  className?: string;
}

const VALUE_SIZES = {
  sm: 'text-heading',
  md: 'text-title',
  lg: 'text-hero',
} as const;

const VALUE_TONES = {
  default: 'text-ink',
  primary: 'text-primary',
  warning: 'text-accent-soft-ink',
  danger: 'text-danger',
} as const;

/**
 * A label/value pair (identity v3, Runna-style): small label, big tabular number.
 * Put several in a row with `flex gap-6` to make a stat strip.
 */
export function Stat({ label, value, unit, hint, size = 'md', tone = 'default', className }: StatProps) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-small font-medium text-ink-2">{label}</p>
      <p className={cn('nums mt-0.5 font-bold tracking-tight', VALUE_SIZES[size], VALUE_TONES[tone])}>
        {value}
        {unit ? <span className="ml-1 text-small font-semibold text-ink-2">{unit}</span> : null}
      </p>
      {hint ? <p className="mt-0.5 text-small text-ink-2">{hint}</p> : null}
    </div>
  );
}
