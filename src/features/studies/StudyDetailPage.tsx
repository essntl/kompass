import {
  CalendarDays,
  ExternalLink,
  GraduationCap,
  MapPin,
  Navigation,
  SearchX,
  Signpost,
  Undo2,
} from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { tradesFor } from '@shared/programmes';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ListRow,
  Page,
  PageHeader,
  Panel,
  RowList,
  Section,
  Stat,
} from '@/components/ui';
import { findStudySource, type Study, type StudySource } from '@/data/seed/studies';
import { useStudiesStore } from '@/stores/studies';
import { DemoNote } from './components/DemoNote';
import { PathMarkBadge } from './components/StudyCard';
import { SaveStudyButton } from './components/SaveStudyButton';
import { StudyStatusText } from './components/StudyStatusText';
import { formatDistance, KIND_LABELS, type StudyResult } from './logic/list';
import { mapStepFor, requirementLines } from './logic/requirements';
import { formatGrade, laterStep, PATH_MARK_LABELS, pathMark, type StudyAssessment } from './logic/status';
import { useAverage, useStudentContext, useStudyResult, useStudyResults, type AverageState } from './useStudies';

export function StudyDetailPage() {
  const { studyId } = useParams();
  const result = useStudyResult(studyId);

  if (!result) {
    return (
      <Page>
        <PageHeader title="Fant ikke tilbudet" back="/videre-utdanning" />
        <EmptyState
          icon={<SearchX />}
          title="Dette tilbudet finnes ikke"
          description="Lenken kan være feil, eller tilbudet er fjernet fra demodataene."
          action={<ButtonLink to="/videre-utdanning">Se alle tilbud</ButtonLink>}
        />
      </Page>
    );
  }
  return <StudyDetail result={result} />;
}

/**
 * What the "Hva om?" controls change for this study: the påbygg toggle (only for studies that
 * need påbygg) and the what-if average. Empty when the real status is shown.
 */
function useWhatIfParts(study: Study, average: AverageState): string[] {
  const whatIfPabygg = useStudiesStore((s) => s.whatIfPabygg);
  const { level } = useStudentContext({ ignoreWhatIf: true });
  const parts: string[] = [];
  if (whatIfPabygg && laterStep(study, level) === 'pabygg') parts.push('med påbygg');
  if (average.isWhatIf && average.effective !== null) parts.push(`snitt ${formatGrade(average.effective)}`);
  return parts;
}

function StudyDetail({ result }: { result: StudyResult }) {
  const { study, assessment, distanceKm } = result;
  const average = useAverage();
  const whatIfParts = useWhatIfParts(study, average);
  const isWhatIf = whatIfParts.length > 0;
  const sources = study.sourceIds
    .map((id) => findStudySource(id))
    .filter((s): s is StudySource => s !== undefined);
  const mainSource = sources[0];
  const trades = study.kind === 'vg2' && study.areaId ? tradesFor('', study.areaId) : [];
  const mark = pathMark(study);

  return (
    <Page>
      <PageHeader title={study.title} back="/videre-utdanning" />

      <Card padding="lg" className="flex flex-col gap-5">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-small text-ink-2">
            <span className="font-semibold">{KIND_LABELS[study.kind]}</span>
            <PathMarkBadge result={result} />
          </p>
          <p className="mt-1 text-heading font-bold tracking-tight text-ink">{study.institution}</p>
          <p className="mt-0.5 flex items-center gap-1 text-small text-ink-2">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            {study.place.label}
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          {isWhatIf ? (
            <WhatIfStatus study={study} assessment={assessment} parts={whatIfParts} />
          ) : (
            <StudyStatusText assessment={assessment} size="lg" />
          )}
          {!isWhatIf && assessment.note ? <p className="text-small text-ink-2">{assessment.note}</p> : null}
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Stat
              label={average.isWhatIf ? 'Hva om-snitt' : 'Ditt snitt'}
              value={average.effective === null ? '–' : formatGrade(average.effective)}
              tone={average.isWhatIf ? 'primary' : 'default'}
              hint={
                average.isWhatIf && average.own.value !== null
                  ? `Ditt snitt er ${formatGrade(average.own.value)}`
                  : undefined
              }
            />
            <Stat
              label="Poenggrense i fjor"
              value={study.cutoff === null ? 'Ingen' : formatGrade(study.cutoff)}
              hint={study.cutoff === null ? 'Alle kvalifiserte kom inn' : 'Eksempel, skala 1–6'}
            />
          </div>
          <DemoNote short />
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4">
          <Fact icon={<CalendarDays />} label="Varighet">
            {study.duration}
          </Fact>
          <Fact icon={<Signpost />} label="Vei hit">
            {PATH_MARK_LABELS[mark]}
          </Fact>
          <Fact icon={<MapPin />} label="Sted">
            {study.town}
          </Fact>
          {distanceKm !== null ? (
            <Fact icon={<Navigation />} label="Fra hjemme">
              <span className="nums">{formatDistance(distanceKm)}</span>
            </Fact>
          ) : null}
        </dl>

        <div className="flex flex-col gap-2 desktop:flex-row">
          <SaveStudyButton study={study} fullWidth />
          {mainSource ? (
            <ButtonLink to={mainSource.url} variant="secondary" fullWidth iconRight={<ExternalLink />}>
              Offisiell kilde
            </ButtonLink>
          ) : null}
        </div>
      </Card>

      <Section title="Opptakskrav">
        {!assessment.requirement.met ? (
          <div className="flex flex-col gap-1 rounded-md bg-surface-2 p-3">
            <StudyStatusText assessment={assessment} />
            {assessment.note ? <p className="text-small text-ink-2">{assessment.note}</p> : null}
          </div>
        ) : null}
        <BulletList items={requirementLines(study)} />
      </Section>

      <Section title="Dette fører til">
        <p className="text-body text-ink">{study.leadsTo}</p>
        {trades.length > 0 ? (
          <Panel title="Lærefag etter denne Vg2-en" headingLevel={3} meta={`${trades.length} fag`}>
            <ul className="flex flex-wrap gap-2">
              {trades.map((trade) => (
                <li key={trade} className="rounded-sm border border-line px-2 py-1 text-small text-ink">
                  {trade}
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </Section>

      <Section title="Om tilbudet">
        <p className="text-body text-ink">{study.about}</p>
      </Section>

      <Section title="Les mer hos de offisielle kildene">
        <Card padding="none" className="overflow-hidden">
          <RowList>
            {sources.map((source) => (
              <ListRow
                key={source.id}
                href={source.url}
                leading={<ExternalLink />}
                title={source.title}
                subtitle={source.publisher}
              />
            ))}
            <ListRow
              to={`/info/veier?steg=${mapStepFor(study)}`}
              leading={<GraduationCap />}
              title="Se steget i kartet over utdanningsveier"
              subtitle="Info-hjørnet"
            />
          </RowList>
        </Card>
        <p className="text-small text-ink-2">
          Kildene forklarer reglene generelt. Tilbudet og poenggrensen her er demodata.
        </p>
      </Section>
    </Page>
  );
}

/**
 * The status under "Hva om?", clearly marked as imagined, with the real status beside it and
 * a way back. The real one uses "Ditt snitt" and no påbygg.
 */
function WhatIfStatus({ study, assessment, parts }: { study: Study; assessment: StudyAssessment; parts: string[] }) {
  const resetWhatIf = useStudiesStore((s) => s.resetWhatIf);
  const list = useMemo(() => [study], [study]);
  const [real] = useStudyResults({ ignoreWhatIf: true, studies: list });
  return (
    <div className="flex flex-col gap-3 rounded-md border border-dashed border-line-strong p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-small font-bold text-primary-soft-ink">Hva om: {parts.join(', ')}</p>
        <Button variant="secondary" size="sm" icon={<Undo2 />} onClick={resetWhatIf}>
          Tilbake til ditt snitt
        </Button>
      </div>
      <StudyStatusText assessment={assessment} size="lg" />
      {real ? (
        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <p className="text-small font-semibold text-ink-2">Slik er det nå</p>
          <StudyStatusText assessment={real.assessment} />
          {real.assessment.note ? <p className="text-small text-ink-2">{real.assessment.note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-small text-ink-2">
        <span aria-hidden className="inline-flex text-ink-3 [&_svg]:size-3.5">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="mt-0.5 text-body font-semibold wrap-break-word text-ink">{children}</dd>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-body text-ink">
          <span aria-hidden className="mt-2.5 h-px w-3 shrink-0 bg-ink-3" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
