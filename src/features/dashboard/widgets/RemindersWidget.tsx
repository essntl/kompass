import type { Reminder, WidgetSize } from '@shared/types';
import { ChevronDown, CircleCheck } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { cn, Collapse, Sheet, useIsDesktop } from '@/components/ui';
import { useNow } from '@/lib/timetable';
import { ReminderRow } from '../components/ReminderRow';
import { rankReminders } from '../logic/reminders';
import { useReminders } from '../useReminders';
import { WidgetPanel } from './WidgetPanel';

/** How many reminders the large widget shows before "Vis flere". */
export const VISIBLE_REMINDERS = 3;

/**
 * Small: the single most urgent reminder, with the rest one tap away in a sheet (the
 * calm default). Large: the three most urgent, the rest behind "Vis N til".
 */
export function RemindersWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const reminders = useReminders(now);
  const minute = Math.floor(now.getTime() / 60_000);
  const ranked = useMemo(() => rankReminders(reminders, new Date(minute * 60_000)), [reminders, minute]);

  const meta =
    ranked.length > 0 ? (
      <span className="nums font-semibold">
        <span className="sr-only">Antall: </span>
        {ranked.length}
      </span>
    ) : null;

  if (ranked.length === 0) {
    return (
      <WidgetPanel title="Påminnelser">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          Alt er i rute. Ingen nye meldinger, prøver eller frister akkurat nå.
        </p>
      </WidgetPanel>
    );
  }

  return size === 'small' ? (
    <SmallReminders ranked={ranked} now={now} meta={meta} />
  ) : (
    <LargeReminders ranked={ranked} now={now} meta={meta} />
  );
}

interface ListProps {
  ranked: Reminder[];
  now: Date;
  meta: React.ReactNode;
}

const moreButton = cn(
  'flex min-h-12 w-full items-center justify-center gap-1.5 px-4',
  'text-small font-semibold text-primary',
  'transition-[background-color] duration-150 hover:bg-surface-hover active:bg-surface-2',
  'focus-visible:-outline-offset-2',
);

function SmallReminders({ ranked, now, meta }: ListProps) {
  const [open, setOpen] = useState(false);
  const narrow = !useIsDesktop();
  const first = ranked[0]!;
  const rest = ranked.length - 1;

  return (
    <WidgetPanel
      title="Påminnelser"
      meta={meta}
      padding="none"
      footer={
        rest > 0 ? (
          <button type="button" className={moreButton} onClick={() => setOpen(true)} aria-haspopup="dialog">
            Se alle {ranked.length}
          </button>
        ) : undefined
      }
    >
      {/* Half a phone screen is narrow: the text gets all of it. */}
      <ReminderRow reminder={first} now={now} detailLines={2} compact={narrow} />
      <Sheet open={open} onOpenChange={setOpen} title="Påminnelser" description="Det viktigste først." flush>
        <ul className="divide-y divide-line">
          {ranked.map((reminder) => (
            <li key={reminder.id}>
              <ReminderRow reminder={reminder} now={now} onNavigate={() => setOpen(false)} />
            </li>
          ))}
        </ul>
      </Sheet>
    </WidgetPanel>
  );
}

function LargeReminders({ ranked, now, meta }: ListProps) {
  const [expanded, setExpanded] = useState(false);
  const moreId = useId();
  const first = ranked.slice(0, VISIBLE_REMINDERS);
  const rest = ranked.slice(VISIBLE_REMINDERS);

  return (
    <WidgetPanel
      title="Påminnelser"
      meta={meta}
      padding="none"
      footer={
        rest.length > 0 ? (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={moreId}
            onClick={() => setExpanded((open) => !open)}
            className={moreButton}
          >
            {expanded ? 'Vis færre' : `Vis ${rest.length} til`}
            <ChevronDown
              aria-hidden
              className={cn('motion-move size-4 transition-transform duration-200 ease-out', expanded && 'rotate-180')}
            />
          </button>
        ) : undefined
      }
    >
      <ul className="divide-y divide-line">
        {first.map((reminder) => (
          <li key={reminder.id}>
            <ReminderRow reminder={reminder} now={now} />
          </li>
        ))}
      </ul>
      {rest.length > 0 ? (
        <Collapse open={expanded} id={moreId}>
          <ul className="divide-y divide-line border-t border-line">
            {rest.map((reminder) => (
              <li key={reminder.id}>
                <ReminderRow reminder={reminder} now={now} />
              </li>
            ))}
          </ul>
        </Collapse>
      ) : null}
    </WidgetPanel>
  );
}
