import type { Subject } from '@shared/types';
import {
  CircleAlert,
  CircleCheck,
  FilePlus2,
  Info,
  Trash,
  TriangleAlert,
  UserX,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  IconButton,
  Stagger,
  StaggerItem,
  Stat,
  SubjectRail,
  cn,
  railClass,
  toast,
} from '@/components/ui';
import { ABSENCE_LIMIT_PERCENT } from '@/data/seed/school';
import { formatPercent } from '@/features/dashboard/logic/absence';
import { toISODate } from '@/lib/date';
import {
  DOCUMENTATION_KIND_LABELS,
  useAbsenceDocsStore,
} from '../absenceDocsStore';
import {
  ABSENCE_WARNING_PERCENT,
  type AbsenceOverview,
  type SubjectAbsenceDetail,
} from '../logic/absence';
import { DocumentationSheet } from './DocumentationSheet';

export interface AbsencePanelProps {
  overview: AbsenceOverview;
  now: Date;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The "Fravær" tab on Vurderinger: per-subject absence against the 10 % grade limit,
 * with amber warnings from 8 % and red alerts at 10 % with "Legg til dokumentasjon".
 */
export function AbsencePanel({ overview, now }: AbsencePanelProps) {
  const today = toISODate(now);
  const [target, setTarget] = useState<{ subject: Subject; maxLessons: number } | null>(null);
  const removeDocumentation = useAbsenceDocsStore((s) => s.removeDocumentation);

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Stat label="Udokumentert" value={formatPercent(overview.percent)} />
            <Stat label="Hele dager" value={overview.days} size="sm" className="self-end" />
            <Stat label="Timer" value={overview.undocumentedLessons} size="sm" className="self-end" />
          </div>
          <ButtonLink to={`/meldinger?fravaer=${today}`} variant="soft" size="sm" icon={<UserX />}>
            Meld fravær
          </ButtonLink>
        </div>

        <p className="flex items-start gap-2 text-caption text-ink-2">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-ink-3" />
          <span>
            Over {ABSENCE_LIMIT_PERCENT} % udokumentert fravær i et fag kan gi varsel om ikke vurdert (IV).{' '}
            <Link to="/info/tema/fravaer" className="font-semibold text-primary underline underline-offset-2">
              Les reglene
            </Link>
          </span>
        </p>
      </Card>

      <Stagger as="ul" aria-label="Fravær per fag" className="flex flex-col gap-3">
        {overview.subjects.map((item) => (
          <StaggerItem as="li" key={item.subject.id}>
            <SubjectAbsenceCard
              item={item}
              onDocument={() =>
                setTarget({ subject: item.subject, maxLessons: item.undocumentedLessons })
              }
              onRemoveDoc={(id) => {
                removeDocumentation(id);
                toast('Dokumentasjonen er fjernet');
              }}
            />
          </StaggerItem>
        ))}
      </Stagger>

      <DocumentationSheet
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        subject={target?.subject ?? null}
        maxLessons={target?.maxLessons ?? 1}
      />
    </div>
  );
}

function SubjectAbsenceCard({
  item,
  onDocument,
  onRemoveDoc,
}: {
  item: SubjectAbsenceDetail;
  onDocument: () => void;
  onRemoveDoc: (id: string) => void;
}) {
  const { subject, percent, undocumentedLessons, documentedLessons, heldLessons, lessonsLeft, status, docs } = item;
  const barShare = Math.min(1, percent / ABSENCE_LIMIT_PERCENT);
  const warningMarkLeft = `${(ABSENCE_WARNING_PERCENT / ABSENCE_LIMIT_PERCENT) * 100}%`;

  const railColor = status === 'danger' ? 'danger' : status === 'warning' ? 'accent' : subject.color;
  const barColor =
    status === 'danger'
      ? 'bg-danger'
      : status === 'warning'
        ? 'bg-accent'
        : railClass(subject.color);

  return (
    <Card
      as="section"
      aria-label={`${subject.name}: ${formatPercent(percent)} fravær`}
      className={cn(
        'flex flex-col gap-3',
        status === 'danger' && 'border-danger/45',
        status === 'warning' && 'border-accent/55',
      )}
    >
      <div className="flex items-start gap-3">
        <SubjectRail color={railColor} className="min-h-10" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-body font-bold tracking-tight text-ink">{subject.name}</h3>
            {status === 'danger' ? (
              <Badge tone="danger" icon={<CircleAlert />}>
                {percent > ABSENCE_LIMIT_PERCENT ? `Over ${ABSENCE_LIMIT_PERCENT} %` : 'Grensen nådd'}
              </Badge>
            ) : status === 'warning' ? (
              <Badge tone="accent" icon={<TriangleAlert />}>
                Nær grensen
              </Badge>
            ) : null}
          </div>
          <p className="nums mt-0.5 text-small text-ink-2">
            {plural(undocumentedLessons, 'time', 'timer')} av {heldLessons}
            {documentedLessons > 0 ? ` · ${documentedLessons} dokumentert` : ''}
          </p>
        </div>

        <p
          className={cn(
            'nums shrink-0 text-title leading-tight font-bold tracking-tight',
            status === 'danger'
              ? 'text-danger'
              : status === 'warning'
                ? 'text-accent-soft-ink'
                : 'text-ink',
          )}
        >
          {formatPercent(percent)}
        </p>
      </div>

      {/* Progress bar scaled to the 10 % limit, with a subtle tick at 8 %. */}
      <div className="flex flex-col gap-1">
        <div aria-hidden className="relative h-2 overflow-hidden rounded-full bg-surface-2">
          <div
            className={cn('h-full origin-left rounded-full transition-transform duration-300 ease-out', barColor)}
            style={{ transform: `scaleX(${barShare})` }}
          />
          <span
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-surface/80"
            style={{ left: warningMarkLeft }}
          />
        </div>
        <div className="nums flex justify-between text-caption text-ink-3">
          <span>0 %</span>
          <span>Varsel {ABSENCE_WARNING_PERCENT} %</span>
          <span>Grense {ABSENCE_LIMIT_PERCENT} %</span>
        </div>
      </div>

      {status === 'danger' ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md bg-danger-soft p-3 text-small text-danger-soft-ink"
        >
          <p className="flex items-start gap-2 font-medium">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Du har nådd fraværsgrensen på {ABSENCE_LIMIT_PERCENT} % i {subject.name}. Dokumenter gyldig
              fravær for å beholde vurderingsgrunnlaget.
            </span>
          </p>
          <Button variant="primary" size="sm" icon={<FilePlus2 />} onClick={onDocument} className="self-start">
            Legg til dokumentasjon
          </Button>
        </div>
      ) : null}

      {status === 'warning' ? (
        <div className="flex flex-col gap-2.5 rounded-md bg-accent-soft p-3 text-small text-accent-soft-ink">
          <p className="flex items-start gap-2 font-medium">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>
              Nær grensen på {ABSENCE_LIMIT_PERCENT} %.{' '}
              {lessonsLeft > 0
                ? `Du har bare ${plural(lessonsLeft, 'time', 'timer')} igjen før grensen.`
                : 'Neste udokumenterte time tar deg over grensen.'}
            </span>
          </p>
          <Button variant="secondary" size="sm" icon={<FilePlus2 />} onClick={onDocument} className="self-start">
            Legg til dokumentasjon
          </Button>
        </div>
      ) : null}

      {docs.length > 0 ? (
        <ul className="flex flex-col gap-1.5 border-t border-line pt-2.5" aria-label="Lagt til dokumentasjon">
          {docs.map((doc) => (
            <li key={doc.id} className="flex items-center gap-2 text-small text-ink-2">
              <CircleCheck aria-hidden className="size-4 shrink-0 text-success-soft-ink" />
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium text-ink">{DOCUMENTATION_KIND_LABELS[doc.kind]}</span>
                {' · '}
                {plural(doc.lessons, 'time', 'timer')}
                {doc.note ? ` · ${doc.note}` : ''}
              </span>
              <IconButton
                size="sm"
                label={`Fjern dokumentasjon: ${DOCUMENTATION_KIND_LABELS[doc.kind]}`}
                icon={<Trash />}
                onClick={() => onRemoveDoc(doc.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
