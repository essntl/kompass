import type { WeekParity, Weekday, WeekdayRule } from '@shared/types';
import { Trash } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { Button, Field, SegmentedControl, Select, Sheet, toast } from '@/components/ui';
import { isoWeek } from '@/lib/date';
import { weekParity } from '@/lib/places';
import { useSettingsStore } from '@/stores/settings';
import { describeRuleLong, weekdayName } from '../lib/destination';

export interface WeekdayRuleSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Index into `weekdayRules` to edit; null adds a rule. */
  index: number | null;
}

const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const WEEK_OPTIONS: Array<{ value: WeekParity; label: string }> = [
  { value: 'all', label: 'Alle uker' },
  { value: 'even', label: 'Partall' },
  { value: 'odd', label: 'Oddetall' },
];
const FORM_ID = 'weekday-rule-form';

const capitalize = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** "On Fridays in odd weeks my day starts and ends at Pappa's." */
export function WeekdayRuleSheet({ open, onOpenChange, index }: WeekdayRuleSheetProps) {
  const places = useSettingsStore((s) => s.places);
  const rules = useSettingsStore((s) => s.weekdayRules);
  const setWeekdayRules = useSettingsStore((s) => s.setWeekdayRules);
  const existing = index === null ? null : (rules[index] ?? null);

  const [weekday, setWeekday] = useState<Weekday>(5);
  const [weeks, setWeeks] = useState<WeekParity>('all');
  const [placeId, setPlaceId] = useState('');
  const weeksLabelId = useId();

  useEffect(() => {
    if (!open) return;
    setWeekday(existing?.weekday ?? 5);
    setWeeks(existing?.weeks ?? 'all');
    setPlaceId(existing?.placeId ?? places.find((p) => p.icon === 'family')?.id ?? places[0]?.id ?? '');
  }, [open, existing, places]);

  const now = new Date();
  const thisWeek = isoWeek(now);
  const parityNow = weekParity(now) === 'even' ? 'partallsuke' : 'oddetallsuke';

  const save = () => {
    if (!placeId) return;
    const rule: WeekdayRule = { weekday, weeks, placeId };
    const others = rules.filter((_, i) => i !== index);
    // One rule per weekday and week parity: a new rule replaces an older one for the same days.
    const next = [...others.filter((r) => !(r.weekday === weekday && r.weeks === weeks)), rule];
    setWeekdayRules(next);
    toast.success(`${describeRuleLong(rule)}: ${places.find((p) => p.id === placeId)?.name ?? ''}`);
    onOpenChange(false);
  };

  const remove = () => {
    if (index === null) return;
    setWeekdayRules(rules.filter((_, i) => i !== index));
    toast('Den faste dagen er fjernet');
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={existing ? 'Endre fast dag' : 'Legg til fast dag'}
      description="Faste dager bestemmer hvor dagen starter og slutter, for eksempel hos pappa annenhver fredag."
      footer={
        <div className="flex flex-col-reverse gap-2 desktop:flex-row desktop:justify-between">
          {existing ? (
            <Button variant="ghost" icon={<Trash />} onClick={remove}>
              Fjern
            </Button>
          ) : (
            <span className="hidden desktop:block" />
          )}
          <div className="flex flex-col-reverse gap-2 desktop:flex-row">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Avbryt
            </Button>
            <Button type="submit" form={FORM_ID} disabled={!placeId}>
              Lagre
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={FORM_ID}
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Select
          label="Dag"
          value={String(weekday)}
          onChange={(event) => setWeekday(Number(event.target.value) as Weekday)}
          options={WEEKDAYS.map((day) => ({ value: String(day), label: capitalize(weekdayName(day)) }))}
        />
        <Field label="Hvilke uker" as="group" hint={`Nå er det uke ${thisWeek}, en ${parityNow}.`}>
          {(control) => (
            <SegmentedControl
              aria-labelledby={control['aria-labelledby'] ?? weeksLabelId}
              options={WEEK_OPTIONS}
              value={weeks}
              onChange={setWeeks}
            />
          )}
        </Field>
        <Select
          label="Sted"
          value={placeId}
          onChange={(event) => setPlaceId(event.target.value)}
          options={places.map((p) => ({ value: p.id, label: p.name }))}
        />
      </form>
    </Sheet>
  );
}
