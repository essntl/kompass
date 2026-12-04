import type { Assessment, Subject } from '@shared/types';
import { ClipboardCheck, Info } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import {
  Card,
  EmptyState,
  Page,
  PageHeader,
  Section,
  Stagger,
  StaggerItem,
  TabPanel,
  Tabs,
  useIsDesktop,
} from '@/components/ui';
import { AbsencePanel } from './components/AbsencePanel';
import { AssessedRow } from './components/AssessedRow';
import { NextAssessmentCard } from './components/NextAssessmentCard';
import { RowGroup } from './components/RowGroup';
import { SubjectCard } from './components/SubjectCard';
import { SummaryStrip } from './components/SummaryStrip';
import { UpcomingRow } from './components/UpcomingRow';
import { formatAverage, UNOFFICIAL_AVERAGE_NOTE } from './logic/averages';
import { groupByWeek, subjectOrUnknown } from './logic/groups';
import { useAssessmentOverview } from './useAssessmentOverview';

export type OverviewTab = 'kommende' | 'vurdert' | 'fag' | 'fravaer';
const TAB_VALUES: readonly OverviewTab[] = ['kommende', 'vurdert', 'fag', 'fravaer'];

/** The tab lives in the URL (`?vis=vurdert`), so "Tilbake" from a detail page lands on it. */
function useTab(): [OverviewTab, (tab: OverviewTab) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('vis');
  const tab = TAB_VALUES.find((t) => t === raw) ?? 'kommende';
  const setTab = (next: OverviewTab) =>
    setParams(next === 'kommende' ? {} : { vis: next }, { replace: true, preventScrollReset: true });
  return [tab, setTab];
}

export function AssessmentsPage() {
  const isDesktop = useIsDesktop();
  const tabsId = useId();
  const [tab, setTab] = useTab();
  const { now, subjects, groups, summary, bySubject, absence } = useAssessmentOverview();
  const subjectOf = (a: Assessment) => subjectOrUnknown(subjects, a.subjectId);
  const absenceAlertCount = absence.dangerCount + absence.warningCount;

  return (
    <Page width="wide">
      <PageHeader title="Vurderinger" subtitle="Prøver, innleveringer, karakterer og fravær." />

      <div className="flex flex-col gap-5">
        <Tabs
          id={tabsId}
          aria-label="Vis vurderinger"
          fullWidth={!isDesktop}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'kommende', label: 'Kommende', count: groups.overdue.length + groups.upcoming.length },
            { value: 'vurdert', label: 'Vurdert', count: groups.assessed.length },
            { value: 'fag', label: 'Fag' },
            { value: 'fravaer', label: 'Fravær', count: absenceAlertCount > 0 ? absenceAlertCount : undefined },
          ]}
        />

        <TabPanel tabsId={tabsId} value="kommende" active={tab === 'kommende'}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <NextAssessmentCard
                assessment={summary.next}
                subject={summary.next ? subjectOf(summary.next) : undefined}
                now={now}
              />
              <SummaryStrip summary={summary} />
            </div>
            <UpcomingPanel groups={groups} now={now} subjectOf={subjectOf} />
          </div>
        </TabPanel>

        <TabPanel tabsId={tabsId} value="vurdert" active={tab === 'vurdert'}>
          {groups.assessed.length === 0 ? (
            <Card tone="sunken">
              <EmptyState
                size="compact"
                icon={<ClipboardCheck />}
                title="Ingen vurderinger ennå"
                description="Når læreren har vurdert noe, ser du karakteren og tilbakemeldingen her."
              />
            </Card>
          ) : (
            <RowGroup label="Vurdert">
              {groups.assessed.map((a) => (
                <li key={a.id}>
                  <AssessedRow assessment={a} subject={subjectOf(a)} />
                </li>
              ))}
            </RowGroup>
          )}
        </TabPanel>

        <TabPanel tabsId={tabsId} value="fag" active={tab === 'fag'}>
          {bySubject.length === 0 ? (
            <Card tone="sunken">
              <EmptyState
                size="compact"
                icon={<ClipboardCheck />}
                title="Ingen fag med vurderinger ennå"
                description="Når du får prøver og innleveringer, ser du dem samlet per fag her."
              />
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              <Card className="flex flex-col gap-1.5">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="text-small text-ink-2">Snitt i alle fag så langt</span>
                  <span className="nums text-title font-bold tracking-tight text-ink">
                    {summary.average === null ? '–' : formatAverage(summary.average)}
                  </span>
                </p>
                <p className="flex items-start gap-2 text-small text-ink-2">
                  <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                  {summary.average === null ? 'Ingen karakterer ennå.' : UNOFFICIAL_AVERAGE_NOTE}
                </p>
              </Card>
              <Stagger as="ul" aria-label="Fag" className="grid grid-cols-1 gap-3 desktop:grid-cols-2">
                {bySubject.map((s) => (
                  <StaggerItem as="li" key={s.subject.id}>
                    <SubjectCard summary={s} now={now} />
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          )}
        </TabPanel>

        <TabPanel tabsId={tabsId} value="fravaer" active={tab === 'fravaer'}>
          <AbsencePanel overview={absence} now={now} />
        </TabPanel>
      </div>
    </Page>
  );
}

// ---------------------------------------------------------------- "Kommende"

function UpcomingPanel({
  groups,
  now,
  subjectOf,
}: {
  groups: ReturnType<typeof useAssessmentOverview>['groups'];
  now: Date;
  subjectOf: (a: Assessment) => Subject;
}) {
  const weeks = groupByWeek(groups.upcoming, now);
  const nothingAhead = groups.overdue.length === 0 && groups.upcoming.length === 0;

  const list = (items: Assessment[], label: string): ReactNode => (
    <RowGroup label={label}>
      {items.map((a) => (
        <li key={a.id}>
          <UpcomingRow assessment={a} subject={subjectOf(a)} now={now} />
        </li>
      ))}
    </RowGroup>
  );

  return (
    <Stagger className="flex flex-col gap-6">
      {groups.overdue.length > 0 ? (
        <StaggerItem>
          <Section title="Ikke levert">{list(groups.overdue, 'Ikke levert')}</Section>
        </StaggerItem>
      ) : null}

      {nothingAhead ? (
        <StaggerItem>
          <Card tone="sunken">
            <EmptyState
              size="compact"
              icon={<ClipboardCheck />}
              title="Ingen kommende vurderinger"
              description="Når læreren legger inn en prøve eller en innlevering, dukker den opp her."
            />
          </Card>
        </StaggerItem>
      ) : null}

      {weeks.map((week) => (
        <StaggerItem key={week.label}>
          <Section title={week.label}>{list(week.items, week.label)}</Section>
        </StaggerItem>
      ))}

      {groups.awaiting.length > 0 ? (
        <StaggerItem>
          <Section title="Venter på vurdering">{list(groups.awaiting, 'Venter på vurdering')}</Section>
        </StaggerItem>
      ) : null}
    </Stagger>
  );
}
