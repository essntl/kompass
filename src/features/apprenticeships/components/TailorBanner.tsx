import { X } from 'lucide-react';
import { Button, Card, Chip, ChipGroup } from '@/components/ui';
import type { MatchCounts, TailorChips, TailorScope } from '../logic/match';
import type { StudentPath } from '../useMatches';

export interface TailorBannerProps {
  path: StudentPath;
  chips: TailorChips;
  scope: TailorScope;
  /** Labelled listings in the current view. */
  counts: MatchCounts | null;
  onChange: (chips: TailorChips) => void;
  /** Opens the programme picker. */
  onEdit: () => void;
}

function bannerTitle(path: StudentPath, scope: TailorScope): string {
  if (scope === 'area' && path.areaName) return `Viser læreplasser for Vg2 ${path.areaName}`;
  if (scope === 'programme' && path.programmeName) return `Viser læreplasser for Vg1 ${path.programmeName}`;
  return 'Viser alle læreplasser';
}

function countLine(counts: MatchCounts): string {
  const parts = [
    counts.strong ? `${counts.strong} passer for deg` : null,
    counts.partial ? `${counts.partial} passer delvis` : null,
  ].filter(Boolean);
  return parts.join(' · ');
}

/**
 * "Viser læreplasser for Vg2 Industriteknologi": what the list is tailored to, with the
 * tailoring as removable chips, "Endre" (opens the programme picker) and "Se alle".
 */
export function TailorBanner({ path, chips, scope, counts, onChange, onEdit }: TailorBannerProps) {
  if (!path.hasProgramme) {
    return (
      <Card className="flex flex-col gap-3 desktop:flex-row desktop:items-center desktop:justify-between">
        <div className="min-w-0">
          <p className="font-bold tracking-tight text-ink">Se læreplassene som passer for deg</p>
          <p className="text-small text-ink-2">Velg utdanningsprogram, så kommer læreplassene i ditt fag først.</p>
        </div>
        <Button variant="secondary" size="sm" className="shrink-0 self-start desktop:self-center" onClick={onEdit}>
          Velg utdanningsprogram
        </Button>
      </Card>
    );
  }

  const line = counts && scope !== 'all' ? countLine(counts) : '';

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0" aria-live="polite" aria-atomic>
          <p className="font-bold tracking-tight text-ink">{bannerTitle(path, scope)}</p>
          {scope === 'all' ? (
            <p className="text-small text-ink-2">De som passer for deg kommer først.</p>
          ) : line ? (
            <p className="nums text-small text-ink-2">{line}</p>
          ) : null}
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0"
          onClick={onEdit}
          aria-label="Endre utdanningsprogram og programområde"
        >
          Endre
        </Button>
      </div>

      <ChipGroup label="Tilpasset profilen din" className="mt-3 items-center">
        {chips.programme && path.programmeName ? (
          <Chip
            aria-label={`Fjern filteret Vg1 ${path.programmeName}`}
            onClick={() => onChange({ programme: false, area: false })}
            className="max-w-full"
          >
            <span className="truncate">Vg1 {path.programmeName}</span>
            <X aria-hidden className="-mr-1" />
          </Chip>
        ) : null}
        {chips.area && path.areaName ? (
          <Chip
            aria-label={`Fjern filteret Vg2 ${path.areaName}`}
            onClick={() => onChange({ programme: true, area: false })}
            className="max-w-full"
          >
            <span className="truncate">Vg2 {path.areaName}</span>
            <X aria-hidden className="-mr-1" />
          </Chip>
        ) : null}
        {scope === 'all' ? (
          <Button variant="ghost" size="sm" onClick={() => onChange({ programme: true, area: true })}>
            Vis bare de som passer
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => onChange({ programme: false, area: false })}>
            Se alle
          </Button>
        )}
      </ChipGroup>
    </Card>
  );
}
