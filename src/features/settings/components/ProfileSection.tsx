import { useState } from 'react';
import { findArea, findProgramme } from '@shared/programmes';
import { Input, Select } from '@/components/ui';
import { findSchool } from '@/data/seed/schools';
import { useSettingsStore } from '@/stores/settings';
import { ProgrammeSheet, type ProgrammeStep } from './ProgrammeSheet';
import { PickerField } from './PickerField';
import { SchoolSheet } from './SchoolSheet';
import { SettingsGroup } from './SettingsGroup';

const YEARS = [
  { value: 'Vg1', label: 'Vg1' },
  { value: 'Vg2', label: 'Vg2' },
  { value: 'Vg3', label: 'Vg3' },
];

/**
 * Profile and school. Programme, Vg2 area and school are picked from searchable lists
 * (`@shared/programmes`, `@/data/seed/schools`), never typed, so Lærlingplass and the
 * travel planner can rely on them.
 */
export function ProfileSection() {
  const profile = useSettingsStore((s) => s.profile);
  const setProfile = useSettingsStore((s) => s.setProfile);
  const schoolName = useSettingsStore((s) => s.schoolName);
  const school = useSettingsStore((s) => s.school);
  const [programmeSheet, setProgrammeSheet] = useState<ProgrammeStep | null>(null);
  const [schoolOpen, setSchoolOpen] = useState(false);

  const years = YEARS.some((y) => y.value === profile.year)
    ? YEARS
    : [...YEARS, { value: profile.year, label: profile.year }];

  const programme = findProgramme(profile.programmeId);
  const area = programme ? findArea(profile.areaId) : undefined;
  const listedSchool = findSchool(profile.schoolId);
  // A programme typed in before the lists existed is still shown, so nothing looks lost.
  const programmeValue = programme?.name ?? (profile.programme.trim() || null);

  return (
    <>
      <SettingsGroup title="Profil">
        <Input
          label="Navn"
          value={profile.name}
          autoComplete="name"
          onChange={(event) => setProfile({ name: event.target.value })}
        />
        <Select
          label="Trinn"
          value={profile.year}
          options={years}
          onChange={(event) => setProfile({ year: event.target.value })}
        />
        <PickerField
          label="Utdanningsprogram"
          value={programmeValue}
          placeholder="Velg utdanningsprogram"
          hint={programme ? undefined : 'Velg fra lista, så ser du læreplassene som passer for deg.'}
          onOpen={() => setProgrammeSheet('programme')}
        />
        <PickerField
          label="Programområde på Vg2"
          value={area ? area.name : programme ? 'Ikke bestemt ennå' : null}
          placeholder="Velg utdanningsprogram først"
          hint="Lærlingplass viser læreplassene i dette området først."
          disabled={!programme}
          onOpen={() => setProgrammeSheet('area')}
        />
      </SettingsGroup>

      <SettingsGroup
        title="Skole"
        footer="Du velger skolen én gang. Timer uten eget sted regnes som timer på skolen."
      >
        <PickerField
          label="Skole"
          value={listedSchool?.name ?? (schoolName.trim() || null)}
          detail={listedSchool?.place.label ?? school?.label}
          placeholder="Velg skole"
          hint={listedSchool ? undefined : 'Velg skolen din fra lista.'}
          onOpen={() => setSchoolOpen(true)}
        />
      </SettingsGroup>

      <ProgrammeSheet
        open={programmeSheet !== null}
        onOpenChange={(open) => !open && setProgrammeSheet(null)}
        startAt={programmeSheet ?? 'programme'}
      />
      <SchoolSheet open={schoolOpen} onOpenChange={setSchoolOpen} />
    </>
  );
}
