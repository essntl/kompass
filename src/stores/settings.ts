import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Place,
  QuickLink,
  SavedPlace,
  StudentProfile,
  ThemeSetting,
  WalkPreset,
  WeekdayRule,
} from '@shared/types';
import { areasFor, findProgramme, findProgrammeByName } from '@shared/programmes';
import { SEED_HOME, SEED_JOB, SEED_PAPPA, SEED_SCHOOL, SEED_SCHOOL_NAME } from '@/data/seed/places';
import { DEFAULT_SCHOOL_ID, findSchool, findSchoolByName } from '@/data/seed/schools';
import { defaultPlace } from '@/lib/places';

export { placeForDate, ruleForDate, weekParity, isoWeekday, type PlacesState } from '@/lib/places';

/** Walking speeds in m/s, passed straight to Entur's `walkSpeed`. */
export const WALK_PRESETS: Record<Exclude<WalkPreset, 'custom'>, number> = {
  rolig: 1.0,
  normal: 1.3,
  rask: 1.7,
};
export const WALK_SPEED_MIN = 0.7;
export const WALK_SPEED_MAX = 2.2;

/** Default arrival window: 10–15 minutes before the first class. */
export const ARRIVAL_WINDOW = { min: 10, max: 15, target: 12 } as const;

export const ARRIVAL_MINUTES_MIN = 0;
export const ARRIVAL_MINUTES_MAX = 30;
export const DEFAULT_ARRIVAL_MINUTES = 15;
export const ARRIVAL_PRESETS = [5, 10, 15, 20, 30] as const;

/**
 * Turns the student's preferred arrival margin (0–30 minutes before class) into the
 * inclusive `{ min, max, target }` window used by trip planning.
 * Default 15 → `{ min: 10, max: 15, target: 12 }`.
 */
export function arrivalWindowFor(minutes: number): { min: number; max: number; target: number } {
  const max = Math.round(clamp(minutes, ARRIVAL_MINUTES_MIN, ARRIVAL_MINUTES_MAX));
  const spread = max >= 10 ? 5 : Math.floor(max * 0.6);
  const min = Math.max(0, max - spread);
  const target = Math.floor((min + max) / 2);
  return { min, max, target };
}

export const DEFAULT_QUICK_LINKS: QuickLink[] = [
  { id: 'ql-mail', label: 'Skole-e-post', url: 'https://outlook.office.com/mail/', icon: 'mail' },
  { id: 'ql-teams', label: 'Teams', url: 'https://teams.microsoft.com/', icon: 'users' },
  { id: 'ql-visma', label: 'Visma InSchool', url: 'https://kuben-vgs.inschool.visma.no/', icon: 'school' },
  { id: 'ql-vilbli', label: 'vilbli.no', url: 'https://www.vilbli.no/', icon: 'compass' },
];

/** Id of the "Hjemme" place created from the old single `home` (and in the seed). */
export const HOME_PLACE_ID = 'place-home';

/** Demo places: home is the default, Pappa every other Friday, the weekend job. */
export const SEED_PLACES: SavedPlace[] = [
  { id: HOME_PLACE_ID, name: 'Hjemme', icon: 'home', place: SEED_HOME },
  { id: 'place-pappa', name: 'Pappa', icon: 'family', place: SEED_PAPPA },
  { id: 'place-jobb', name: 'Jobb', icon: 'work', place: SEED_JOB },
];
export const SEED_WEEKDAY_RULES: WeekdayRule[] = [
  { weekday: 5, placeId: 'place-pappa', weeks: 'odd' },
];

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Sara Nilsen',
  year: 'Vg1',
  programme: 'Teknologi- og industrifag',
  programmeId: 'tp',
  areaId: 'tp-industriteknologi',
  schoolId: DEFAULT_SCHOOL_ID,
};

export interface SettingsState {
  profile: StudentProfile;
  schoolName: string;
  school: Place | null;
  /** Always the default saved place's `place` (null when no places are saved). */
  home: Place | null;
  places: SavedPlace[];
  defaultPlaceId: string | null;
  weekdayRules: WeekdayRule[];
  walkPreset: WalkPreset;
  /** m/s */
  walkSpeed: number;
  /** Preferred arrival margin in minutes before class (0–30, default 15). */
  arrivalMinutes: number;
  theme: ThemeSetting;
  quickLinks: QuickLink[];

  /**
   * Plain patch. Changing `programme` (the name) without `programmeId` re-derives the id
   * from the catalogue and clears `areaId` when the programme changed.
   */
  setProfile: (patch: Partial<StudentProfile>) => void;
  /** Sets programme id, name and Vg2 area. An area outside the programme becomes null. Unknown ids are ignored. */
  setProgramme: (programmeId: string, areaId: string | null) => void;
  /** Picks a school from the list: sets `profile.schoolId`, `school` and `schoolName`. Unknown ids are ignored. */
  setSchoolById: (id: string) => void;
  /** A school typed in by hand; clears `profile.schoolId`. */
  setSchool: (place: Place | null, name?: string) => void;
  /**
   * Updates the default place's address (creates "Hjemme" when no place exists).
   * `null` removes the default place; the first remaining place becomes the default.
   */
  setHome: (place: Place | null) => void;
  /** The first place added becomes the default. */
  addPlace: (place: Omit<SavedPlace, 'id'>) => SavedPlace;
  updatePlace: (id: string, patch: Partial<Omit<SavedPlace, 'id'>>) => void;
  /** Also removes its weekday rules; a removed default passes to the first remaining place. */
  removePlace: (id: string) => void;
  setDefaultPlace: (id: string) => void;
  /** Replaces all rules. Rules for unknown places are dropped. */
  setWeekdayRules: (rules: WeekdayRule[]) => void;
  /** Picking a preset also sets `walkSpeed`. */
  setWalkPreset: (preset: Exclude<WalkPreset, 'custom'>) => void;
  /** Moving the slider sets the speed and switches the preset to 'custom' unless it matches one. */
  setWalkSpeed: (speed: number) => void;
  /** Sets how many minutes before class the student wants to arrive (clamped to 0–30). */
  setArrivalMinutes: (minutes: number) => void;
  setTheme: (theme: ThemeSetting) => void;
  addQuickLink: (link: Omit<QuickLink, 'id'>) => void;
  updateQuickLink: (id: string, patch: Partial<Omit<QuickLink, 'id'>>) => void;
  removeQuickLink: (id: string) => void;
  resetQuickLinks: () => void;
  /** Back to the demo defaults (used by "Tilbakestill demodata"). */
  reset: () => void;
}

/** "VG1" / "vg1" → "Vg1", the official spelling. Anything else is left as typed. */
export function normaliseYear(year: string): string {
  const match = /^\s*vg\s*([1-3])\s*$/i.exec(year);
  return match ? `Vg${match[1]}` : year;
}

const defaults = () => ({
  profile: { ...DEFAULT_PROFILE },
  schoolName: SEED_SCHOOL_NAME,
  school: SEED_SCHOOL,
  home: SEED_HOME,
  places: SEED_PLACES.map((p) => ({ ...p })),
  defaultPlaceId: HOME_PLACE_ID as string | null,
  weekdayRules: SEED_WEEKDAY_RULES.map((r) => ({ ...r })),
  walkPreset: 'normal' as WalkPreset,
  walkSpeed: WALK_PRESETS.normal,
  arrivalMinutes: DEFAULT_ARRIVAL_MINUTES,
  theme: 'system' as ThemeSetting,
  quickLinks: DEFAULT_QUICK_LINKS,
});

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Keeps `defaultPlaceId` valid and `home` equal to the default place. */
function withPlaces(places: SavedPlace[], defaultPlaceId: string | null, rules?: WeekdayRule[]) {
  const fallback = defaultPlace({ places, defaultPlaceId });
  const ids = new Set(places.map((p) => p.id));
  return {
    places,
    defaultPlaceId: fallback?.id ?? null,
    home: fallback?.place ?? null,
    ...(rules ? { weekdayRules: rules.filter((r) => ids.has(r.placeId)) } : {}),
  };
}

/** A programme area is valid for a programme when it is one of its own or crossover areas. */
function validArea(programmeId: string, areaId: string | null | undefined): string | null {
  if (!areaId) return null;
  return areasFor(programmeId).some((a) => a.id === areaId) ? areaId : null;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaults(),

      setProfile: (patch) =>
        set((s) => {
          const next = { ...s.profile, ...patch };
          if (patch.programme !== undefined && patch.programmeId === undefined) {
            const programmeId = findProgrammeByName(patch.programme)?.id ?? '';
            if (programmeId !== s.profile.programmeId) {
              next.programmeId = programmeId;
              next.areaId = patch.areaId ?? null;
            }
          }
          return { profile: next };
        }),
      setProgramme: (programmeId, areaId) => {
        const programme = findProgramme(programmeId);
        if (!programme) return;
        set((s) => ({
          profile: {
            ...s.profile,
            programmeId,
            programme: programme.name,
            areaId: validArea(programmeId, areaId),
          },
        }));
      },
      setSchoolById: (id) => {
        const school = findSchool(id);
        if (!school) return;
        set((s) => ({
          school: school.place,
          schoolName: school.name,
          profile: { ...s.profile, schoolId: school.id },
        }));
      },
      setSchool: (place, name) =>
        set((s) => ({
          school: place,
          schoolName: name ?? s.schoolName,
          profile: { ...s.profile, schoolId: null },
        })),
      setHome: (place) => {
        const { places, defaultPlaceId, weekdayRules } = get();
        const current = defaultPlace({ places, defaultPlaceId });
        if (place === null) {
          if (!current) return;
          set(withPlaces(places.filter((p) => p.id !== current.id), null, weekdayRules));
        } else if (current) {
          set(withPlaces(places.map((p) => (p.id === current.id ? { ...p, place } : p)), current.id));
        } else {
          const id = places.some((p) => p.id === HOME_PLACE_ID) ? crypto.randomUUID() : HOME_PLACE_ID;
          set(withPlaces([...places, { id, name: 'Hjemme', icon: 'home', place }], id));
        }
      },
      addPlace: (input) => {
        const created: SavedPlace = { ...input, id: crypto.randomUUID() };
        const { places, defaultPlaceId } = get();
        set(withPlaces([...places, created], defaultPlaceId ?? created.id));
        return created;
      },
      updatePlace: (id, patch) => {
        const { places, defaultPlaceId } = get();
        set(withPlaces(places.map((p) => (p.id === id ? { ...p, ...patch, id } : p)), defaultPlaceId));
      },
      removePlace: (id) => {
        const { places, defaultPlaceId, weekdayRules } = get();
        set(
          withPlaces(
            places.filter((p) => p.id !== id),
            defaultPlaceId === id ? null : defaultPlaceId,
            weekdayRules,
          ),
        );
      },
      setDefaultPlace: (id) => {
        const { places } = get();
        if (!places.some((p) => p.id === id)) return;
        set(withPlaces(places, id));
      },
      setWeekdayRules: (rules) => {
        const { places, defaultPlaceId } = get();
        set(withPlaces(places, defaultPlaceId, rules));
      },
      setWalkPreset: (preset) => set({ walkPreset: preset, walkSpeed: WALK_PRESETS[preset] }),
      setWalkSpeed: (speed) => {
        const walkSpeed = Math.round(clamp(speed, WALK_SPEED_MIN, WALK_SPEED_MAX) * 10) / 10;
        const match = (Object.keys(WALK_PRESETS) as Array<keyof typeof WALK_PRESETS>).find(
          (key) => WALK_PRESETS[key] === walkSpeed,
        );
        set({ walkSpeed, walkPreset: match ?? 'custom' });
      },
      setArrivalMinutes: (minutes) =>
        set({ arrivalMinutes: Math.round(clamp(minutes, ARRIVAL_MINUTES_MIN, ARRIVAL_MINUTES_MAX)) }),
      setTheme: (theme) => set({ theme }),
      addQuickLink: (link) =>
        set((s) => ({ quickLinks: [...s.quickLinks, { ...link, id: crypto.randomUUID() }] })),
      updateQuickLink: (id, patch) =>
        set((s) => ({
          quickLinks: s.quickLinks.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        })),
      removeQuickLink: (id) =>
        set((s) => ({ quickLinks: s.quickLinks.filter((l) => l.id !== id) })),
      resetQuickLinks: () => set({ quickLinks: DEFAULT_QUICK_LINKS }),
      reset: () => set(defaults()),
    }),
    // The inline script in index.html reads `state.theme` from this key.
    {
      name: 'kompass:settings',
      version: 3,
      migrate: (persisted, version) => migrateSettings(persisted, version) as SettingsState,
    },
  ),
);

/** The persisted shape of every version up to now (data fields only). */
type PersistedSettings = Partial<Omit<SettingsState, 'profile'>> & {
  profile?: Partial<StudentProfile>;
};

/**
 * Brings persisted settings from an older version up to the current one. Pure (exported
 * for tests).
 * - v1 → v2: the school year "VG1" becomes "Vg1".
 * - v2 → v3: the single `home` becomes the default saved place "Hjemme" (the demo places
 *   "Pappa" and "Jobb" and their rule are added beside it); `programmeId`, `areaId` and
 *   `schoolId` are derived from the stored programme and school names.
 */
export function migrateSettings(persisted: unknown, version: number): PersistedSettings {
  const state: PersistedSettings = { ...((persisted as PersistedSettings | undefined) ?? {}) };

  if (version < 2 && state.profile?.year !== undefined) {
    state.profile = { ...state.profile, year: normaliseYear(state.profile.year) };
  }

  if (version < 3) {
    const profile = state.profile ?? {};
    const programme = findProgrammeByName(profile.programme);
    const programmeId = programme?.id ?? '';
    const school = findSchoolByName(state.schoolName);
    state.profile = {
      ...DEFAULT_PROFILE,
      ...profile,
      programmeId,
      areaId: programmeId === DEFAULT_PROFILE.programmeId ? DEFAULT_PROFILE.areaId : null,
      schoolId: school?.id ?? null,
    };

    // Without a home address there is nothing to keep, and the demo extras would silently
    // become the default, so the student starts with no places.
    const home = state.home ?? null;
    const places: SavedPlace[] = home
      ? [
          { id: HOME_PLACE_ID, name: 'Hjemme', icon: 'home', place: home },
          ...SEED_PLACES.filter((p) => p.id !== HOME_PLACE_ID).map((p) => ({ ...p })),
        ]
      : [];
    Object.assign(
      state,
      withPlaces(places, home ? HOME_PLACE_ID : null, SEED_WEEKDAY_RULES.map((r) => ({ ...r }))),
    );
  }

  return state;
}
