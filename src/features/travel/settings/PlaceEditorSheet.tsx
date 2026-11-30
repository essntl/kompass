import type { Place, PlaceIcon, SavedPlace } from '@shared/types';
import { Trash } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { Button, ConfirmDialog, Input, Sheet, Switch, cn, toast } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { PLACE_ICON_LABELS } from '../lib/destination';
import { PLACE_ICONS, PlaceGlyph } from '../components/PlaceGlyph';

export interface PlaceEditorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The place to edit; null adds a new one. */
  place: SavedPlace | null;
  /** Called with the saved place (new or edited). */
  onSaved?: (place: SavedPlace) => void;
}

const NAME_SUGGESTIONS = ['Mamma', 'Pappa', 'Hybel', 'Jobb', 'Trening'];
const FORM_ID = 'place-editor-form';

/** Add or edit a saved place: name, icon, address and whether it is the default. */
export function PlaceEditorSheet({ open, onOpenChange, place, onSaved }: PlaceEditorSheetProps) {
  const school = useSettingsStore((s) => s.school);
  const defaultPlaceId = useSettingsStore((s) => s.defaultPlaceId);
  const placeCount = useSettingsStore((s) => s.places.length);
  const addPlace = useSettingsStore((s) => s.addPlace);
  const updatePlace = useSettingsStore((s) => s.updatePlace);
  const removePlace = useSettingsStore((s) => s.removePlace);
  const setDefaultPlace = useSettingsStore((s) => s.setDefaultPlace);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState<PlaceIcon>('pin');
  const [address, setAddress] = useState<Place | null>(null);
  const [isDefault, setIsDefault] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const iconLabelId = useId();

  // Start from the place (or empty) every time the sheet opens.
  useEffect(() => {
    if (!open) return;
    setName(place?.name ?? '');
    setIcon(place?.icon ?? 'pin');
    setAddress(place?.place ?? null);
    setIsDefault(place ? place.id === defaultPlaceId : placeCount === 0);
    setSubmitted(false);
  }, [open, place, defaultPlaceId, placeCount]);

  const nameError = submitted && !name.trim() ? 'Gi stedet et navn.' : undefined;
  const addressError = submitted && !address ? 'Velg en adresse fra listen.' : undefined;

  const save = () => {
    setSubmitted(true);
    const trimmed = name.trim();
    if (!trimmed || !address) return;
    let saved: SavedPlace;
    if (place) {
      updatePlace(place.id, { name: trimmed, icon, place: address });
      saved = { ...place, name: trimmed, icon, place: address };
    } else {
      saved = addPlace({ name: trimmed, icon, place: address });
    }
    if (isDefault) setDefaultPlace(saved.id);
    toast.success(place ? `${trimmed} er lagret` : `${trimmed} er lagt til`);
    onSaved?.(saved);
    onOpenChange(false);
  };

  const pickSuggestion = (suggestion: string) => {
    setName(suggestion);
    const guess: Record<string, PlaceIcon> = { Mamma: 'family', Pappa: 'family', Hybel: 'dorm', Jobb: 'work', Trening: 'sport' };
    if (guess[suggestion]) setIcon(guess[suggestion]);
  };

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={onOpenChange}
        title={place ? `Endre ${place.name}` : 'Legg til sted'}
        footer={
          <div className="flex flex-col-reverse gap-2 desktop:flex-row desktop:justify-between">
            {place ? (
              <Button variant="ghost" icon={<Trash />} onClick={() => setConfirmDelete(true)}>
                Slett sted
              </Button>
            ) : (
              <span className="hidden desktop:block" />
            )}
            <div className="flex flex-col-reverse gap-2 desktop:flex-row">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>
                Avbryt
              </Button>
              <Button type="submit" form={FORM_ID}>
                Lagre
              </Button>
            </div>
          </div>
        }
      >
        <form
          id={FORM_ID}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="flex flex-col gap-2">
            <Input
              label="Navn"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="For eksempel Mamma"
              autoComplete="off"
              maxLength={30}
              error={nameError}
            />
            {place ? null : (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Forslag til navn">
                {NAME_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => pickSuggestion(suggestion)}
                    className="hit-44 h-8 rounded-md border border-line-strong px-3 text-small font-medium text-ink transition-[background-color,scale] duration-150 hover:bg-surface-hover active:scale-[0.97]"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <p id={iconLabelId} className="text-small font-semibold text-ink">
              Ikon
            </p>
            <div role="radiogroup" aria-labelledby={iconLabelId} className="grid grid-cols-6 gap-1.5">
              {PLACE_ICONS.map((value) => {
                const selected = value === icon;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setIcon(value)}
                    className={cn(
                      'flex min-h-14 flex-col items-center justify-center gap-1 rounded-md border px-1 text-caption font-medium',
                      'transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97]',
                      selected
                        ? 'border-ink bg-ink text-surface'
                        : 'border-line-strong bg-surface text-ink-2 hover:bg-surface-hover',
                    )}
                  >
                    <PlaceGlyph icon={value} className="size-5" />
                    <span className="truncate">{PLACE_ICON_LABELS[value]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <AddressAutocomplete
              label="Adresse"
              value={address}
              onChange={setAddress}
              placeholder="Søk etter adresse"
              focus={school ?? undefined}
            />
            {addressError ? (
              <p role="alert" className="mt-1.5 text-small font-medium text-danger-soft-ink">
                {addressError}
              </p>
            ) : null}
          </div>

          <Switch
            label="Standardsted"
            description="Reisen hjem går hit når ingen fast dag sier noe annet."
            checked={isDefault}
            disabled={Boolean(place && place.id === defaultPlaceId)}
            onCheckedChange={setIsDefault}
          />
        </form>
      </Sheet>

      {place ? (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Slette ${place.name}?`}
          description="Stedet og de faste dagene for det blir borte."
          confirmLabel="Slett sted"
          onConfirm={() => {
            removePlace(place.id);
            toast(`${place.name} er slettet`);
            onOpenChange(false);
          }}
        />
      ) : null}
    </>
  );
}
