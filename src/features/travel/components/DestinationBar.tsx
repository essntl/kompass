import type { ISODate, SavedPlace } from '@shared/types';
import { CalendarClock, Plus, Settings2, Undo2 } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { Button, Chip, cn, toast } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { useTravelStore } from '@/stores/travel';
import { describeRule, destinationPatch, type ResolvedDestination } from '../lib/destination';
import { PLACES_ANCHOR } from '../settings/PlacesSection';
import { PlaceEditorSheet } from '../settings/PlaceEditorSheet';
import { PlaceGlyph } from './PlaceGlyph';

export interface DestinationBarProps {
  date: ISODate;
  destination: ResolvedDestination;
  /** "i dag", "i morgen", "fre. 4. des." (`oneDayWord`): for "Bare i dag". */
  dayWord: string;
}

/**
 * "Hjem til": one chip per saved place. One tap changes where the trip home goes on this
 * day only; the line under the chips says why the place applies (a weekday rule, the
 * default) or that it is a one-day choice, with "Angre" and "Bruk som standard".
 */
export function DestinationBar({ date, destination, dayWord }: DestinationBarProps) {
  const places = useSettingsStore((s) => s.places);
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const weekdayRules = useSettingsStore((s) => s.weekdayRules);
  const setDefaultPlace = useSettingsStore((s) => s.setDefaultPlace);
  const setOverride = useTravelStore((s) => s.setOverride);
  const [adding, setAdding] = useState(false);
  const labelId = useId();

  const state = { places, defaultPlaceId, weekdayRules };
  const current = destination.place;

  const choose = (place: SavedPlace) => {
    if (place.id === current?.id) return;
    setOverride(date, destinationPatch(state, date, place.id));
  };

  const undo = () => setOverride(date, { placeId: undefined });

  const makeDefault = () => {
    if (!current) return;
    setDefaultPlace(current.id);
    // With the new default, the one-day choice may no longer be needed.
    const next = { ...state, defaultPlaceId: current.id };
    setOverride(date, destinationPatch(next, date, current.id));
    toast.success(`${current.name} er nå standardsted`);
  };

  return (
    <section aria-labelledby={labelId} className="flex flex-col gap-2">
      {/* The chips wrap instead of scrolling sideways, so no place hides off-screen. */}
      <div className="flex items-start gap-3">
        <h2 id={labelId} className="flex h-11 shrink-0 items-center text-small font-semibold text-ink-2">
          Hjem til
        </h2>
        <div role="group" aria-labelledby={labelId} className="flex min-w-0 flex-1 flex-wrap gap-2 py-1">
          {places.map((place) => (
            <Chip
              key={place.id}
              selected={place.id === current?.id}
              icon={<PlaceGlyph icon={place.icon} />}
              onClick={() => choose(place)}
            >
              {place.name}
            </Chip>
          ))}
          <Chip icon={<Plus />} onClick={() => setAdding(true)}>
            Legg til
          </Chip>
        </div>
      </div>

      <DestinationStatus
        destination={destination}
        dayWord={dayWord}
        onUndo={undo}
        onMakeDefault={makeDefault}
        isDefault={current?.id === defaultPlaceId}
      />

      {/* A new place is only added, not chosen: choosing it for the day is one more tap on
          its chip, and saving should not quietly change where the trip goes. */}
      <PlaceEditorSheet open={adding} onOpenChange={setAdding} place={null} />
    </section>
  );
}

function DestinationStatus({
  destination,
  dayWord,
  onUndo,
  onMakeDefault,
  isDefault,
}: {
  destination: ResolvedDestination;
  dayWord: string;
  onUndo: () => void;
  onMakeDefault: () => void;
  isDefault: boolean;
}) {
  const { place, source, rule, planned } = destination;
  if (!place) return null;

  if (source === 'override') {
    return (
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-dashed border-line-strong bg-surface py-1.5 pr-1.5 pl-3 text-small text-ink"
      >
        <span className="flex min-w-0 flex-1 basis-60 items-start gap-2 py-1">
          <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-2" />
          <span>
            <span className="font-semibold">Bare {dayWord}:</span> hjem til {place.name}
            {planned && planned.id !== place.id ? <span className="text-ink-2"> i stedet for {planned.name}</span> : null}
          </span>
        </span>
        <span className="-ml-2 flex shrink-0 flex-wrap items-center gap-1 desktop:ml-0">
          <Button variant="ghost" size="sm" icon={<Undo2 />} onClick={onUndo}>
            Angre
          </Button>
          {isDefault ? null : (
            <Button variant="ghost" size="sm" onClick={onMakeDefault}>
              Bruk som standard
            </Button>
          )}
        </span>
      </div>
    );
  }

  return (
    <p className="flex min-h-6 flex-wrap items-center gap-x-2 text-small text-ink-2">
      {source === 'rule' && rule ? (
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock aria-hidden className="size-4 shrink-0" />
          <span>
            <span className="font-semibold text-ink">{place.name}</span> – {describeRule(rule)}
          </span>
        </span>
      ) : (
        <span>Standardsted</span>
      )}
      <span aria-hidden>·</span>
      <Link
        to={`/innstillinger#${PLACES_ANCHOR}`}
        className={cn(
          'hit-44 inline-flex items-center gap-1 rounded-sm font-semibold text-primary',
          'underline-offset-2 hover:underline',
        )}
      >
        <Settings2 aria-hidden className="size-4" />
        Endre steder
      </Link>
    </p>
  );
}
