import type { ComponentPropsWithRef, ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CardTone = 'default' | 'sunken' | 'primary' | 'primary-soft' | 'accent';
export type CardPadding = 'none' | 'md' | 'lg';

const TONES: Record<CardTone, string> = {
  /* Flat white surface with a 1px hairline on the neutral ground. No resting shadow. */
  default: 'border-line bg-surface text-ink',
  sunken: 'border-transparent bg-surface-2 text-ink',
  /*
   * Identity v3 has no coloured hero blocks (§13 rule 3). `primary` is kept for
   * compatibility and is now the same white card as `default`: the page's main card is
   * marked by its larger type, not by colour. Text stays ink, so children need no special
   * colours.
   */
  primary: 'border-line bg-surface text-ink',
  'primary-soft': 'border-transparent bg-primary-soft text-primary-soft-ink',
  /** Soft amber: warnings and urgency only ("Du rekker ikke første time"). */
  accent: 'border-transparent bg-accent-soft text-accent-soft-ink',
};

const INTERACTIVE: Record<CardTone, string> = {
  default: 'hover:bg-surface-hover',
  sunken: 'hover:bg-surface-hover',
  primary: 'hover:bg-surface-hover',
  'primary-soft': 'hover:bg-primary-soft-hover',
  accent: 'hover:border-accent',
};

const PADDING: Record<CardPadding, string> = { none: '', md: 'p-4', lg: 'p-5' };

type CardOwnProps<T extends ElementType> = {
  /** Element or component to render, e.g. `as={Link}` or `as="button"`. Default `div`. */
  as?: T;
  /** Adds hover and press feedback. Combine with `as={Link}` / `as="button"`. */
  interactive?: boolean;
  /** md = 16px (default), lg = 20px (the main card of a page), none = you handle it. */
  padding?: CardPadding;
  tone?: CardTone;
  className?: string;
  children?: ReactNode;
};

export type CardProps<T extends ElementType = 'div'> = CardOwnProps<T> &
  Omit<ComponentPropsWithRef<T>, keyof CardOwnProps<T>>;

/** Flat hairline surface (identity v3, docs/contracts.md §13 rule 2). */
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
        'rounded-lg',
        TONES[tone],
        PADDING[padding],
        interactive &&
          cn(
            'w-full cursor-pointer text-left',
            'transition-[scale,background-color,border-color] duration-150 ease-out active:scale-[0.985]',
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
