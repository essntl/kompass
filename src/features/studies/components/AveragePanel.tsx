import { CalendarClock, CircleCheck, CircleDashed, CircleMinus, Info, Undo2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Button, Panel, Slider, Stat, Switch, cn } from '@/components/ui';
import { useStudiesStore } from '@/stores/studies';
import type { StatusCounts } from '../logic/list';
import { formatGrade, MAX_AVERAGE, MIN_AVERAGE } from '../logic/status';
import type { AverageState } from '../useStudies';
import { ManualAverageForm } from './ManualAverageForm';
import { statusTextClass } from './StudyStatusText';

/** One plain line about the scale (shown under the average). */
export const SCALE_NOTE =
  'Snitt og grenser er på karakterskalaen 1–6. Ekte opptak til fagskole og høyere utdanning regner om til poeng.';

const MARKS = [1, 2, 3, 4, 5, 6].map((value) => ({ value, label: String(value) }));

export interface AveragePanelProps {
  average: AverageState;
  programme: string;
  counts: StatusCounts;
  className?: string;
}

/**
 * "Ditt snitt" and "Hva om?": the one big number of the page, where it comes from, how the
 * list splits up, and the what-if controls with an obvious way back.
 */
export function AveragePanel({ average, programme, counts, className }: AveragePanelProps) {
  const whatIfPabygg = useStudiesStore((s) => s.whatIfPabygg);
  const setWhatIfAverage = useStudiesStore((s) => s.setWhatIfAverage);
  const setWhatIfPabygg = useStudiesStore((s) => s.setWhatIfPabygg);
  const setPreferManual = useStudiesStore((s) => s.setPreferManual);
  const [editing, setEditing] = useState(false);
  const whatIfHeading = useId();

  const { own, effective, isWhatIf, gradedCount } = average;
  const hasGrades = average.graded !== null;
  const showForm = own.source === 'none' || editing;

  const sourceLine =
    own.source === 'grades'
      ? `Fra ${gradedCount} vurderinger, ikke en offisiell karakter.`
      : own.source === 'manual'
        ? 'Skrevet inn av deg.'
        : 'Ingen karakterer ennå. Skriv inn snittet ditt.';

  return (
    <Panel title="Ditt utgangspunkt" className={className}>
      <div className="flex flex-col gap-4">
        <p className="flex flex-wrap items-baseline gap-x-2 text-small text-ink-2">
          <span className="font-semibold text-ink">{programme}</span>
          <Link
            to="/innstillinger"
            className="hit-44 rounded-sm font-medium text-primary underline-offset-4 hover:underline"
            aria-label="Endre utdanningsprogram i innstillinger"
          >
            Endre
          </Link>
        </p>
        <div className="flex items-end justify-between gap-4">
          <Stat
            size="lg"
            label={isWhatIf ? 'Hva om-snitt' : 'Ditt snitt'}
            value={effective === null ? '–' : formatGrade(effective)}
            tone={isWhatIf ? 'primary' : 'default'}
            hint={isWhatIf && own.value !== null ? `Ditt snitt er ${formatGrade(own.value)}` : sourceLine}
          />
          <StatusCountList counts={counts} />
        </div>

        {showForm ? (
          <div className="flex flex-col gap-2">
            <ManualAverageForm onDone={() => setEditing(false)} />
            {hasGrades ? (
              <Button
                variant="secondary"
                size="sm"
                className="self-start"
                onClick={() => {
                  setPreferManual(false);
                  setEditing(false);
                }}
              >
                Bruk snittet fra Vurderinger
              </Button>
            ) : null}
          </div>
        ) : !isWhatIf ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              {own.source === 'manual' ? 'Endre snittet' : 'Skriv inn snittet selv'}
            </Button>
            {own.source === 'manual' && hasGrades ? (
              <Button variant="secondary" size="sm" onClick={() => setPreferManual(false)}>
                Bruk snittet fra Vurderinger
              </Button>
            ) : null}
          </div>
        ) : null}

        <p className="flex items-start gap-2 text-small text-ink-2">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {SCALE_NOTE}
        </p>

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <div className="flex min-h-9 items-center justify-between gap-3">
            <h3 id={whatIfHeading} className="text-body font-bold tracking-tight text-ink">
              Hva om?
            </h3>
            {isWhatIf || whatIfPabygg ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<Undo2 />}
                onClick={() => {
                  setWhatIfAverage(null);
                  setWhatIfPabygg(false);
                }}
              >
                {own.value === null ? 'Nullstill' : 'Tilbake til ditt snitt'}
              </Button>
            ) : null}
          </div>
          <div>
            <p className="mb-1 text-small text-ink-2">Dra for å prøve et annet snitt.</p>
            <Slider
              aria-labelledby={whatIfHeading}
              value={effective ?? 4}
              min={MIN_AVERAGE}
              max={MAX_AVERAGE}
              step={0.1}
              marks={MARKS}
              formatValue={(v) => `Snitt ${formatGrade(v)}`}
              onValueChange={(v) => setWhatIfAverage(v)}
            />
          </div>
          <Switch
            label="Hva om jeg tar påbygg?"
            description="Da får du generell studiekompetanse og kan søke flere studier."
            checked={whatIfPabygg}
            onCheckedChange={setWhatIfPabygg}
          />
        </div>
      </div>
    </Panel>
  );
}

/** "12 innenfor, 3 nært, 8 utenfor, 9 senere" as small lines with icons. Announced on change. */
function StatusCountList({ counts }: { counts: StatusCounts }) {
  const rows = [
    { key: 'innenfor', label: 'innenfor', value: counts.innenfor, icon: <CircleCheck /> },
    { key: 'naert', label: 'nært', value: counts.naert, icon: <CircleDashed /> },
    { key: 'utenfor', label: 'utenfor', value: counts.utenfor, icon: <CircleMinus /> },
    { key: 'senere', label: 'senere', value: counts.senere, icon: <CalendarClock /> },
  ] as const;
  return (
    <ul aria-live="polite" aria-label="Fordeling" className="flex shrink-0 flex-col gap-0.5 pb-1 text-small">
      {rows.filter((row) => row.key !== 'senere' || row.value > 0).map((row) => (
        <li key={row.key} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('inline-flex [&_svg]:size-4', statusTextClass(row.key))}>
            {row.icon}
          </span>
          <span className="nums font-bold text-ink">{row.value}</span>
          <span className="text-ink-2">{row.label}</span>
        </li>
      ))}
    </ul>
  );
}
