import type { CalendarEvent, Subject } from '@shared/types';
import { CalendarDays, Flag, UserX } from 'lucide-react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { cn, subjectGlyph } from '@/components/ui';
import { formatTime, formatTimeRange } from '@/lib/date';
import { ABSENT_HATCH, eventAppearance } from '../logic/appearance';
import { firstWord, fitsCompactColumn, spokenSubjectName } from '../logic/labels';
import { eventAriaLabel, type PlacedEvent } from '../logic/layout';

/*
 * Compact block heights (4px padding top and bottom, 16px per row). Below each
 * threshold the block leaves out the row it adds.
 */
/** Glyph above the name (else the name alone). */
const COMPACT_NAME_ROWS_PX = 38;
/** Glyph, name and start time. */
const COMPACT_NAME_TIME_PX = 58;
/** Glyph-only blocks: the larger glyph… */
const COMPACT_BIG_GLYPH_PX = 34;
/** …with the start time under it. */
const COMPACT_GLYPH_TIME_PX = 52;

export interface EventBlockProps {
  placed: PlacedEvent;
  subject?: Subject;
  absent: boolean;
  /** Pixels per hour of the grid. */
  hourPx: number;
  /** Week view on a phone: glyph + the name a student would say, start time when it fits. */
  compact?: boolean;
  /** Compact blocks: the longest short name shown (see `compactNameMaxChars`). */
  nameMaxChars?: number;
  /** Day name for the accessible label in the week view. */
  dayLabel?: string;
  onOpen: (event: CalendarEvent) => void;
}

/** Icon for kinds that are not classes, so colour is never the only signal. */
export function KindIcon({ kind, className }: { kind: CalendarEvent['kind']; className?: string }) {
  const icons: Partial<Record<CalendarEvent['kind'], ReactNode>> = {
    custom: <CalendarDays className={className} />,
    deadline: <Flag className={className} />,
    absence: <UserX className={className} />,
  };
  return icons[kind] ? <span aria-hidden className="inline-flex shrink-0">{icons[kind]}</span> : null;
}

/** Moves focus to the previous/next event in the same column with ↑/↓. */
function onArrowKeys(event: KeyboardEvent<HTMLButtonElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const column = event.currentTarget.closest('[data-grid-column]');
  if (!column) return;
  const buttons = Array.from(column.querySelectorAll<HTMLButtonElement>('[data-event-block]'));
  const index = buttons.indexOf(event.currentTarget);
  const next = buttons[index + (event.key === 'ArrowDown' ? 1 : -1)];
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

/** One event on the time grid, positioned absolutely within its day column. */
export function EventBlock({
  placed,
  subject,
  absent,
  hourPx,
  compact,
  nameMaxChars = 7,
  dayLabel,
  onOpen,
}: EventBlockProps) {
  const { event } = placed;
  const look = eventAppearance(event, subject);
  const heightPx = (placed.height / 60) * hourPx;
  const style: CSSProperties = {
    top: (placed.top / 60) * hourPx,
    height: Math.max(heightPx - 2, 18),
    left: `calc(${(placed.column / placed.columns) * 100}% + 1px)`,
    width: `calc(${100 / placed.columns}% - 2px)`,
  };
  const short = heightPx < 44;
  const name = compact
    ? event.kind === 'class'
      ? spokenSubjectName(subject?.name ?? event.title)
      : firstWord(event.title)
    : (subject?.name ?? event.title);
  const showName = !!compact && fitsCompactColumn(name, nameMaxChars);
  // Compact week blocks show the subject's glyph (the key under the grid names them); full
  // blocks name the subject in text and need no glyph. Other kinds always show their own
  // icon (colour is never the only signal). An absent class shows the absence icon.
  const Glyph = event.kind === 'class' && !absent ? subjectGlyph(subject?.name ?? event.title) : null;
  const icon = (size: string) =>
    Glyph ? (
      <Glyph aria-hidden className={cn(size, 'shrink-0')} strokeWidth={2.25} />
    ) : (
      <KindIcon kind={absent ? 'absence' : event.kind} className={size} />
    );

  return (
    <button
      type="button"
      data-event-block
      style={style}
      aria-label={eventAriaLabel(event, { subject, absent, withDay: dayLabel })}
      onClick={() => onOpen(event)}
      onKeyDown={onArrowKeys}
      className={cn(
        'group absolute flex overflow-hidden rounded-sm text-left',
        'transition-[scale,filter] duration-150 ease-out active:scale-[0.97]',
        'focus-visible:z-10 focus-visible:outline-offset-1',
        look.fill,
        look.ink,
        look.hover,
      )}
    >
      {absent ? <span aria-hidden className={cn('absolute inset-0', ABSENT_HATCH)} /> : null}
      {/* The colour rail (identity v3): the block's subject or kind, as on a printed timetable. */}
      <span aria-hidden className={cn('relative w-0.75 shrink-0', look.bar)} />
      <span
        className={cn(
          'relative flex min-w-0 flex-1 flex-col',
          compact ? 'px-1 py-1' : short ? 'justify-center px-2' : 'px-2.5 py-1.5',
          absent && 'opacity-80',
        )}
      >
        {compact ? (
          // Narrow week columns: the glyph, the short name on one line when it fits (never
          // hyphenated or cut; otherwise the glyph alone, larger), then the start time right
          // under them when the block is tall enough. The key under the grid names the glyphs.
          showName ? (
            <>
              {heightPx >= COMPACT_NAME_ROWS_PX ? <span className="inline-flex">{icon('size-4')}</span> : null}
              <span
                className={cn(
                  'text-caption leading-4 font-semibold whitespace-nowrap',
                  absent && 'line-through',
                )}
              >
                {name}
              </span>
              {heightPx >= COMPACT_NAME_TIME_PX ? (
                <time className="text-caption leading-4 nums opacity-90">{formatTime(event.start)}</time>
              ) : null}
            </>
          ) : (
            <>
              <span className="inline-flex">{icon(heightPx >= COMPACT_BIG_GLYPH_PX ? 'size-6' : 'size-4')}</span>
              {heightPx >= COMPACT_GLYPH_TIME_PX ? (
                <time className="mt-0.5 text-caption leading-4 nums opacity-90">{formatTime(event.start)}</time>
              ) : null}
            </>
          )
        ) : (
          <>
            <span className="flex min-w-0 items-start gap-1.5 text-small font-semibold">
              {event.kind !== 'class' || absent ? (
                <span className="inline-flex h-5 items-center">{icon('size-4')}</span>
              ) : null}
              <span className={cn('min-w-0 break-words', short ? 'truncate' : 'line-clamp-2', absent && 'line-through')}>
                {name}
              </span>
              {short ? (
                <time className="ml-auto shrink-0 pl-1 text-caption font-medium nums">{formatTime(event.start)}</time>
              ) : null}
            </span>
            {!short ? (
              <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-caption font-medium">
                <time className="shrink-0 nums">{formatTimeRange(event.start, event.end)}</time>
                {event.room ? (
                  <>
                    <span aria-hidden>·</span>
                    <span className="truncate">{event.room}</span>
                  </>
                ) : null}
              </span>
            ) : null}
            {absent && heightPx >= 72 ? (
              <span className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-sm bg-surface px-1.5 text-caption font-semibold text-danger-soft-ink">
                <UserX aria-hidden className="size-3" />
                Fravær
              </span>
            ) : null}
          </>
        )}
      </span>
      {absent && !compact && heightPx < 72 ? (
        <span className="relative mr-1.5 self-center rounded-sm bg-surface px-1.5 text-caption font-semibold text-danger-soft-ink">
          Fravær
        </span>
      ) : null}
    </button>
  );
}
