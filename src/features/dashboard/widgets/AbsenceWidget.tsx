import type { WidgetSize } from '@shared/types';
import { UserX } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { cn, railClass, Stat, StatusText } from '@/components/ui';
import { ABSENCE_LIMIT_PERCENT, buildSeedAbsence } from '@/data/seed/school';
import { useAbsenceDocsStore } from '@/features/assessments/absenceDocsStore';
import { describeAbsence } from '@/lib/absence';
import { toISODate } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useMessagesStore } from '@/stores/messages';
import { useSubjectMap, useTimetableStore } from '@/stores/timetable';
import { formatPercent, summariseAbsence, type AbsenceSummary } from '../logic/absence';
import { PanelLink, WidgetPanel } from './WidgetPanel';

const LARGE_ROWS = 4;

function useAbsenceSummary(now: Date): AbsenceSummary {
  const today = toISODate(now);
  const absences = useMessagesStore((s) => s.absences);
  const events = useTimetableStore((s) => s.events);
  const docs = useAbsenceDocsStore((s) => s.items);
  // The demo totals only change when the day does.
  const base = useMemo(() => buildSeedAbsence(new Date(`${today}T12:00`)), [today]);
  const documented = useMemo(() => {
    const map = new Map<string, number>();
    for (const doc of docs) map.set(doc.subjectId, (map.get(doc.subjectId) ?? 0) + doc.lessons);
    return map;
  }, [docs]);
  return useMemo(
    () => summariseAbsence(base, absences, events, new Date(`${today}T12:00`), documented),
    [base, absences, events, today, documented],
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Small: the total share of absence, and a warning when a subject nears the 10 % limit.
 * Large: totals plus the subjects with most absence, each with a bar against the limit.
 * Demo totals for the year plus what the student has reported in the app.
 */
export function AbsenceWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const summary = useAbsenceSummary(now);
  const subjects = useSubjectMap();
  const events = useTimetableStore((s) => s.events);
  const today = toISODate(now);
  const near = summary.nearLimit;
  const nearName = near ? (subjects.get(near.subjectId)?.name ?? 'Et fag') : null;

  const warning =
    near && nearName ? (
      <StatusText
        tone={near.percent >= ABSENCE_LIMIT_PERCENT ? 'danger' : 'warning'}
        emphasis={size === 'large'}
        className={size === 'small' ? 'mt-3' : undefined}
      >
        {near.percent >= ABSENCE_LIMIT_PERCENT
          ? `${nearName}: ${formatPercent(near.percent)}. Du er over grensen på ${ABSENCE_LIMIT_PERCENT} %.`
          : `${nearName}: ${formatPercent(near.percent)}. Grensen er ${ABSENCE_LIMIT_PERCENT} %.`}
      </StatusText>
    ) : null;

  const counts = `${plural(summary.days, 'dag', 'dager')} · ${plural(summary.lessons, 'time', 'timer')}`;

  if (size === 'small') {
    return (
      <WidgetPanel title="Fravær" meta="I år" to="/vurderinger?vis=fravaer">
        <p className="nums text-title leading-tight font-bold tracking-tight">{formatPercent(summary.percent)}</p>
        <p className="mt-1 text-small text-ink-2 nums">{counts}</p>
        {warning}
      </WidgetPanel>
    );
  }

  const next = summary.upcoming[0];
  return (
    <WidgetPanel
      title="Fravær"
      meta="Dette skoleåret"
      action={
        <Link
          to="/vurderinger?vis=fravaer"
          className="text-small font-semibold text-primary hover:underline underline-offset-2"
        >
          Se oversikt
        </Link>
      }
      footer={<PanelLink to={`/meldinger?fravaer=${today}`}>Meld fravær</PanelLink>}
    >
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Stat label="Totalt" value={formatPercent(summary.percent)} />
        <Stat label="Hele dager" value={summary.days} size="sm" className="self-end" />
        <Stat label="Timer" value={summary.lessons} size="sm" className="self-end" />
      </div>

      {warning ? <div className="mt-4">{warning}</div> : null}

      {summary.subjects.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-3" aria-label="Fravær per fag">
          {summary.subjects.slice(0, LARGE_ROWS).map((line) => {
            const subject = subjects.get(line.subjectId);
            const share = Math.min(1, line.percent / ABSENCE_LIMIT_PERCENT);
            const over = line.percent >= ABSENCE_LIMIT_PERCENT;
            const warn = !over && line.percent >= ABSENCE_LIMIT_PERCENT - 2;
            return (
              <li key={line.subjectId}>
                <div className="flex items-baseline justify-between gap-3 text-small">
                  <span className="truncate font-semibold text-ink">{subject?.name ?? 'Ukjent fag'}</span>
                  <span className="nums shrink-0 text-ink-2">
                    {formatPercent(line.percent)}
                    <span className="sr-only"> av grensen på {ABSENCE_LIMIT_PERCENT} %</span>
                  </span>
                </div>
                {/* The bar is the share of the limit used; its end is the 10 % line. */}
                <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={cn(
                      'h-full origin-left rounded-full',
                      over ? 'bg-danger' : warn ? 'bg-accent' : railClass(subject?.color ?? 'neutral'),
                    )}
                    style={{ transform: `scaleX(${share})` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <p className="mt-3 text-caption text-ink-2">
        Stolpene viser hvor nær du er grensen på {ABSENCE_LIMIT_PERCENT} % i hvert fag.
      </p>

      {next ? (
        <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-small text-ink-2">
          <UserX aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          <span>
            Meldt fravær: {describeAbsence({ ...next, dates: next.dates.filter((d) => d >= today) }, events)}
          </span>
        </p>
      ) : null}
    </WidgetPanel>
  );
}
