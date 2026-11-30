import { cn } from '@/lib/cn';

export interface BrandMarkProps {
  /** Tailwind size class, default `size-9`. */
  className?: string;
  /** Set when the mark stands alone without the word "Kompass" next to it. */
  title?: string;
}

/**
 * The Kompass mark: a compass needle on an emerald tile, north tip in amber. A logo only
 * (identity v3): it is never used as decoration behind content.
 * Same drawing as public/icon.svg, but coloured from the theme tokens.
 */
export function BrandMark({ className, title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 512 512"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn('size-9 shrink-0', className)}
    >
      <rect width="512" height="512" rx="112" fill="var(--primary)" />
      <g transform="rotate(38 256 256)">
        <path d="M256 76 326 256H186Z" fill="var(--accent)" />
        <path d="M256 436 186 256h140Z" fill="var(--primary-ink)" />
      </g>
      <circle cx="256" cy="256" r="22" fill="var(--primary)" />
    </svg>
  );
}
