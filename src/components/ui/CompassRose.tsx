import { cn } from '@/lib/cn';

export interface CompassRoseProps {
  /** Size and position, e.g. `absolute -right-10 -top-10 size-48`. */
  className?: string;
}

/**
 * The identity motif: a compass dial with the needle pointing north-east, drawn in
 * `currentColor` with the north tip in the accent colour. Purely decorative – use it
 * large and faint (`opacity-15` or so) behind hero content, at most once per screen.
 */
export function CompassRose({ className }: CompassRoseProps) {
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={cn('pointer-events-none shrink-0 select-none', className)}
    >
      <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" strokeWidth="3" />
      {ticks.map((angle) => (
        <line
          key={angle}
          x1="100"
          y1={angle % 90 === 0 ? 14 : 16}
          x2="100"
          y2={angle % 90 === 0 ? 30 : 23}
          stroke="currentColor"
          strokeWidth={angle % 90 === 0 ? 4 : 2}
          strokeLinecap="round"
          transform={`rotate(${angle} 100 100)`}
        />
      ))}
      <g transform="rotate(38 100 100)">
        <path d="M100 38 118 100H82Z" fill="var(--accent)" />
        <path d="M100 162 82 100h36Z" fill="currentColor" />
      </g>
      {/* The pivot: a solid hub, so the dial reads on any ground (white card or emerald). */}
      <circle cx="100" cy="100" r="8" fill="currentColor" />
    </svg>
  );
}
