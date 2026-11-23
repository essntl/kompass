import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CardTone = 'default' | 'sunken' | 'primary' | 'primary-soft' | 'accent';
export type CardPadding = 'none' | 'md' | 'lg';

const TONES: Record<CardTone, string> = {
  /*
   * White surface with a soft resting shadow on the tinted ground. The edge is
   * `--card-edge`: transparent in light, a hairline in dark and on white surfaces
   * (see global.css), so both themes keep a readable outline.
   */
  default: 'border-(--card-edge) bg-surface text-ink shadow-1',
  sunken: 'border-transparent bg-surface-2 text-ink',
  /** Solid brand fill for the one hero card on a page. */
  primary: 'border-transparent bg-hero-fill text-hero-ink',
  'primary-soft': 'border-transparent bg-primary-soft text-primary-soft-ink',
  /** Soft amber: heads-up content ("Du rekker ikke første time"). */
  accent: 'border-transparent bg-accent-soft text-accent-soft-ink',
};

const INTERACTIVE: Record<CardTone, string> = {
  default: 'hover:bg-surface-hover',
  sunken: 'hover:bg-surface-hover',
  primary: 'hover:bg-hero-fill-hover',
  'primary-soft': 'hover:bg-primary-soft-hover',
  accent: 'hover:border-accent',
};

const PADDING: Record<CardPadding, string> = { none: '', md: 'p-4', lg: 'p-5' };

type CardOwnProps<T extends ElementType> = {
  /** Element or component to render, e.g. `as={Link}` or `as="button"`. Default `div`. */
  as?: T;
  /** Adds hover and press feedback. Combine with `as={Link}` / `as="button"`. */
  interactive?: boolean;
  /** md = 16px (default), lg = 20px (hero cards), none = you handle it. */
  padding?: CardPadding;
  tone?: CardTone;
  className?: string;
  children?: ReactNode;
};

export type CardProps<T extends ElementType = 'div'> = CardOwnProps<T> &
  Omit<ComponentPropsWithRef<T>, keyof CardOwnProps<T>>;

/** Soft, borderless surface (identity v2, docs/contracts.md §12 rule 4). */
export function Card<T extends ElementType = 'div'>({
  as,
  interactive = false,
  padding = 'md',
  tone = 'default',
  className,
  children,
  ...rest
}: CardProps<T>) {
  const Component: ElementType = as ?? 'div';
  return (
    <Component
      className={cn(
        'block border',
        padding === 'lg' ? 'rounded-xl' : 'rounded-lg',
        TONES[tone],
        PADDING[padding],
        interactive &&
          cn(
            'w-full cursor-pointer text-left',
            'transition-[scale,background-color,border-color] duration-150 ease-out active:scale-[0.98]',
            INTERACTIVE[tone],
          ),
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
