import type { CalendarEvent, ISODate, Subject } from '@shared/types';
import { CalendarPlus, ChevronRight, UserX } from 'lucide-react';
import { Badge, Button, cn, EmptyState, Stagger, StaggerItem, SubjectRail } from '@/components/ui';
import { teacherForEvent } from '@/lib/absence';
import { addDaysISO, formatDayLong, formatTime, formatWeekday, relativeDay, toDate, toISODate } from '@/lib/date';
import { isAbsentFrom } from '@/lib/timetable';
import { useMessagesStore } from '@/stores/messages';
import { eventAppearance } from '../logic/appearance';
import { upperFirst } from '../logic/labels';
import { agendaDays, eventAriaLabel, KIND_LABEL } from '../logic/layout';
import { KindIcon } from './EventBlock';

export interface ListViewProps {
  from: ISODate;
  events: CalendarEvent[];
  subjects: Map<string, Subject>;
  now: Date;
  onOpenEvent: (event: CalendarEvent) => void;
  onAdd: (day: ISODate) => void;
}

export const LIST_DAYS = 14;

const KIND_TONE = { deadline: 'accent', absence: 'danger', custom: 'info' } as const;

/** Agenda for two weeks from `from`, grouped by day. */
export function ListView({ from, events, subjects, now, onOpenEvent, onAdd }: ListViewProps) {
  const groups = agendaDays(events, from, LIST_DAYS);
  const teachers = useMessagesStore((s) => s.teachers);
  const today = toISODate(now);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<CalendarPlus />}
        title="Ingenting de neste to ukene"
        description={`Fra ${formatDayLong(from)} til ${formatDayLong(addDaysISO(from, LIST_DAYS - 1))} står det ingenting i timeplanen.`}
        action={
          <Button variant="secondary" icon={<CalendarPlus />} onClick={() => onAdd(from)}>
            Legg til hendelse
          </Button>
        }
      />
    );
  }

  return (
    <Stagger key={from} as="ol" className="flex flex-col gap-6" aria-label="Agenda">
      {groups.map(({ day, events: dayEvents }) => {
        const relative = relativeDay(day, now);
        const isNear = relative === 'i dag' || relative === 'i morgen';
        const isToday = day === today;
        const date = toDate(day);
        return (
          <StaggerItem key={day} as="li">
            {/* Day heading as a timetable header: the date number large, weekday and month beside it. */}
            <h2 className="mb-2 flex items-baseline gap-2.5 px-1">
              <span
                aria-hidden
                className={cn(
                  'w-8 shrink-0 text-title font-bold tracking-tight nums',
                  isToday ? 'text-primary' : 'text-ink',
                )}
              >
                {date.getDate()}
              </span>
              <span className="min-w-0 text-body font-semibold text-ink">
                {upperFirst(formatWeekday(day))}
                {isNear ? <span className={cn('font-semibold', isToday ? 'text-primary' : 'text-ink-2')}> · {relative}</span> : null}{' '}
                <span className="font-normal text-ink-2">{formatDayLong(day).replace(/^\S+\s/, '')}</span>
              </span>
            </h2>
            <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
              {dayEvents.map((event) => {
                const subject = event.subjectId ? subjects.get(event.subjectId) : undefined;
                const absent = event.kind === 'class' && isAbsentFrom(event, events);
                const look = eventAppearance(event, subject);
                const place = event.room ?? event.location?.label;
                const teacher = event.kind === 'class' ? teacherForEvent(event, teachers) : undefined;
                const meta = [place, teacher?.name].filter(Boolean).join(' · ');
                return (
                  <li key={event.id}>
                    <button
                      type="button"
                      onClick={() => onOpenEvent(event)}
                      aria-label={eventAriaLabel(event, { subject, absent })}
                      className="flex min-h-16 w-full items-stretch gap-3 px-4 py-3 text-left transition-[background-color] duration-150 hover:bg-surface-hover focus-visible:-outline-offset-2"
                    >
                      <span className="w-11 shrink-0 self-center text-small font-semibold text-ink nums">
                        {event.allDay ? (
                          <span className="text-caption font-semibold text-ink-2">Hele dagen</span>
                        ) : (
                          <>
                            <time dateTime={event.start} className="block">{formatTime(event.start)}</time>
                            <time dateTime={event.end} className="block text-caption font-normal text-ink-2">{formatTime(event.end)}</time>
                          </>
                        )}
                      </span>
                      <span aria-hidden className={cn('w-1 shrink-0 rounded-full', look.bar, absent && 'opacity-35')} />
                      <span className={cn('min-w-0 flex-1 self-center', absent && 'opacity-75')}>
                        {/* Two lines before clipping: long subject names ("Yrkesfaglig fordypning") stay readable. */}
                        <span
                          className={cn(
                            'line-clamp-2 min-w-0 font-semibold break-words text-ink',
                            absent && 'line-through',
                          )}
                        >
                          {subject?.name ?? event.title}
                        </span>
                        {meta ? <span className="block truncate text-small text-ink-2">{meta}</span> : null}
                      </span>
                      {absent ? (
                        <Badge tone="danger" icon={<UserX />} className="self-center">
                          Fravær
                        </Badge>
                      ) : event.kind !== 'class' ? (
                        <Badge tone={KIND_TONE[event.kind]} icon={<KindIcon kind={event.kind} />} className="self-center">
                          {KIND_LABEL[event.kind]}
                        </Badge>
                      ) : null}
                      <ChevronRight aria-hidden className="size-4 shrink-0 self-center text-ink-3" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}
