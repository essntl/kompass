import { Bookmark, SearchX } from 'lucide-react';
import { useId, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Button, Card, EmptyState, Page, PageHeader, TabPanel, Tabs, useIsDesktop } from '@/components/ui';
import { STUDIES } from '@/data/seed/studies';
import { useSettingsStore } from '@/stores/settings';
import { useStudiesStore } from '@/stores/studies';
import { AveragePanel } from './components/AveragePanel';
import { DemoNote } from './components/DemoNote';
import { PathsPanel } from './components/PathsPanel';
import { StudyFilterBar } from './components/StudyFilterBar';
import { StudyList } from './components/StudyList';
import {
  applyStudyFilters,
  countStatuses,
  DEFAULT_FILTERS,
  formatStudyCount,
  townOptions,
} from './logic/list';
import { programmePaths } from './logic/paths';
import { useAverage, useSavedStudyResults, useStudentContext, useStudyResults } from './useStudies';

type View = 'alle' | 'lagret' | 'veier';
const VIEWS: readonly View[] = ['alle', 'lagret', 'veier'];

/** The tab lives in the URL (`?vis=lagret`), so "Tilbake" from a detail page lands on it. */
function useView(): [View, (view: View) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get('vis');
  const view = VIEWS.find((v) => v === raw) ?? 'alle';
  const setView = (next: View) =>
    setParams(next === 'alle' ? {} : { vis: next }, { replace: true, preventScrollReset: true });
  return [view, setView];
}

/** `/videre-utdanning`: which schools and studies the student can apply for, and how. */
export function StudiesPage() {
  const isDesktop = useIsDesktop();
  const tabsId = useId();
  const [view, setView] = useView();

  const average = useAverage();
  const student = useStudentContext();
  const results = useStudyResults();
  const saved = useSavedStudyResults();
  const hasHome = useSettingsStore((s) => s.home !== null);
  const filters = useStudiesStore((s) => s.filters);
  const setFilters = useStudiesStore((s) => s.setFilters);
  const resetFilters = useStudiesStore((s) => s.resetFilters);

  const filtered = useMemo(
    () =>
      applyStudyFilters(results, filters, {
        programmeId: student.programmeId,
        areaId: student.areaId,
        level: student.level,
      }),
    [results, filters, student.programmeId, student.areaId, student.level],
  );
  const counts = useMemo(() => countStatuses(results), [results]);
  const towns = useMemo(() => townOptions(results.map((r) => r.study)), [results]);
  const paths = useMemo(
    () => programmePaths(student.programmeId, student.areaId, STUDIES),
    [student.programmeId, student.areaId],
  );
  const filtersActive =
    filters.type !== DEFAULT_FILTERS.type ||
    filters.town !== DEFAULT_FILTERS.town ||
    filters.reachableOnly !== DEFAULT_FILTERS.reachableOnly;
  const programmeLabel = [student.year, student.programmeName].filter(Boolean).join(' ');

  return (
    <Page width="wide">
      <PageHeader
        title="Videre utdanning"
        subtitle="Skoler og studier du kan søke på, sett opp mot snittet ditt."
      />

      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-[360px_minmax(0,1fr)] desktop:gap-8">
        <aside aria-label="Ditt snitt" className="min-w-0 desktop:sticky desktop:top-8 desktop:self-start">
          <AveragePanel average={average} programme={programmeLabel} counts={counts} />
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          <DemoNote />

          <Tabs
            id={tabsId}
            aria-label="Vis"
            fullWidth={!isDesktop}
            value={view}
            onChange={setView}
            tabs={[
              { value: 'alle', label: 'Tilbud', count: results.length },
              { value: 'lagret', label: 'Lagret', count: saved.length },
              { value: 'veier', label: 'Veier' },
            ]}
          />

          <TabPanel tabsId={tabsId} value="alle" active={view === 'alle'} className="flex flex-col gap-4">
            <StudyFilterBar filters={filters} onChange={setFilters} towns={towns} hasHome={hasHome} />
            <div className="flex min-h-9 items-center justify-between gap-3">
              <p className="nums text-small font-semibold text-ink" aria-live="polite" aria-atomic>
                {formatStudyCount(filtered.length)}
              </p>
              {filtersActive ? (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  Nullstill filtre
                </Button>
              ) : null}
            </div>
            {filtered.length === 0 ? (
              <Card tone="sunken">
                <EmptyState
                  size="compact"
                  icon={<SearchX />}
                  title="Ingen tilbud passer"
                  description={
                    filters.reachableOnly
                      ? 'Du er ikke innenfor noen av disse ennå. Prøv et annet snitt under «Hva om?», eller fjern filteret.'
                      : 'Prøv en annen type eller et annet sted.'
                  }
                  action={
                    <Button variant="secondary" onClick={resetFilters}>
                      Nullstill filtre
                    </Button>
                  }
                />
              </Card>
            ) : (
              <StudyList results={filtered} label="Skoler og studier" />
            )}
          </TabPanel>

          <TabPanel tabsId={tabsId} value="lagret" active={view === 'lagret'} className="flex flex-col gap-4">
            {saved.length === 0 ? (
              <Card tone="sunken">
                <EmptyState
                  size="compact"
                  icon={<Bookmark />}
                  title="Du har ikke lagret noe ennå"
                  description="Trykk på bokmerket på et tilbud for å lagre det. Da finner du det igjen her."
                  action={
                    <Button variant="secondary" onClick={() => setView('alle')}>
                      Se alle tilbud
                    </Button>
                  }
                />
              </Card>
            ) : (
              <StudyList results={saved} label="Lagrede tilbud" />
            )}
          </TabPanel>

          <TabPanel tabsId={tabsId} value="veier" active={view === 'veier'}>
            <PathsPanel paths={paths} programme={student.programmeName} />
          </TabPanel>
        </div>
      </div>
    </Page>
  );
}
