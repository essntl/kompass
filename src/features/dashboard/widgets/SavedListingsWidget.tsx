import type { WidgetSize } from '@shared/types';
import { Check, Clock, HardHat } from 'lucide-react';
import { useMemo } from 'react';
import { ButtonLink, ListRow, RowList, StatusText } from '@/components/ui';
import { formatDaysUntil, toISODate } from '@/lib/date';
import { useNow } from '@/lib/timetable';
import { useApprenticeshipStore } from '@/stores/apprenticeships';
import { URGENT_DEADLINE_DAYS } from '../logic/reminders';
import { savedListingRows, type SavedListingRow } from '../logic/widgets';
import { BigLine, PanelLink, WidgetPanel } from './WidgetPanel';

const LARGE_ROWS = 4;

function useSavedRows(now: Date): SavedListingRow[] {
  const listings = useApprenticeshipStore((s) => s.listings);
  const savedIds = useApprenticeshipStore((s) => s.savedIds);
  const applications = useApprenticeshipStore((s) => s.applications);
  const today = toISODate(now);
  return useMemo(
    () => savedListingRows(listings, savedIds, applications, new Date(`${today}T12:00`)),
    [listings, savedIds, applications, today],
  );
}

function Deadline({ row, now }: { row: SavedListingRow; now: Date }) {
  if (row.applied) {
    return (
      <StatusText tone="success" icon={<Check />}>
        Søkt
      </StatusText>
    );
  }
  const label = formatDaysUntil(row.listing.deadline, now);
  if (row.daysLeft <= URGENT_DEADLINE_DAYS) {
    return (
      <StatusText tone="warning" icon={<Clock />}>
        <span className="sr-only">Frist </span>
        {label}
      </StatusText>
    );
  }
  return <span>{label}</span>;
}

/** Saved apprenticeship listings. Small: the nearest deadline. Large: plain rows, by deadline. */
export function SavedListingsWidget({ size }: { size: WidgetSize }) {
  const now = useNow(60_000);
  const rows = useSavedRows(now);

  if (rows.length === 0) {
    return (
      <WidgetPanel title="Lærlingplasser">
        <div className="flex flex-col items-start gap-3">
          <p className="flex items-start gap-2 text-small text-ink-2">
            <HardHat aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
            Lagre plasser du liker, så ser du fristene her.
          </p>
          <ButtonLink to="/laerlingplass" variant="secondary" size="sm">
            Finn lærlingplass
          </ButtonLink>
        </div>
      </WidgetPanel>
    );
  }

  if (size === 'small') {
    const first = rows.find((r) => !r.applied) ?? rows[0]!;
    const urgent = !first.applied && first.daysLeft <= URGENT_DEADLINE_DAYS;
    return (
      <WidgetPanel title="Lærlingplasser" to={`/laerlingplass/${first.listing.id}`}>
        <BigLine
          value={first.applied ? 'Søkt' : formatDaysUntil(first.listing.deadline, now)}
          tone={urgent ? 'warning' : 'default'}
          detail={
            <>
              <p className="truncate font-semibold text-ink">{first.listing.company}</p>
              <p className="truncate">{first.applied ? first.listing.trade : `Søknadsfrist · ${first.listing.trade}`}</p>
            </>
          }
        />
      </WidgetPanel>
    );
  }

  return (
    <WidgetPanel
      title="Lærlingplasser"
      meta={<span className="nums">{rows.length} lagret</span>}
      padding="none"
      footer={<PanelLink to="/laerlingplass">Se alle lærlingplasser</PanelLink>}
    >
      <RowList className="border-t border-line">
        {rows.slice(0, LARGE_ROWS).map((row) => (
          <ListRow
            key={row.listing.id}
            to={`/laerlingplass/${row.listing.id}`}
            title={row.listing.company}
            subtitle={`${row.listing.trade} · ${row.listing.location}`}
            chevron={false}
            trailing={<Deadline row={row} now={now} />}
          />
        ))}
      </RowList>
    </WidgetPanel>
  );
}
