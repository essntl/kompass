import type { WidgetSize } from '@shared/types';
import { CalendarPlus, Check } from 'lucide-react';
import { Stat, StatusText } from '@/components/ui';
import { formatTime } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { TodayClasses, headingFor } from '../components/TodayClasses';
import { dayIsOver, type DayOverview } from '../logic/schedule';
import { useSchedule } from '../useSchedule';
import { WidgetPanel } from './WidgetPanel';

/** Large: the day as a timetable. Small: when the day starts or ends. */
export function TodayWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const { overview } = useSchedule(now);
  if (size === 'large') return <TodayClasses overview={overview} now={now} className="h-full" />;
  return (
    <WidgetPanel title={headingFor(overview, now)} to={overview ? `/timeplan?dato=${overview.date}` : '/timeplan'}>
      <SmallBody overview={overview} now={now} />
    </WidgetPanel>
  );
}

const lessons = (n: number) => `${n} ${n === 1 ? 'time' : 'timer'}`;

function SmallBody({ overview, now }: { overview: DayOverview | null; now: Date }) {
  if (!overview) {
    return (
      <p className="flex items-start gap-2 text-small text-ink-2">
        <CalendarPlus aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
        Ingen timer de neste ukene.
      </p>
    );
  }

  const attended = overview.classes.filter((c) => !c.absent);
  const first = attended[0]?.event;
  const last = attended[attended.length - 1]?.event;

  if (!first || !last) {
    return <p className="text-small text-ink-2">Du har meldt fravær fra alle timene.</p>;
  }

  if (overview.isToday && dayIsOver(overview)) {
    return (
      <StatusText tone="success" icon={<Check />} className="text-body font-semibold">
        Ferdig for i dag
      </StatusText>
    );
  }

  if (overview.isToday && first.start <= `${overview.date}T${formatTime(now)}`) {
    const left = attended.filter((c) => c.status !== 'done').length;
    return <Stat label="Ferdig kl." value={formatTime(last.end)} hint={`${lessons(left)} igjen`} />;
  }

  return (
    <Stat
      label="Første time"
      value={formatTime(first.start)}
      hint={`${lessons(attended.length)}, ferdig ${formatTime(last.end)}`}
    />
  );
}
