import type { CalendarEvent, ISODate, Subject } from '@shared/types';
import { CalendarPlus, ChevronRight, UserX } from 'lucide-react';
import { Badge, Button, cn, EmptyState, Stagger, StaggerItem, SubjectIcon } from '@/components/ui';
import { teacherForEvent } from '@/lib/absence';
import { addDaysISO, formatDayLong, formatTimeRange, formatWeekday, relativeDay, toDate, toISODate } from '@/lib/date';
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
            {/* Day heading: the date as a big number, the weekday and month beside it. */}
            <h2 className="mb-2.5 flex items-center gap-3 px-1">
              <span
                aria-hidden
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-full font-display text-heading font-semibold nums',
                  isToday ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-ink',
                )}
              >
                {date.getDate()}
              </span>
              <span className="min-w-0">
                <span className="block text-body leading-tight font-semibold text-ink">
                  {upperFirst(formatWeekday(day))}
                  {isNear ? <span className="font-normal text-ink-2"> · {relative}</span> : null}
                </span>{' '}
                <span className="block text-caption text-ink-2">{formatDayLong(day).replace(/^\S+\s/, '')}</span>
              </span>
            </h2>
            <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-lg bg-surface shadow-1">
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
                      className="flex min-h-18 w-full items-center gap-3 px-4 py-3 text-left transition-[background-color] duration-150 hover:bg-surface-hover focus-visible:-outline-offset-2"
                    >
                      {event.kind === 'class' ? (
                        <SubjectIcon
                          name={subject?.name ?? event.title}
                          color={subject?.color ?? 7}
                          className={cn(absent && 'opacity-50')}
                        />
                      ) : (
                        <span
                          aria-hidden
                          className={cn('grid size-10 shrink-0 place-items-center rounded-md', look.fill, look.ink)}
                        >
                          <KindIcon kind={event.kind} className="size-5" />
                        </span>
                      )}
                      <span className={cn('min-w-0 flex-1', absent && 'opacity-75')}>
                        {/* Two lines before clipping: long subject names ("Yrkesfaglig fordypning") stay readable. */}
                        <span
                          className={cn(
                            'line-clamp-2 min-w-0 font-semibold break-words text-ink',
                            absent && 'line-through',
                          )}
                        >
                          {subject?.name ?? event.title}
                        </span>
                        <span className="block text-small font-medium text-ink-2 nums">
                          {event.allDay ? 'Hele dagen' : formatTimeRange(event.start, event.end)}
                        </span>
                        {meta ? <span className="block truncate text-small text-ink-2">{meta}</span> : null}
                      </span>
                      {absent ? (
                        <Badge tone="danger" icon={<UserX />}>
                          Fravær
                        </Badge>
                      ) : event.kind !== 'class' ? (
                        <Badge tone={KIND_TONE[event.kind]}>{KIND_LABEL[event.kind]}</Badge>
                      ) : null}
                      <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-3" />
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
