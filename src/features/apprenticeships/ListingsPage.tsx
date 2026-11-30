import { CalendarX, Heart, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Button,
  Card,
  Chip,
  ChipGroup,
  EmptyState,
  Page,
  PageHeader,
  Select,
  Sheet,
  TabPanel,
  Tabs,
  useIsDesktop,
} from '@/components/ui';
import type { Listing } from '@shared/types';
import { ProgrammeSheet } from '@/features/settings/components/ProgrammeSheet';
import { spring, staggerDelay, tween } from '@/lib/motion';
import { useNow } from '@/lib/timetable';
import { useApprenticeshipStore } from '@/stores/apprenticeships';
import { FilterPanel } from './components/FilterPanel';
import { ListingCard } from './components/ListingCard';
import { SearchField } from './components/SearchField';
import { TailorBanner } from './components/TailorBanner';
import { isExpired } from './logic/deadline';
import {
  activeFilterChips,
  activeFilterCount,
  formatExpiredHidden,
  formatResultCount,
  groupListings,
  hasActiveFilters,
  removeFilterChip,
  savedCount,
  SORT_LABELS,
  type SortKey,
} from './logic/filters';
import { countMatches, inScope, type ListingMatch } from './logic/match';
import { useApprenticeshipUi } from './store';
import { useListingMatches, useStudentPath, useTailor } from './useMatches';

type ListView = 'alle' | 'lagret';

const SORT_OPTIONS = (Object.keys(SORT_LABELS) as SortKey[]).map((value) => ({
  value,
  label: SORT_LABELS[value],
}));

export function ListingsPage() {
  const isDesktop = useIsDesktop();
  const now = useNow(60_000);
  const listings = useApprenticeshipStore((s) => s.listings);
  const savedIds = useApprenticeshipStore((s) => s.savedIds);
  const filters = useApprenticeshipUi((s) => s.filters);
  const setFilters = useApprenticeshipUi((s) => s.setFilters);
  const resetFilters = useApprenticeshipUi((s) => s.resetFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [programmeOpen, setProgrammeOpen] = useState(false);
  const sortId = useId();
  const tabsId = useId();

  const path = useStudentPath();
  const matches = useListingMatches(listings, now, path);
  const tailor = useTailor(path);
  const scope = matches ? tailor.scope : 'all';

  // "Alle / Lagret" is the `savedOnly` filter, shown as tabs so saved listings are one tap away.
  const view: ListView = filters.savedOnly ? 'lagret' : 'alle';

  const grouped = useMemo(
    () => groupListings(listings, filters, { savedIds, now, matches: matches ?? undefined, scope }),
    [listings, filters, savedIds, now, matches, scope],
  );
  const resultCount = grouped.main.length + grouped.others.length;
  // Facet counts follow what the tailored view can show (open deadlines only, see groupListings).
  const facetListings = useMemo(
    () =>
      view === 'alle' && matches && scope !== 'all'
        ? listings.filter((l) => inScope(matches.get(l.id), scope) && !isExpired(l.deadline, now))
        : listings,
    [listings, matches, scope, view, now],
  );
  const counts = matches ? countMatches(grouped.main, matches) : null;

  const filterCount = activeFilterCount(filters);
  const chips = activeFilterChips(filters);
  const resultLabel = formatResultCount(resultCount);

  const saved = savedCount(listings, savedIds);
  const emptyBecauseNothingSaved = filters.savedOnly && saved === 0;
  const emptyBecauseTailored = !filters.savedOnly && scope !== 'all';

  const sortControl = (
    <div className="flex items-center gap-2">
      <label htmlFor={sortId} className="text-small text-ink-2">
        Sorter
      </label>
      <div className="w-36 desktop:w-44">
        <Select
          id={sortId}
          value={filters.sort}
          onChange={(event) => setFilters({ sort: event.target.value as SortKey })}
          options={SORT_OPTIONS}
        />
      </div>
    </div>
  );

  return (
    <Page width="wide">
      <PageHeader title="Lærlingplass" subtitle="Finn en læreplass, lagre fristen og søk med porteføljen." />

      <div className="grid grid-cols-1 gap-6 desktop:grid-cols-[288px_minmax(0,1fr)] desktop:gap-8">
        {isDesktop ? (
          <aside aria-label="Filtre" className="sticky top-8 self-start">
            <Card className="scroll-area max-h-[calc(100dvh-64px)] overflow-y-auto">
              <div className="mb-4 flex min-h-9 items-center justify-between gap-2">
                <h2 className="text-heading font-semibold">Filtre</h2>
                {filterCount > 0 ? (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    Nullstill
                  </Button>
                ) : null}
              </div>
              <FilterPanel listings={facetListings} filters={filters} onChange={setFilters} />
            </Card>
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-col gap-4">
          <Tabs
            id={tabsId}
            aria-label="Vis lærlingplasser"
            fullWidth={!isDesktop}
            value={view}
            onChange={(next) => setFilters({ savedOnly: next === 'lagret' })}
            tabs={[
              { value: 'alle', label: 'Alle' },
              { value: 'lagret', label: 'Lagret', count: saved },
            ]}
          />

          <TabPanel tabsId={tabsId} value={view} active className="flex min-w-0 flex-col gap-4">
          {view === 'alle' ? (
            <TailorBanner
              path={path}
              chips={tailor.chips}
              scope={scope}
              counts={counts}
              onChange={tailor.setChips}
              onEdit={() => setProgrammeOpen(true)}
            />
          ) : null}

          <div className="flex items-end gap-2">
            <SearchField
              value={filters.query}
              onCommit={(query) => setFilters({ query })}
              className="min-w-0 flex-1"
            />
            {!isDesktop ? (
              <Button
                variant="secondary"
                className="h-12!"
                icon={<SlidersHorizontal />}
                onClick={() => setSheetOpen(true)}
                aria-label={filterCount ? `Filtre, ${filterCount} aktive` : 'Filtre'}
              >
                Filtre
                {filterCount > 0 ? (
                  <span
                    aria-hidden
                    className="nums ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-caption font-semibold text-primary-ink"
                  >
                    {filterCount}
                  </span>
                ) : null}
              </Button>
            ) : null}
          </div>

          {!isDesktop && chips.length > 0 ? (
            <ChipGroup label="Aktive filtre" layout="scroll">
              {chips.map((chip) => (
                <Chip
                  key={`${chip.kind}:${chip.value}`}
                  aria-label={`Fjern filteret ${chip.label}`}
                  onClick={() => setFilters(removeFilterChip(filters, chip, listings))}
                >
                  {chip.label}
                  <X aria-hidden className="-mr-1" />
                </Chip>
              ))}
              {chips.length > 1 ? (
                <Chip selected={false} onClick={resetFilters} aria-pressed={undefined}>
                  Nullstill alle
                </Chip>
              ) : null}
            </ChipGroup>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="nums text-small font-semibold text-ink desktop:text-body" aria-live="polite" aria-atomic>
              {resultLabel}
            </p>
            {sortControl}
          </div>

          {resultCount === 0 ? (
            <Card tone="sunken">
              {emptyBecauseTailored ? (
                <EmptyState
                  size="compact"
                  icon={<SearchX />}
                  title="Ingen læreplasser passer her ennå"
                  description={
                    hasActiveFilters(filters)
                      ? 'Prøv et annet søkeord eller færre filtre, eller se alle læreplassene.'
                      : 'Det finnes ingen læreplasser i dette området akkurat nå. Se alle, eller endre programområde.'
                  }
                  action={
                    <Button variant="secondary" onClick={() => tailor.setChips({ programme: false, area: false })}>
                      Se alle læreplasser
                    </Button>
                  }
                />
              ) : emptyBecauseNothingSaved ? (
                <EmptyState
                  size="compact"
                  icon={<Heart />}
                  title="Du har ikke lagret noen ennå"
                  description="Trykk på hjertet på en annonse for å lagre den. Da finner du den igjen her, og fristen kommer opp på Hjem."
                  action={
                    <Button variant="secondary" onClick={() => setFilters({ savedOnly: false })}>
                      Se alle lærlingplasser
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  size="compact"
                  icon={<SearchX />}
                  title={filters.savedOnly ? 'Ingen av de lagrede passer' : 'Ingen lærlingplasser passer'}
                  description="Prøv et annet søkeord, eller fjern noen av filtrene."
                  action={
                    <Button variant="secondary" onClick={resetFilters}>
                      Nullstill filtre
                    </Button>
                  }
                />
              )}
            </Card>
          ) : (
            <>
              {grouped.main.length > 0 ? (
                <ListingList results={grouped.main} now={now} matches={matches} label="Lærlingplasser" />
              ) : null}
              {grouped.others.length > 0 ? (
                <section aria-labelledby={`${tabsId}-others`} className="flex flex-col gap-3 pt-2">
                  <div>
                    <h2 id={`${tabsId}-others`} className="text-heading font-bold tracking-tight text-ink">
                      Andre læreplasser
                    </h2>
                    <p className="text-small text-ink-2">Lærefag i andre utdanningsprogram enn ditt.</p>
                  </div>
                  <ListingList results={grouped.others} now={now} matches={matches} label="Andre læreplasser" />
                </section>
              ) : null}
            </>
          )}

          {grouped.expiredHidden > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-3">
              <p className="flex items-center gap-1.5 text-small text-ink-2">
                <CalendarX aria-hidden className="size-4 shrink-0 text-ink-3" />
                {formatExpiredHidden(grouped.expiredHidden)}
              </p>
              <Button variant="secondary" size="sm" onClick={() => tailor.setChips({ programme: false, area: false })}>
                Se alle
              </Button>
            </div>
          ) : null}
          </TabPanel>
        </div>
      </div>

      {!isDesktop ? (
        <Sheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title="Filtre"
          footer={
            // The main action gets the room; the secondary one only what its label needs.
            <div className="flex gap-2">
              <Button variant="secondary" className="shrink-0" onClick={resetFilters} disabled={filterCount === 0}>
                Nullstill
              </Button>
              <Button fullWidth className="min-w-0 flex-1" onClick={() => setSheetOpen(false)}>
                {resultCount === 0 ? 'Ingen treff' : `Vis ${resultCount} treff`}
              </Button>
            </div>
          }
        >
          <FilterPanel listings={facetListings} filters={filters} onChange={setFilters} />
        </Sheet>
      ) : null}

      <ProgrammeSheet open={programmeOpen} onOpenChange={setProgrammeOpen} />
    </Page>
  );
}

/**
 * The result list. On first render the cards enter with a short, shrinking stagger.
 * After that a filter change is one motion: leaving cards fade out of the layout at
 * once (popLayout) while the rest slide into the gap and new ones fade in.
 */
function ListingList({
  results,
  now,
  matches,
  label,
}: {
  results: Listing[];
  now: Date;
  matches: ReadonlyMap<string, ListingMatch> | null;
  label: string;
}) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <ul className="relative flex flex-col gap-3" aria-label={label}>
      <AnimatePresence mode="popLayout" initial>
        {results.map((listing, index) => (
          <motion.li
            key={listing.id}
            layout="position"
            initial={{ opacity: 0, y: mounted.current ? 0 : 8, scale: mounted.current ? 0.98 : 1 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { ...tween.slow, delay: mounted.current ? 0 : staggerDelay(index) },
            }}
            exit={{ opacity: 0, scale: 0.98, transition: tween.fast }}
            transition={{ layout: spring.layout }}
          >
            <ListingCard listing={listing} now={now} match={matches?.get(listing.id) ?? null} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
