import type { Reminder, ReminderKind } from '@shared/types';
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Clock,
  Hourglass,
  MessageCircle,
  UserX,
} from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge, Card, cn, Collapse, EmptyState, Section } from '@/components/ui';
import { staggerDelay, tween } from '@/lib/motion';
import { isUrgent, reminderWhen } from '../logic/reminders';

/*
 * One tile style for every kind: a 40px rounded square, a soft fill and the icon in the
 * matching ink – the same shape as `SubjectIcon`. The fills follow the calendar's colours
 * (deadline = accent, custom event = info, absence = danger); messages are the brand
 * colour and assessments stay neutral.
 */
const KIND: Record<ReminderKind, { icon: ReactNode; tile: string; label: string }> = {
  message: { icon: <MessageCircle />, tile: 'bg-primary-soft text-primary-soft-ink', label: 'Melding' },
  deadline: { icon: <Hourglass />, tile: 'bg-accent-soft text-accent-soft-ink', label: 'Frist' },
  event: { icon: <CalendarDays />, tile: 'bg-info-soft text-info-soft-ink', label: 'Avtale' },
  absence: { icon: <UserX />, tile: 'bg-danger-soft text-danger-soft-ink', label: 'Fravær' },
  assessment: { icon: <ClipboardCheck />, tile: 'bg-surface-2 text-ink-2', label: 'Vurdering' },
};

/** How many reminders show before "Vis alle": keeps Hjem calm above the fold (§12 rule 6). */
export const VISIBLE_REMINDERS = 3;

/*
 * The section rises with the page wave; its rows follow as a shorter, quieter wave
 * (fade + 4px) so the list reads as one gesture instead of a second entrance.
 */
const listVariants: Variants = {
  hidden: {},
  show: { transition: { delayChildren: (index: number) => 0.06 + staggerDelay(index) } },
};
const rowVariants: Variants = {
  hidden: { opacity: 0, y: 4 },
  show: { opacity: 1, y: 0, transition: tween.base },
};

export interface RemindersSectionProps {
  reminders: Reminder[];
  now: Date;
}

export function RemindersSection({ reminders, now }: RemindersSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const moreId = useId();
  const first = reminders.slice(0, VISIBLE_REMINDERS);
  const rest = reminders.slice(VISIBLE_REMINDERS);

  return (
    <Section
      title="Påminnelser"
      action={
        reminders.length > 0 ? (
          <span className="nums grid h-6 min-w-6 place-items-center rounded-full bg-surface-2 px-2 text-caption font-bold text-ink-2">
            <span className="sr-only">Antall: </span>
            {reminders.length}
          </span>
        ) : null
      }
    >
      {reminders.length === 0 ? (
        <Card>
          <EmptyState
            size="compact"
            icon={<CircleCheck />}
            title="Alt er i rute"
            description="Ingen nye meldinger, prøver, frister eller avtaler å følge med på akkurat nå."
          />
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <motion.ul variants={listVariants} className="divide-y divide-line">
            {first.map((reminder) => (
              <motion.li key={reminder.id} variants={rowVariants}>
                <ReminderRow reminder={reminder} now={now} />
              </motion.li>
            ))}
          </motion.ul>
          {rest.length > 0 ? (
            <>
              <Collapse open={expanded} id={moreId}>
                <ul className="divide-y divide-line border-t border-line">
                  {rest.map((reminder) => (
                    <li key={reminder.id}>
                      <ReminderRow reminder={reminder} now={now} />
                    </li>
                  ))}
                </ul>
              </Collapse>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={moreId}
                onClick={() => setExpanded((open) => !open)}
                className={cn(
                  'flex min-h-12 w-full items-center justify-center gap-1.5 border-t border-line px-4',
                  'text-small font-semibold text-primary-soft-ink',
                  'transition-[background-color] duration-150 hover:bg-surface-hover active:bg-surface-2',
                  'focus-visible:-outline-offset-2',
                )}
              >
                {expanded ? 'Vis færre' : `Vis ${rest.length} til`}
                <ChevronDown
                  aria-hidden
                  className={cn(
                    'motion-move size-4 transition-transform duration-200 ease-out',
                    expanded && 'rotate-180',
                  )}
                />
              </button>
            </>
          ) : null}
        </Card>
      )}
    </Section>
  );
}

function ReminderRow({ reminder, now }: { reminder: Reminder; now: Date }) {
  const kind = KIND[reminder.kind];
  const when = reminderWhen(reminder, now);
  const urgent = isUrgent(reminder, now);

  return (
    <Link
      to={reminder.href}
      className={cn(
        'relative flex min-h-16 items-center gap-3 px-4 py-3 text-left',
        'transition-[background-color] duration-150 ease-out hover:bg-surface-hover active:bg-surface-2',
        'focus-visible:-outline-offset-2',
      )}
    >
      <span
        aria-hidden
        className={cn('grid size-10 shrink-0 place-items-center rounded-md [&_svg]:size-5', kind.tile)}
      >
        {kind.icon}
      </span>
      {/* The time sits under the title, not beside it, so the title gets the row's width
          and wraps to two lines instead of being cut off in the narrow desktop column. */}
      <span className="min-w-0 flex-1">
        <span className="sr-only">{kind.label}: </span>
        <span className="line-clamp-2 font-semibold text-ink">{reminder.title}</span>
        {reminder.detail ? (
          <span className="block truncate text-small text-ink-2">{reminder.detail}</span>
        ) : null}
        {when ? (
          urgent ? (
            <Badge tone="accent" icon={<Clock />} className="mt-1.5">
              <span className="sr-only">Snart: </span>
              {when}
            </Badge>
          ) : (
            <span className="mt-0.5 block text-small text-ink-2 nums">{when}</span>
          )
        ) : null}
      </span>
      <ChevronRight aria-hidden className="-mr-1 size-5 shrink-0 text-ink-3" />
    </Link>
  );
}
