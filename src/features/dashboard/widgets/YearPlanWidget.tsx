import type { WidgetSize } from '@shared/types';
import { useMemo } from 'react';
import { ListRow, RowList, type RailColor } from '@/components/ui';
import { buildSchoolYear, type YearPlanItem, type YearPlanKind } from '@/data/seed/school';
import { formatDaysUntil, isoWeek, toISODate } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { formatDateRange } from '../logic/format';
import { currentHoliday, isOngoing, nextHoliday, upcomingPlanItems } from '../logic/widgets';
import { BigLine, WidgetPanel } from './WidgetPanel';

const LARGE_ROWS = 5;

/** Rail colour per kind: breaks green, YFF in the YFF subject colour, exams amber. */
const KIND_STYLE: Record<YearPlanKind, { rail: RailColor; label: string }> = {
  holiday: { rail: 'success', label: 'Ferie' },
  'day-off': { rail: 'success', label: 'Fridag' },
  yff: { rail: 2, label: 'YFF' },
  exam: { rail: 'accent', label: 'Eksamen' },
  term: { rail: 'info', label: 'Vurdering' },
  start: { rail: 'neutral', label: 'Skoleåret' },
  end: { rail: 'neutral', label: 'Skoleåret' },
};

/** Small: the next break (or the one going on). Large: what comes next in the year plan. */
export function YearPlanWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const today = toISODate(now);
  const year = useMemo(() => buildSchoolYear(new Date(`${today}T12:00`)), [today]);

  if (size === 'small') {
    const current = currentHoliday(year, now);
    const next = nextHoliday(year, now);
    return (
      <WidgetPanel title="Årsplan">
        {current ? (
          <BigLine
            value={current.title}
            tone="primary"
            detail={<p className="nums">Til og med {formatDateRange(current.end, current.end)}</p>}
          />
        ) : next ? (
          <BigLine
            value={formatDaysUntil(next.start, now)}
            detail={
              <>
                <p className="font-semibold text-ink">{next.title}</p>
                <p className="nums">{formatDateRange(next.start, next.end)}</p>
              </>
            }
          />
        ) : (
          <BigLine value="Sommerferie" detail={<p>Siste skoledag er {formatDateRange(year.end, year.end)}.</p>} />
        )}
      </WidgetPanel>
    );
  }

  const items = upcomingPlanItems(year, now).slice(0, LARGE_ROWS);
  return (
    <WidgetPanel title="Årsplan" meta={<span className="nums">Uke {isoWeek(now)}</span>} padding="none">
      <RowList className="border-t border-line" aria-label={`Skoleåret ${year.label}`}>
        {items.map((item) => (
          <PlanRow key={item.id} item={item} today={today} now={now} />
        ))}
      </RowList>
    </WidgetPanel>
  );
}

function PlanRow({ item, today, now }: { item: YearPlanItem; today: string; now: Date }) {
  const style = KIND_STYLE[item.kind];
  const ongoing = isOngoing(item, today);
  return (
    <ListRow
      rail={style.rail}
      current={ongoing}
      title={
        <>
          <span className="sr-only">{style.label}: </span>
          {item.title}
        </>
      }
      subtitle={<span className="nums">{formatDateRange(item.start, item.end)}</span>}
      trailing={ongoing ? <span className="font-semibold text-primary">Nå</span> : formatDaysUntil(item.start, now)}
    />
  );
}
