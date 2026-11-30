import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChipProps extends ComponentPropsWithRef<'button'> {
  /**
   * Filter chips: pass a boolean and the chip becomes a toggle (`aria-pressed`).
   * Leave undefined for a one-shot suggestion chip ("Hva er et fagbrev?").
   */
  selected?: boolean;
  /** Leading icon, e.g. `<Bus />`. */
  icon?: ReactNode;
}

/**
 * Compact control for filters and suggestions. 36px tall with a 44px hit area.
 * Filter chips (boolean `selected`) are fully round; the selected state swaps the
 * outline for a solid ink fill, so it does not rely on hue alone. Suggestion chips are
 * quieter hairline buttons with radius md (identity v3, §13 rule 5).
 */
export function Chip({
  selected,
  icon,
  className,
  children,
  type = 'button',
  disabled,
  ...rest
}: ChipProps) {
  const isToggle = selected !== undefined;
  return (
    <button
      type={type}
      aria-pressed={isToggle ? selected : undefined}
      disabled={disabled}
      className={cn(
        'hit-44 inline-flex h-9 shrink-0 items-center gap-1.5 border px-3.5',
        isToggle ? 'rounded-full' : 'rounded-md',
        'text-small font-medium whitespace-nowrap [&_svg]:size-4',
        'transition-[scale,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]',
        'disabled:pointer-events-none disabled:opacity-45',
        selected
          ? 'border-ink bg-ink text-surface'
          : isToggle
            ? 'border-line-strong bg-surface text-ink-2 hover:bg-surface-hover hover:text-ink'
            : 'border-line-strong bg-surface text-ink hover:bg-surface-hover',
        className,
      )}
      {...rest}
    >
      {icon ? (
        <span aria-hidden className="-ml-0.5 inline-flex shrink-0">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}

export interface ChipGroupProps extends ComponentPropsWithRef<'div'> {
  /** Names the group for screen readers, e.g. "Filtrer på fag". */
  label?: string;
  /**
   * `wrap` (default) lets chips flow onto several lines.
   * `scroll` keeps one line that scrolls sideways and bleeds to the screen edge.
   */
  layout?: 'wrap' | 'scroll';
}

export function ChipGroup({
  label,
  layout = 'wrap',
  className,
  children,
  ...rest
}: ChipGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex gap-2',
        layout === 'wrap'
          ? 'flex-wrap'
          : 'no-scrollbar -mx-(--gutter) snap-x overflow-x-auto overscroll-x-contain px-(--gutter) py-1',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
