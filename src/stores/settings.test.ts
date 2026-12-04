import { beforeEach, describe, expect, it } from 'vitest';
import { SEED_HOME, SEED_SCHOOL, SEED_SCHOOL_NAME } from '@/data/seed/places';
import { findSchool } from '@/data/seed/schools';
import {
  ARRIVAL_WINDOW,
  DEFAULT_ARRIVAL_MINUTES,
  DEFAULT_PROFILE,
  HOME_PLACE_ID,
  SEED_PLACES,
  arrivalWindowFor,
  migrateSettings,
  placeForDate,
  useSettingsStore,
} from './settings';

const settings = () => useSettingsStore.getState();
const OTHER = { label: 'Storgata 1, Oslo', lat: 59.913, lon: 10.75 };

beforeEach(() => settings().reset());

describe('settings defaults', () => {
  it('seed Sara at Kuben with three places and home as the default', () => {
    expect(settings().profile).toEqual(DEFAULT_PROFILE);
    expect(settings().profile.schoolId).toBe('kuben');
    expect(settings().places.map((p) => p.name)).toEqual(['Hjemme', 'Pappa', 'Jobb']);
    expect(settings().defaultPlaceId).toBe(HOME_PLACE_ID);
    expect(settings().home).toEqual(SEED_HOME);
    expect(settings().arrivalMinutes).toBe(DEFAULT_ARRIVAL_MINUTES);
  });

  it('send Sara to Pappa on odd-week Fridays only', () => {
    expect(placeForDate(settings(), '2026-11-20')?.name).toBe('Pappa');
    expect(placeForDate(settings(), '2026-11-27')?.name).toBe('Hjemme');
  });

  it('maps arrivalMinutes into sensible arrival windows and clamps out-of-range inputs', () => {
    expect(arrivalWindowFor(15)).toEqual(ARRIVAL_WINDOW);
    expect(arrivalWindowFor(5)).toEqual({ min: 2, max: 5, target: 3 });
    expect(arrivalWindowFor(10)).toEqual({ min: 5, max: 10, target: 7 });
    expect(arrivalWindowFor(20)).toEqual({ min: 15, max: 20, target: 17 });
    expect(arrivalWindowFor(30)).toEqual({ min: 25, max: 30, target: 27 });
    expect(arrivalWindowFor(0)).toEqual({ min: 0, max: 0, target: 0 });

    settings().setArrivalMinutes(5);
    expect(settings().arrivalMinutes).toBe(5);
    settings().setArrivalMinutes(45);
    expect(settings().arrivalMinutes).toBe(30);
    settings().setArrivalMinutes(-4);
    expect(settings().arrivalMinutes).toBe(0);
    settings().reset();
    expect(settings().arrivalMinutes).toBe(15);
  });
});

describe('profile actions', () => {
  it('setProgramme syncs the name and validates the area', () => {
    settings().setProgramme('el', 'el-elenergi-ekom');
    expect(settings().profile).toMatchObject({
      programmeId: 'el',
      programme: 'Elektro og datateknologi',
      areaId: 'el-elenergi-ekom',
    });
    settings().setProgramme('el', 'tp-industriteknologi'); // crossover: allowed
    expect(settings().profile.areaId).toBe('tp-industriteknologi');
    settings().setProgramme('el', 'rm-baker-konditor'); // not reachable
    expect(settings().profile.areaId).toBeNull();
    settings().setProgramme('nope', null);
    expect(settings().profile.programmeId).toBe('el');
  });

  it('setProfile with a programme name re-derives the id', () => {
    settings().setProfile({ programme: 'Restaurant- og matfag' });
    expect(settings().profile).toMatchObject({ programmeId: 'rm', areaId: null });
    settings().setProfile({ programme: 'Noe annet' });
    expect(settings().profile).toMatchObject({ programme: 'Noe annet', programmeId: '' });
    settings().setProfile({ name: 'Test' });
    expect(settings().profile.programme).toBe('Noe annet');
  });

  it('setSchoolById sets the place, the name and the id', () => {
    settings().setSchoolById('etterstad');
    const etterstad = findSchool('etterstad')!;
    expect(settings().school).toEqual(etterstad.place);
    expect(settings().schoolName).toBe(etterstad.name);
    expect(settings().profile.schoolId).toBe('etterstad');
    settings().setSchoolById('nope');
    expect(settings().profile.schoolId).toBe('etterstad');
  });

  it('a hand-typed school clears the school id', () => {
    settings().setSchool(OTHER, 'Min skole');
    expect(settings().profile.schoolId).toBeNull();
    expect(settings().schoolName).toBe('Min skole');
  });
});

describe('saved places', () => {
  it('setHome updates the default place and keeps home in sync', () => {
    settings().setHome(OTHER);
    expect(settings().home).toEqual(OTHER);
    expect(settings().places.find((p) => p.id === HOME_PLACE_ID)?.place).toEqual(OTHER);

    settings().setDefaultPlace('place-pappa');
    settings().setHome(SEED_HOME);
    expect(settings().places.find((p) => p.id === 'place-pappa')?.place).toEqual(SEED_HOME);
    expect(settings().home).toEqual(SEED_HOME);
  });

  it('setHome(null) removes the default place and its rules', () => {
    settings().setDefaultPlace('place-pappa');
    settings().setHome(null);
    expect(settings().places.some((p) => p.id === 'place-pappa')).toBe(false);
    expect(settings().weekdayRules).toEqual([]);
    expect(settings().defaultPlaceId).toBe(HOME_PLACE_ID);
    expect(settings().home).toEqual(SEED_HOME);
  });

  it('creates "Hjemme" when setting home without places', () => {
    for (const p of [...settings().places]) settings().removePlace(p.id);
    expect(settings().home).toBeNull();
    expect(settings().defaultPlaceId).toBeNull();
    settings().setHome(OTHER);
    expect(settings().places).toHaveLength(1);
    expect(settings().places[0]).toMatchObject({ id: HOME_PLACE_ID, name: 'Hjemme', place: OTHER });
    expect(settings().home).toEqual(OTHER);
  });

  it('adds, updates and removes places', () => {
    const dorm = settings().addPlace({ name: 'Hybel', icon: 'dorm', place: OTHER });
    expect(settings().places).toContainEqual(dorm);
    expect(settings().defaultPlaceId).toBe(HOME_PLACE_ID);

    settings().updatePlace(dorm.id, { name: 'Hybelen', id: 'ignored' } as never);
    expect(settings().places.find((p) => p.id === dorm.id)?.name).toBe('Hybelen');

    settings().setDefaultPlace(dorm.id);
    expect(settings().home).toEqual(OTHER);
    settings().removePlace(dorm.id);
    expect(settings().defaultPlaceId).toBe(HOME_PLACE_ID);
    expect(settings().home).toEqual(SEED_HOME);
  });

  it('updating the default place moves home with it', () => {
    settings().updatePlace(HOME_PLACE_ID, { place: OTHER });
    expect(settings().home).toEqual(OTHER);
  });

  it('ignores an unknown default and drops rules for unknown places', () => {
    settings().setDefaultPlace('nope');
    expect(settings().defaultPlaceId).toBe(HOME_PLACE_ID);
    settings().setWeekdayRules([
      { weekday: 1, placeId: 'place-jobb', weeks: 'all' },
      { weekday: 2, placeId: 'nope', weeks: 'all' },
    ]);
    expect(settings().weekdayRules).toEqual([{ weekday: 1, placeId: 'place-jobb', weeks: 'all' }]);
    settings().removePlace('place-jobb');
    expect(settings().weekdayRules).toEqual([]);
  });
});

describe('migrateSettings', () => {
  const v2 = () => ({
    profile: { name: 'Ola', year: 'Vg2', programme: 'Teknologi- og industrifag' },
    schoolName: SEED_SCHOOL_NAME,
    school: SEED_SCHOOL,
    home: OTHER,
    walkPreset: 'rask',
    walkSpeed: 1.7,
    theme: 'dark',
    quickLinks: [],
  });

  it('turns the old home into the default place "Hjemme" and keeps everything else', () => {
    const state = migrateSettings(v2(), 2);
    expect(state.places?.[0]).toEqual({ id: HOME_PLACE_ID, name: 'Hjemme', icon: 'home', place: OTHER });
    expect(state.places?.map((p) => p.name)).toEqual(SEED_PLACES.map((p) => p.name));
    expect(state.defaultPlaceId).toBe(HOME_PLACE_ID);
    expect(state.home).toEqual(OTHER);
    expect(state.weekdayRules?.every((r) => state.places?.some((p) => p.id === r.placeId))).toBe(true);
    expect(state).toMatchObject({ walkPreset: 'rask', walkSpeed: 1.7, theme: 'dark', quickLinks: [] });
  });

  it('derives programme, area and school ids from the stored names', () => {
    const state = migrateSettings(v2(), 2);
    expect(state.profile).toEqual({
      name: 'Ola',
      year: 'Vg2',
      programme: 'Teknologi- og industrifag',
      programmeId: 'tp',
      areaId: 'tp-industriteknologi',
      schoolId: 'kuben',
    });
  });

  it('leaves unknown programmes and schools without ids', () => {
    const old = { ...v2(), profile: { name: 'Ola', year: 'Vg1', programme: 'Elektro og datateknologi' }, schoolName: 'Min skole' };
    const state = migrateSettings(old, 2);
    expect(state.profile).toMatchObject({ programmeId: 'el', areaId: null, schoolId: null });
    const free = migrateSettings({ ...old, profile: { ...old.profile, programme: 'Eget løp' } }, 2);
    expect(free.profile).toMatchObject({ programme: 'Eget løp', programmeId: '', areaId: null });
  });

  it('starts without places when there was no home', () => {
    const state = migrateSettings({ ...v2(), home: null }, 2);
    expect(state.places).toEqual([]);
    expect(state.defaultPlaceId).toBeNull();
    expect(state.home).toBeNull();
    expect(state.weekdayRules).toEqual([]);
  });

  it('still applies the v1 year fix', () => {
    const state = migrateSettings({ ...v2(), profile: { name: 'Ola', year: 'VG1', programme: '' } }, 1);
    expect(state.profile?.year).toBe('Vg1');
  });

  it('copes with an empty persisted state', () => {
    const state = migrateSettings(undefined, 0);
    expect(state.profile?.name).toBe(DEFAULT_PROFILE.name);
    expect(state.places).toEqual([]);
  });

  it('does not touch current-version state', () => {
    const current = { ...v2(), places: [], defaultPlaceId: null, weekdayRules: [] };
    expect(migrateSettings(current, 3)).toEqual(current);
  });
});
