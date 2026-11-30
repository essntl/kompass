import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { findProgramme } from '@shared/programmes';
import { Button, Sheet, useIsDesktop } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { areaGroups, NO_AREA_ID, programmeGroups } from '../logic/picker';
import { PICKER_SHEET_HEIGHT, SearchList } from './SearchList';

export type ProgrammeStep = 'programme' | 'area';

export interface ProgrammeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where the sheet opens; "area" falls back to "programme" without a programme. */
  startAt?: ProgrammeStep;
}

/**
 * Picks the education programme and then the Vg2 area, in one sheet with two steps.
 * Choosing a programme saves it at once (with no area, unless it is the same programme),
 * so closing the sheet halfway never loses the choice; the area step then finishes it.
 * Used by Innstillinger and by "Endre" on Lærlingplass.
 */
export function ProgrammeSheet({ open, onOpenChange, startAt = 'programme' }: ProgrammeSheetProps) {
  const isDesktop = useIsDesktop();
  const programmeId = useSettingsStore((s) => s.profile.programmeId);
  const areaId = useSettingsStore((s) => s.profile.areaId);
  const setProgramme = useSettingsStore((s) => s.setProgramme);
  const programme = findProgramme(programmeId);
  const [step, setStep] = useState<ProgrammeStep>(startAt);

  // Every time the sheet opens it starts where the caller asked.
  useEffect(() => {
    if (open) setStep(startAt === 'area' && programme ? 'area' : 'programme');
    // The programme only matters at the moment the sheet opens, so it is not a dependency.
  }, [open, startAt]);

  const programmes = useMemo(() => programmeGroups(), []);
  const areas = useMemo(() => areaGroups(programmeId), [programmeId]);

  const showArea = step === 'area' && programme !== undefined;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={showArea ? 'Velg programområde på Vg2' : 'Velg utdanningsprogram'}
      description={showArea ? `Etter Vg1 ${programme.name}` : 'Programmet du går på i Vg1'}
      className={PICKER_SHEET_HEIGHT}
    >
      {showArea ? (
        <div className="flex flex-col gap-1">
          <Button
            variant="ghost"
            size="sm"
            icon={<ArrowLeft />}
            className="-ml-2 self-start"
            onClick={() => setStep('programme')}
          >
            Bytt utdanningsprogram
          </Button>
          <SearchList
            key="area"
            groups={areas}
            value={areaId ?? NO_AREA_ID}
            // A new programme has no area yet: start at the top, not at "Ikke bestemt ennå".
            scrollToValue={areaId !== null}
            searchLabel="Søk etter programområde eller lærefag"
            listLabel="Programområder på Vg2"
            placeholder="For eksempel elektriker"
            autoFocus={isDesktop}
            onSelect={(id) => {
              setProgramme(programmeId, id === NO_AREA_ID ? null : id);
              onOpenChange(false);
            }}
          />
        </div>
      ) : (
        <SearchList
          key="programme"
          groups={programmes}
          value={programme ? programmeId : null}
          searchLabel="Søk etter utdanningsprogram eller lærefag"
          listLabel="Utdanningsprogrammer"
          placeholder="For eksempel elektro eller kokk"
          autoFocus={isDesktop}
          onSelect={(id) => {
            // Same programme: keep the area. Another: the area is chosen next.
            setProgramme(id, id === programmeId ? areaId : null);
            setStep('area');
          }}
        />
      )}
    </Sheet>
  );
}
