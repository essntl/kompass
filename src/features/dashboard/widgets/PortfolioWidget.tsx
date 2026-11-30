import type { WidgetSize } from '@shared/types';
import { Images, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, ButtonLink } from '@/components/ui';
import { EntryFormSheet } from '@/features/portfolio/components/EntryFormSheet';
import { EntryPhoto } from '@/features/portfolio/components/EntryPhoto';
import { formatDayShort } from '@/lib/date';
import { usePortfolioStore } from '@/stores/portfolio';
import { useSubjectMap } from '@/stores/timetable';
import { latestEntry } from '../logic/widgets';
import { WidgetPanel } from './WidgetPanel';

/**
 * The latest portfolio entry and "Legg til", which opens the portfolio's own entry form
 * right here. After saving, the student lands on the new entry.
 */
export function PortfolioWidget({ size }: { size: WidgetSize }) {
  const entries = usePortfolioStore((s) => s.entries);
  const subjects = useSubjectMap();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const latest = latestEntry(entries);
  const subject = latest?.subjectId ? subjects.get(latest.subjectId) : undefined;

  const add = (
    <Button
      variant={latest ? 'secondary' : 'primary'}
      size="sm"
      icon={<Plus />}
      onClick={() => setAdding(true)}
      className="relative z-10"
    >
      Legg til
    </Button>
  );

  const sheet = (
    <EntryFormSheet open={adding} onOpenChange={setAdding} onSaved={(entry) => navigate(`/portefolje/${entry.id}`)} />
  );

  if (!latest) {
    return (
      <WidgetPanel title="Portefølje">
        <p className="flex items-start gap-2 text-small text-ink-2">
          <Images aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />
          Ta bilde av det du lager, så kan du vise det fram senere.
        </p>
        <div className="mt-3">{add}</div>
        {sheet}
      </WidgetPanel>
    );
  }

  if (size === 'small') {
    return (
      <WidgetPanel title="Portefølje" to={`/portefolje/${latest.id}`}>
        <EntryPhoto photo={latest.photo} alt="" subject={subject} size="sm" shape="thumb" className="rounded-md" />
        <p className="mt-2 line-clamp-2 font-semibold">{latest.title}</p>
        <p className="text-small text-ink-2 nums">{formatDayShort(latest.date)}</p>
        <div className="mt-3">{add}</div>
        {sheet}
      </WidgetPanel>
    );
  }

  return (
    <WidgetPanel
      title="Portefølje"
      meta={<span className="nums">{entries.length} oppføringer</span>}
      footer={
        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <ButtonLink to="/portefolje" variant="ghost" size="sm">
            Se alle
          </ButtonLink>
          {add}
        </div>
      }
    >
      <Link
        to={`/portefolje/${latest.id}`}
        className="-m-2 flex gap-4 rounded-md p-2 transition-[background-color] duration-150 hover:bg-surface-hover"
      >
        <EntryPhoto
          photo={latest.photo}
          alt=""
          subject={subject}
          size="sm"
          shape="thumb"
          className="w-28 shrink-0 rounded-md desktop:w-36"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-caption font-semibold text-ink-2">Siste oppføring</span>
          <span className="line-clamp-2 font-semibold text-ink">{latest.title}</span>
          <span className="block text-small text-ink-2 nums">
            {[subject?.name, formatDayShort(latest.date)].filter(Boolean).join(' · ')}
          </span>
          {latest.note ? <span className="mt-1 line-clamp-2 text-small text-ink-2">{latest.note}</span> : null}
        </span>
      </Link>
      {sheet}
    </WidgetPanel>
  );
}
