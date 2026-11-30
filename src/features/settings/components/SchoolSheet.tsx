import { useMemo } from 'react';
import { Sheet, useIsDesktop } from '@/components/ui';
import { useSettingsStore } from '@/stores/settings';
import { schoolGroups } from '../logic/picker';
import { PICKER_SHEET_HEIGHT, SearchList } from './SearchList';

export interface SchoolSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Picks the school from the list; schools with the student's programme come first. */
export function SchoolSheet({ open, onOpenChange }: SchoolSheetProps) {
  const isDesktop = useIsDesktop();
  const programmeId = useSettingsStore((s) => s.profile.programmeId);
  const schoolId = useSettingsStore((s) => s.profile.schoolId);
  const setSchoolById = useSettingsStore((s) => s.setSchoolById);
  const groups = useMemo(() => schoolGroups(programmeId), [programmeId]);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Velg skole"
      description="Videregående skoler i Oslo og Akershus"
      className={PICKER_SHEET_HEIGHT}
    >
      <SearchList
        groups={groups}
        value={schoolId}
        searchLabel="Søk etter skole eller sted"
        listLabel="Skoler"
        placeholder="For eksempel Kuben eller Lillestrøm"
        autoFocus={isDesktop}
        onSelect={(id) => {
          setSchoolById(id);
          onOpenChange(false);
        }}
      />
    </Sheet>
  );
}
