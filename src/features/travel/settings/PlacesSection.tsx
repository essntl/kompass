import type { SavedPlace } from '@shared/types';
import { CalendarClock, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { ListRow } from '@/components/ui';
import { SettingsGroup } from '@/features/settings/components/SettingsGroup';
import { isoWeek } from '@/lib/date';
import { weekParity } from '@/lib/places';
import { useSettingsStore } from '@/stores/settings';
import { describeRuleLong } from '../lib/destination';
import { PlaceGlyph } from '../components/PlaceGlyph';
import { PlaceEditorSheet } from './PlaceEditorSheet';
import { WeekdayRuleSheet } from './WeekdayRuleSheet';

/** Anchor for "Endre steder" on the travel screen: `/innstillinger#steder`. */
export const PLACES_ANCHOR = 'steder';

/**
 * Saved places (name, icon, address, default) and weekday rules ("Pappa annenhver fredag").
 * Mounted in Innstillinger; the travel screen links here.
 */
export function PlacesSection() {
  const places = useSettingsStore((s) => s.places);
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const rules = useSettingsStore((s) => s.weekdayRules);

  // The sheets keep their subject while they animate closed.
  const [editorOpen, setEditorOpen] = useState(false);
  const [editPlace, setEditPlace] = useState<SavedPlace | null>(null);
  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleIndex, setRuleIndex] = useState<number | null>(null);
  const openEditor = (place: SavedPlace | null) => {
    setEditPlace(place);
    setEditorOpen(true);
  };
  const openRule = (index: number | null) => {
    setRuleIndex(index);
    setRuleOpen(true);
  };

  const location = useLocation();
  const anchorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (location.hash !== `#${PLACES_ANCHOR}`) return;
    // After the page transition and the router's scroll reset have run.
    const timer = window.setTimeout(() => anchorRef.current?.scrollIntoView({ block: 'start' }), 250);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const now = new Date();
  const parity = weekParity(now) === 'even' ? 'partallsuke' : 'oddetallsuke';
  const nameOf = (id: string) => places.find((p) => p.id === id)?.name ?? 'Ukjent sted';

  return (
    <>
      <div ref={anchorRef} id={PLACES_ANCHOR} className="scroll-mt-20">
        <SettingsGroup
          title="Steder"
          variant="list"
          footer="Reisen hjem går til standardstedet, med mindre en fast dag sier noe annet. På Reise kan du bytte sted for én dag."
        >
          {places.map((place) => (
            <ListRow
              key={place.id}
              leading={<PlaceGlyph icon={place.icon} />}
              title={
                <>
                  {place.name}
                  {place.id === defaultPlaceId ? (
                    <span className="ml-2 inline-flex h-5 items-center rounded-sm border border-line-strong px-1.5 align-middle text-caption font-semibold text-ink-2">
                      Standard
                    </span>
                  ) : null}
                </>
              }
              subtitle={place.place.label}
              chevron
              onClick={() => openEditor(place)}
              aria-label={`Endre ${place.name}${place.id === defaultPlaceId ? ', standardsted' : ''}`}
            />
          ))}
          {places.length === 0 ? (
            <p className="px-4 py-3 text-small text-ink-2">
              Du har ingen steder ennå. Legg til hjemmeadressen din, så finner vi reisen.
            </p>
          ) : null}
          <ListRow
            leading={<Plus />}
            title={<span className="text-primary">Legg til sted</span>}
            onClick={() => openEditor(null)}
          />
        </SettingsGroup>
      </div>

      {places.length > 0 ? (
        <SettingsGroup
          title="Faste dager"
          variant="list"
          footer={`Uke ${isoWeek(now)} er en ${parity}.`}
        >
          {rules.map((rule, index) => (
            <ListRow
              key={`${rule.weekday}-${rule.weeks}-${rule.placeId}`}
              leading={<CalendarClock />}
              title={describeRuleLong(rule)}
              subtitle={nameOf(rule.placeId)}
              chevron
              onClick={() => openRule(index)}
            />
          ))}
          {rules.length === 0 ? (
            <p className="px-4 py-3 text-small text-ink-2">
              Bor du et annet sted noen dager, for eksempel hos pappa annenhver uke? Legg det inn her.
            </p>
          ) : null}
          <ListRow
            leading={<Plus />}
            title={<span className="text-primary">Legg til fast dag</span>}
            onClick={() => openRule(null)}
          />
        </SettingsGroup>
      ) : null}

      <PlaceEditorSheet open={editorOpen} onOpenChange={setEditorOpen} place={editPlace} />
      <WeekdayRuleSheet open={ruleOpen} onOpenChange={setRuleOpen} index={ruleIndex} />
    </>
  );
}
