import type { CalendarEvent, Subject, Teacher } from '@shared/types';
import { CalendarPlus, MapPin, StickyNote } from 'lucide-react';
import { useId } from 'react';
import { ButtonLink, Card, cn, CompassRose, EmptyState, SubjectIcon } from '@/components/ui';
import {
  daysUntil,
  formatCountdown,
  formatDuration,
  formatTime,
  formatTimeRange,
  minutesBetween,
  relativeDay,
  toDate,
} from '@/lib/date';
import { useSubjectMap } from '@/stores/timetable';
import { useMessagesStore } from '@/stores/messages';
import { classProgress, noteWithoutTeacher, type NextClassState } from '../logic/schedule';

export interface NextClassCardProps {
  state: NextClassState;
  now: Date;
  /** True when the timetable has no classes at all (not just none ahead). */
  timetableEmpty: boolean;
}

/**
 * The hero of the dashboard: the class that is going on now, or the next one, with a live
 * countdown. Laid out as label → big line → subject → details in every state, so the card
 * keeps its shape when a class starts or ends.
 */
export function NextClassCard({ state, now, timetableEmpty }: NextClassCardProps) {
  const subjects = useSubjectMap();
  const teachers = useMessagesStore((s) => s.teachers);
  const labelId = useId();

  if (state.kind === 'none') {
    return (
      <Card>
        <EmptyState
          size="compact"
          icon={<CalendarPlus />}
          title={timetableEmpty ? 'Ingen timeplan ennå' : 'Ingen flere timer'}
          description={
            timetableEmpty
              ? 'Legg inn timeplanen din, så ser du neste time her.'
              : 'Vi fant ingen timer de neste ukene. Sjekk timeplanen.'
          }
          action={
            <ButtonLink to="/timeplan" variant="soft">
              Åpne timeplanen
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const { event } = state;
  const ongoing = state.kind === 'ongoing';
  const subject = event.subjectId ? subjects.get(event.subjectId) : undefined;

  return (
    <Card
      as="section"
      tone="primary"
      padding="lg"
      aria-labelledby={labelId}
      className="relative isolate overflow-hidden"
    >
      {/* The identity motif: large and faint in the corner, behind everything. */}
      <CompassRose className="absolute -top-14 -right-14 -z-10 size-52 text-hero-ink opacity-12" />

      <p id={labelId} className="flex items-center gap-2 text-small font-semibold">
        {/* Sun yellow is the "now" signal; the label says it in words too. */}
        <span
          aria-hidden
          className={cn('size-2 shrink-0 rounded-full', ongoing ? 'bg-accent' : 'bg-hero-ink/50')}
        />
        <span className="opacity-90">{ongoing ? 'Pågår nå' : 'Neste time'}</span>
      </p>

      <p
        className={cn(
          'mt-1.5 font-display font-bold tracking-tight',
          // "om 12 min" gets the hero size; "på torsdag 08:15" is longer and steps down.
          ongoing || daysUntil(event.start, now) === 0
            ? 'text-hero'
            : 'text-display',
        )}
      >
        {ongoing ? <Remaining event={event} now={now} /> : <Countdown event={event} now={now} />}
      </p>

      {ongoing ? <ProgressBar event={event} now={now} /> : null}

      <SubjectBlock event={event} subject={subject} teachers={teachers} />

      {ongoing ? <AfterThis next={state.next} subjects={subjects} /> : null}
    </Card>
  );
}

// ---------------------------------------------------------------- parts

function Countdown({ event, now }: { event: CalendarEvent; now: Date }) {
  const start = toDate(event.start);
  // Today: "om 12 min". Another day: "i morgen 08:15", "på torsdag 08:15".
  if (daysUntil(start, now) === 0) {
    return <time dateTime={event.start}>{formatCountdown(start.getTime() - now.getTime())}</time>;
  }
  return (
    <time dateTime={event.start}>
      {relativeDay(start, now)} {formatTime(start)}
    </time>
  );
}

function Remaining({ event, now }: { event: CalendarEvent; now: Date }) {
  const left = Math.max(1, minutesBetween(now, event.end));
  return <span>{formatDuration(left)} igjen</span>;
}

function ProgressBar({ event, now }: { event: CalendarEvent; now: Date }) {
  const progress = classProgress(event, now);
  const percent = Math.round(progress * 100);
  return (
    <div
      role="progressbar"
      aria-label="Hvor langt timen har kommet"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent} prosent`}
      className="mt-3 h-2 overflow-hidden rounded-full bg-hero-ink/20"
    >
      {/* scaleX instead of width: the bar grows on the compositor, nothing reflows.
          Yellow: the needle tip, "where you are now". */}
      <div
        className="h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * The subject with its face (§12 rule 3), then time, room and teacher. On a quiet inset so
 * the subject reads as one unit under the big number.
 */
function SubjectBlock({
  event,
  subject,
  teachers,
}: {
  event: CalendarEvent;
  subject: Subject | undefined;
  teachers: Teacher[];
}) {
  const name = subject?.name ?? event.title;
  const teacher = event.teacherId ? teachers.find((t) => t.id === event.teacherId) : undefined;
  const meta = [event.room, teacher?.name].filter(Boolean).join(' · ');
  // Imported notes often repeat the teacher ("Lærer: …"); the line above already names them.
  const note = noteWithoutTeacher(event.note, teacher?.name);
  return (
    <div className="mt-4 rounded-lg bg-hero-ink/10 p-3">
      <div className="flex items-center gap-3">
        <SubjectIcon name={name} color={subject?.color ?? 7} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-heading leading-snug font-semibold wrap-break-word">{name}</p>
          <p className="text-small opacity-90">
            <time className="font-semibold nums" dateTime={event.start}>
              {formatTimeRange(event.start, event.end)}
            </time>
            {meta ? <span> · {meta}</span> : null}
          </p>
        </div>
      </div>
      {event.location || note ? (
        <div className="mt-3 flex flex-col gap-1.5 text-small">
          {event.location ? (
            <p className="flex items-start gap-1.5 opacity-90">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="sr-only">Ikke på skolen: </span>
                {event.location.label}
              </span>
            </p>
          ) : null}
          {note ? (
            <p className="flex items-start gap-1.5 opacity-90">
              <StickyNote aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span className="whitespace-pre-line">{note}</span>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function AfterThis({ next, subjects }: { next: CalendarEvent | null; subjects: Map<string, Subject> }) {
  const subject = next?.subjectId ? subjects.get(next.subjectId) : undefined;
  return (
    <p className="mt-3 px-1 text-small">
      {next ? (
        <>
          <span className="opacity-85">Etterpå: </span>
          <span className="font-semibold">{subject?.name ?? next.title}</span>
          <span className="opacity-85">
            {' '}
            kl. <time dateTime={next.start}>{formatTime(next.start)}</time>
            {next.room ? ` · ${next.room}` : next.location ? ` · ${next.location.label}` : ''}
          </span>
        </>
      ) : (
        <span className="opacity-85">Dette er siste time i dag.</span>
      )}
    </p>
  );
}
