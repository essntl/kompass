import { ChevronRight } from 'lucide-react';
import { Children, isValidElement, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { SubjectRail, type RailColor } from './SubjectRail';

export interface ListRowProps {
  /** The main line. */
  title: ReactNode;
  /** One quieter line under the title: room, teacher, sender. */
  subtitle?: ReactNode;
  /** Extra content under the subtitle (a status text, a badge). */
  meta?: ReactNode;
  /** Left time column, usually `<TimeColumn start end />`. */
  time?: ReactNode;
  /** Colour rail between the time column and the text: a subject colour or a status tone. */
  rail?: RailColor;
  /** Icon or avatar before the text (when the row has no rail). */
  leading?: ReactNode;
  /** Right-aligned value: a date, a time, a count, a status. */
  trailing?: ReactNode;
  /** Shows a chevron at the end. Defaults to true for links. */
  chevron?: boolean;
  /** Router link target. */
  to?: string;
  /** External link (opens in a new tab). */
  href?: string;
  onClick?: () => void;
  /** Finished or cancelled: text and rail fade back. */
  muted?: boolean;
  /** The row that is happening now: a faint emerald wash. */
  current?: boolean;
  /** Clamp the title to two lines (default) or let it wrap freely. */
  clampTitle?: boolean;
  'aria-label'?: string;
  'aria-current'?: 'time' | 'page' | 'true';
  className?: string;
}

const INTERACTIVE =
  'transition-[background-color] duration-150 ease-out hover:bg-surface-hover active:bg-surface-2 focus-visible:-outline-offset-2';

/**
 * One row of a list (identity v3): optional time column, colour rail, title with one quiet
 * line under it, and a right-aligned value. Rows are 16px inset, so put them in a
 * `RowList` inside a `Panel padding="none"` or `Card padding="none"`.
 */
export function ListRow({
  title,
  subtitle,
  meta,
  time,
  rail,
  leading,
  trailing,
  chevron,
  to,
  href,
  onClick,
  muted,
  current,
  clampTitle = true,
  className,
  ...aria
}: ListRowProps) {
  const interactive = Boolean(to || href || onClick);
  const showChevron = chevron ?? Boolean(to);
  const body = (
    <>
      {time ? (
        <span className={cn('w-12 shrink-0 self-center', muted ? 'text-ink-3' : 'text-ink')}>{time}</span>
      ) : null}
      {rail !== undefined ? <SubjectRail color={rail} muted={muted} /> : null}
      {leading ? (
        <span aria-hidden className="flex shrink-0 items-center text-ink-2 [&_svg]:size-5">
          {leading}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col justify-center">
        <span
          className={cn(
            'font-semibold wrap-break-word',
            clampTitle && 'line-clamp-2',
            muted ? 'text-ink-2' : 'text-ink',
          )}
        >
          {title}
        </span>
        {subtitle ? <span className="truncate text-small text-ink-2">{subtitle}</span> : null}
        {meta ? <span className="mt-1 flex flex-wrap items-center gap-2">{meta}</span> : null}
      </span>
      {trailing ? (
        <span className="nums flex shrink-0 items-center self-center text-right text-small text-ink-2">
          {trailing}
        </span>
      ) : null}
      {showChevron ? (
        <ChevronRight aria-hidden className="-mr-1 size-5 shrink-0 self-center text-ink-3" />
      ) : null}
    </>
  );

  const classes = cn(
    'flex min-h-14 w-full items-stretch gap-3 px-4 py-3 text-left',
    current && 'bg-primary-soft/50',
    interactive && INTERACTIVE,
    className,
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...aria}>
        {body}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...aria}>
        {body}
        <span className="sr-only"> (åpnes i ny fane)</span>
      </a>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} {...aria}>
        {body}
      </button>
    );
  }
  return (
    <div className={classes} {...aria}>
      {body}
    </div>
  );
}

export interface RowListProps {
  children?: ReactNode;
  /** Use `ol` for lists with a meaningful order (a day's classes). */
  ordered?: boolean;
  'aria-label'?: string;
  className?: string;
}

/** A list of `ListRow`s divided by hairlines. Each child gets its own `<li>`. */
export function RowList({ children, ordered, className, ...aria }: RowListProps) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={cn('flex flex-col divide-y divide-line', className)} {...aria}>
      {Children.map(children, (child) =>
        isValidElement(child) ? <li key={child.key ?? undefined}>{child}</li> : null,
      )}
    </Tag>
  );
}

export interface TimeColumnProps {
  /** Start time, already formatted ("08:15"). */
  start: string;
  /** End time ("09:45"); shown smaller under the start. */
  end?: string;
  /** ISO / local date-time for the `<time>` elements. */
  startDateTime?: string;
  endDateTime?: string;
}

/** The time column of a timetable row: start in ink, end smaller under it. */
export function TimeColumn({ start, end, startDateTime, endDateTime }: TimeColumnProps) {
  return (
    <span className="nums block leading-tight">
      <time dateTime={startDateTime} className="block text-small font-semibold">
        {start}
      </time>
      {end ? (
        <time dateTime={endDateTime} className="block text-caption text-ink-2">
          {end}
        </time>
      ) : null}
    </span>
  );
}
