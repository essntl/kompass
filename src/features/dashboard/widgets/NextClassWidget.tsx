import type { WidgetSize } from '@shared/types';
import { CalendarPlus } from 'lucide-react';
import { cn, SubjectRail } from '@/components/ui';
import { daysUntil, formatTimeRange } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useSubjectMap } from '@/stores/timetable';
import { Countdown, NextClassCard, Remaining } from '../components/NextClassCard';
import type { NextClassState } from '../logic/schedule';
import { useSchedule } from '../useSchedule';
import { WidgetPanel } from './WidgetPanel';

/** Ticks often enough for "om 12 min" to stay right without re-rendering every second. */
const CLOCK_MS = 15_000;

/** Large: the hero card with countdown, subject, room and teacher. Small: countdown and subject. */
export function NextClassWidget({ size }: { size: WidgetSize }) {
  const now = useNow(CLOCK_MS);
  const schedule = useSchedule(now);
  if (size === 'large') {
    return <NextClassCard state={schedule.next} now={now} timetableEmpty={schedule.timetableEmpty} className="h-full" />;
  }
  return <SmallNextClass next={schedule.next} now={now} />;
}

function SmallNextClass({ next, now }: { next: NextClassState; now: Date }) {
  const subjects = useSubjectMap();

  if (next.kind === 'none') {
    return (
      <WidgetPanel title="Neste time" to="/timeplan">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <CalendarPlus aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          Ingen timer de neste ukene.
        </p>
      </WidgetPanel>
    );
  }

  const { event } = next;
  const ongoing = next.kind === 'ongoing';
  const subject = event.subjectId ? subjects.get(event.subjectId) : undefined;
  const today = ongoing || daysUntil(event.start, now) === 0;

  return (
    <WidgetPanel title={ongoing ? 'Pågår nå' : 'Neste time'} to={`/timeplan?dato=${event.start.slice(0, 10)}`}>
      <p
        className={cn(
          'nums font-bold tracking-tight wrap-break-word',
          today ? 'text-title' : 'text-heading',
          ongoing ? 'text-primary' : 'text-ink',
        )}
      >
        {ongoing ? <Remaining event={event} now={now} /> : <Countdown event={event} now={now} />}
      </p>
      <div className="mt-3 flex gap-2.5">
        <SubjectRail color={subject?.color ?? 7} />
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold wrap-break-word">{subject?.name ?? event.title}</p>
          <p className="truncate text-small text-ink-2">
            <time className="nums" dateTime={event.start}>
              {formatTimeRange(event.start, event.end)}
            </time>
            {event.room ? ` · ${event.room}` : event.location ? ` · ${event.location.label}` : ''}
          </p>
        </div>
      </div>
    </WidgetPanel>
  );
}
