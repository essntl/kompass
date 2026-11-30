import type { Subject } from '@shared/types';
import { CalendarPlus, Check, ChevronRight, MapPin, UserX } from 'lucide-react';
import { Badge, ButtonLink, cn, Panel, SubjectRail, TimeColumn } from '@/components/ui';
import { formatTime, relativeDay } from '@/lib/date';
import { useSubjectMap } from '@/stores/timetable';
import { dayIsOver, type DayClass, type DayOverview } from '../logic/schedule';

export interface TodayClassesProps {
  overview: DayOverview | null;
  now: Date;
  className?: string;
}

export function headingFor(overview: DayOverview | null, now: Date): string {
  if (!overview || overview.isToday) return 'Dagens timer';
  // "Timer i morgen", "Timer på mandag", "Timer man. 23. nov."
  return `Timer ${relativeDay(overview.date, now)}`;
}

/** The day as a timetable: time column, subject rail, name and room (identity v3). */
export function TodayClasses({ overview, now, className }: TodayClassesProps) {
  const subjects = useSubjectMap();

  return (
    <Panel
      className={className}
      title={headingFor(overview, now)}
      padding={overview ? 'none' : 'md'}
      action={
        <ButtonLink to="/timeplan" variant="ghost" size="sm" iconRight={<ChevronRight />}>
          Timeplan
        </ButtonLink>
      }
    >
      {!overview ? (
        <p className="flex items-start gap-2 text-small text-ink-2">
          <CalendarPlus aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          Når timeplanen er lagt inn, ser du dagens timer her.
        </p>
      ) : (
        <>
          {overview.isToday ? null : (
            <p className="px-4 pb-2 text-small text-ink-2">Ingen timer i dag. Slik ser neste skoledag ut.</p>
          )}
          {overview.isToday && dayIsOver(overview) ? (
            <p className="flex items-center gap-2 px-4 pb-2 text-small text-ink-2">
              <Check aria-hidden className="size-4 shrink-0 text-success" />
              Ferdig for i dag.
            </p>
          ) : null}
          <ol className="flex flex-col divide-y divide-line border-t border-line">
            {overview.classes.map((item) => (
              <ClassRow
                key={item.event.id}
                item={item}
                subject={item.event.subjectId ? subjects.get(item.event.subjectId) : undefined}
              />
            ))}
          </ol>
        </>
      )}
    </Panel>
  );
}

function ClassRow({ item, subject }: { item: DayClass; subject: Subject | undefined }) {
  const { event, status, absent } = item;
  const done = status === 'done';
  const ongoing = status === 'ongoing' && !absent;
  const name = subject?.name ?? event.title;
  const place = event.location ? event.location.label : event.room;

  return (
    <li
      className={cn('flex min-h-15 items-stretch gap-3 px-4 py-2.5', ongoing && 'bg-primary-soft/50')}
      aria-current={status === 'ongoing' ? 'time' : undefined}
    >
      <span className={cn('w-11 shrink-0 self-center', done ? 'text-ink-3' : 'text-ink')}>
        <TimeColumn
          start={formatTime(event.start)}
          end={formatTime(event.end)}
          startDateTime={event.start}
          endDateTime={event.end}
        />
      </span>

      {/* The subject's colour rail (§13 rule 4); finished and skipped ones fade back. */}
      <SubjectRail color={subject?.color ?? 7} muted={done || absent} />

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              'line-clamp-2 min-w-0 flex-1 font-semibold wrap-break-word',
              done || absent ? 'text-ink-2' : 'text-ink',
              absent && 'line-through decoration-ink-3',
            )}
          >
            {name}
          </p>
          {absent ? (
            <Badge tone="danger" icon={<UserX />}>
              Fravær
            </Badge>
          ) : ongoing ? (
            <span className="flex items-center gap-1.5 text-small font-semibold text-primary">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              Nå
            </span>
          ) : done ? (
            <span className="flex items-center gap-1 text-caption text-ink-3">
              <Check aria-hidden className="size-3.5" />
              Ferdig
            </span>
          ) : null}
        </div>
        {place ? (
          <p className="flex items-center gap-1 truncate text-small text-ink-2">
            {event.location ? <MapPin aria-hidden className="size-3.5 shrink-0" /> : null}
            <span className="truncate">{place}</span>
          </p>
        ) : null}
      </div>
    </li>
  );
}
