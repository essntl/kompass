import { Chip, ChipGroup, Select, Switch } from '@/components/ui';
import {
  SORT_LABELS,
  TYPE_LABELS,
  type StudyFilters,
  type StudySort,
  type StudyTypeFilter,
} from '../logic/list';

const TYPES = Object.keys(TYPE_LABELS) as StudyTypeFilter[];
const SORTS = (Object.keys(SORT_LABELS) as StudySort[]).map((value) => ({ value, label: SORT_LABELS[value] }));
const ALL_TOWNS = '';

export interface StudyFilterBarProps {
  filters: StudyFilters;
  onChange: (patch: Partial<StudyFilters>) => void;
  towns: Array<{ town: string; count: number }>;
  /** Distance sorting needs a home address. */
  hasHome: boolean;
}

/** Type chips, place, sorting and "Bare de jeg kan komme inn på", all inline above the list. */
export function StudyFilterBar({ filters, onChange, towns, hasHome }: StudyFilterBarProps) {
  const sortOptions = SORTS.map((o) =>
    o.value === 'distance' && !hasHome ? { ...o, label: 'Avstand (mangler hjemadresse)', disabled: true } : o,
  );

  return (
    <div className="flex flex-col gap-3">
      <ChipGroup label="Type utdanning" layout="scroll">
        {TYPES.map((type) => (
          <Chip key={type} selected={filters.type === type} onClick={() => onChange({ type })}>
            {TYPE_LABELS[type]}
          </Chip>
        ))}
      </ChipGroup>

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Sted"
          value={filters.town ?? ALL_TOWNS}
          onChange={(event) => onChange({ town: event.target.value || null })}
          options={[
            { value: ALL_TOWNS, label: 'Alle steder' },
            ...towns.map((t) => ({ value: t.town, label: `${t.town} (${t.count})` })),
          ]}
        />
        <Select
          label="Sorter"
          value={filters.sort}
          onChange={(event) => onChange({ sort: event.target.value as StudySort })}
          options={sortOptions}
        />
      </div>

      <Switch
        label="Bare de jeg kan komme inn på"
        description="Viser bare tilbud der du er innenfor."
        checked={filters.reachableOnly}
        onCheckedChange={(reachableOnly) => onChange({ reachableOnly })}
      />
    </div>
  );
}
