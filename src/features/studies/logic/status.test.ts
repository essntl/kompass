import { describe, expect, it } from 'vitest';
import { findStudy, type Study } from '@/data/seed/studies';
import {
  assessStudy,
  checkRequirements,
  formatGrade,
  isRelevant,
  laterStep,
  levelFromYear,
  pathMark,
  programmesReaching,
  statusRank,
  type StudentContext,
} from './status';

/** A Vg1 student on Teknologi- og industrifag who wants Industriteknologi. */
const SARA: StudentContext = { programmeId: 'tp', areaId: 'tp-industriteknologi', withPabygg: false, level: 1 };
/** The same student a year later. */
const SARA_VG2: StudentContext = { ...SARA, level: 2 };

function study(id: string): Study {
  const s = findStudy(id);
  if (!s) throw new Error(`missing ${id}`);
  return s;
}

/** A Vg2 offer the student can apply for now, with a given cut-off, for the threshold tests. */
function withCutoff(cutoff: number | null): Study {
  return { ...study('vg2-kuben-tp-industriteknologi'), cutoff };
}

describe('checkRequirements', () => {
  it('opens Vg2 areas of the own programme and its kryssløp', () => {
    expect(programmesReaching('el-automatisering')).toEqual(expect.arrayContaining(['el', 'tp']));
    expect(checkRequirements(study('vg2-kuben-tp-industriteknologi'), SARA)).toEqual({ met: true });
    expect(checkRequirements(study('vg2-bleiker-el-automatisering'), SARA)).toEqual({ met: true });
  });

  it('names the Vg1 that is missing', () => {
    expect(checkRequirements(study('vg2-ulsrud-hs-helsearbeiderfag'), SARA)).toEqual({
      met: false,
      reason: 'Krever Vg1 Helse- og oppvekstfag',
    });
  });

  it('treats studies that need generell studiekompetanse as a later step: after påbygg', () => {
    const nursing = study('hu-oslomet-sykepleie');
    expect(checkRequirements(nursing, SARA)).toEqual({ met: false, reason: 'Etter påbygg', later: 'pabygg' });
    expect(checkRequirements(nursing, { ...SARA, withPabygg: true })).toEqual({ met: true });
  });

  it('treats Y-veien and fagskole as after fagbrev on the matching trade path, without påbygg', () => {
    const yvei = study('yv-oslomet-maskin');
    expect(checkRequirements(yvei, SARA)).toEqual({ met: false, reason: 'Etter fagbrev', later: 'fagbrev' });
    // Påbygg does not replace the fagbrev.
    expect(checkRequirements(yvei, { ...SARA, withPabygg: true }).later).toBe('fagbrev');
    expect(checkRequirements(yvei, { ...SARA, programmeId: 'hs' })).toEqual({
      met: false,
      reason: 'Krever relevant fagbrev',
    });
    expect(checkRequirements(study('fs-oslo-elkraft'), SARA)).toEqual({ met: false, reason: 'Krever relevant fagbrev' });
    expect(checkRequirements(study('fs-oslo-maskinteknikk'), SARA).later).toBe('fagbrev');
    expect(checkRequirements(study('fs-oslo-maskinteknikk'), { ...SARA, level: 4 })).toEqual({ met: true });
  });

  it('puts Vg3 påbygg and Vg3 in school after Vg2', () => {
    const pabygg = study('vg3-kuben-pabygg');
    expect(checkRequirements(pabygg, SARA)).toEqual({ met: false, reason: 'Etter Vg2', later: 'vg2' });
    expect(checkRequirements(pabygg, SARA_VG2)).toEqual({ met: true });
    const hs: StudentContext = { programmeId: 'hs', areaId: 'hs-helseservicefag', withPabygg: false, level: 1 };
    expect(checkRequirements(study('vg3-mailand-helsesekretaer'), hs).later).toBe('vg2');
    expect(checkRequirements(study('vg3-mailand-helsesekretaer'), { ...hs, level: 2 })).toEqual({ met: true });
    // The wrong Vg2 area is a different path, whatever the level.
    expect(checkRequirements(study('vg3-mailand-helsesekretaer'), SARA_VG2)).toEqual({
      met: false,
      reason: 'Krever Vg2 Helseservicefag',
    });
  });

  it('needs the right trade first, then a fagbrev, for yrkesfaglærer', () => {
    const teacher = study('hu-oslomet-yrkesfaglaerer-tp');
    expect(checkRequirements(teacher, SARA).later).toBe('fagbrev');
    expect(checkRequirements(teacher, { ...SARA, withPabygg: true }).later).toBe('fagbrev');
    expect(checkRequirements(teacher, { ...SARA, level: 4 }).later).toBe('pabygg');
    expect(checkRequirements(teacher, { ...SARA, level: 4, withPabygg: true }).met).toBe(true);
    expect(checkRequirements(teacher, { programmeId: 'el', areaId: null, withPabygg: true }).reason).toBe(
      'Krever fagbrev fra Teknologi- og industrifag',
    );
  });
});

describe('levels and later steps', () => {
  it('reads the level from the year', () => {
    expect(levelFromYear('Vg1')).toBe(1);
    expect(levelFromYear('vg2')).toBe(2);
    expect(levelFromYear('Vg3')).toBe(3);
    expect(levelFromYear('')).toBe(1);
    expect(levelFromYear(undefined)).toBe(1);
  });

  it('knows which step each kind of offer comes after', () => {
    expect(laterStep(study('vg2-kuben-tp-industriteknologi'), 1)).toBeNull();
    expect(laterStep(study('vg3-kuben-pabygg'), 1)).toBe('vg2');
    expect(laterStep(study('vg3-kuben-pabygg'), 2)).toBeNull();
    expect(laterStep(study('fs-viken-automatisering'), 2)).toBe('fagbrev');
    expect(laterStep(study('yv-usn-maskin'), 3)).toBe('fagbrev');
    expect(laterStep(study('hu-uio-informatikk'), 4)).toBe('pabygg');
  });
});

describe('assessStudy', () => {
  it('is "Utenfor" with the reason when the path is different, whatever the average', () => {
    const a = assessStudy(study('vg2-ulsrud-hs-helsearbeiderfag'), 6, SARA);
    expect(a).toMatchObject({ status: 'utenfor', label: 'Utenfor', detail: 'Krever Vg1 Helse- og oppvekstfag', diff: null });
    expect(a.note).toBeUndefined();
  });

  it('is "Senere" with the step and a note for a later step, whatever the average', () => {
    expect(assessStudy(study('vg3-kuben-pabygg'), 6, SARA)).toMatchObject({
      status: 'senere',
      label: 'Senere',
      detail: 'Etter Vg2',
      note: 'Du kan søke på dette når du går Vg2.',
      diff: null,
    });
    expect(assessStudy(study('hu-oslomet-barnehagelaerer'), 6, SARA)).toMatchObject({
      status: 'senere',
      detail: 'Etter påbygg',
    });
    expect(assessStudy(study('fs-viken-produksjonsteknikk'), 6, SARA)).toMatchObject({
      status: 'senere',
      detail: 'Etter fagbrev',
    });
    // In Vg2 the påbygg year is the next step and is judged by the average.
    expect(assessStudy(study('vg3-kuben-pabygg'), 4, SARA_VG2)).toMatchObject({ status: 'innenfor' });
  });

  it('judges a påbygg study by the average under "Hva om jeg tar påbygg?"', () => {
    const informatics = study('hu-uio-informatikk');
    expect(assessStudy(informatics, 5.0, { ...SARA, withPabygg: true }).status).toBe('naert');
    expect(assessStudy(study('hu-oslomet-barnehagelaerer'), 3, { ...SARA, withPabygg: true })).toMatchObject({
      status: 'innenfor',
      detail: 'Ingen grense i fjor',
    });
  });

  it('is "Innenfor" more than 0.5 above, "Nært" within ±0.5, "Utenfor" more than 0.5 below', () => {
    const s = withCutoff(4.0);
    expect(assessStudy(s, 4.6, SARA)).toMatchObject({ status: 'innenfor', detail: '0,6 over grensen', diff: 0.6 });
    expect(assessStudy(s, 4.5, SARA)).toMatchObject({ status: 'naert', detail: '0,5 over grensen' });
    expect(assessStudy(s, 4.0, SARA)).toMatchObject({ status: 'naert', detail: 'Akkurat på grensen', diff: 0 });
    expect(assessStudy(s, 3.5, SARA)).toMatchObject({ status: 'naert', detail: '0,5 under grensen' });
    expect(assessStudy(s, 3.4, SARA)).toMatchObject({ status: 'utenfor', detail: '0,6 under grensen' });
  });

  it('compares the average as shown, rounded to one decimal', () => {
    // 4.55 shows as "4,6" → 0.6 above 4.0.
    expect(assessStudy(withCutoff(4.0), 4.55, SARA).status).toBe('innenfor');
    // 0.1 + 0.2 style float noise must not flip the boundary.
    expect(assessStudy(withCutoff(3.3), 3.8000000000000003, SARA).status).toBe('naert');
  });

  it('treats no cut-off as "Innenfor" and a missing average as "Ukjent"', () => {
    expect(assessStudy(withCutoff(null), null, SARA)).toMatchObject({ status: 'innenfor', detail: 'Ingen grense i fjor' });
    expect(assessStudy(withCutoff(3.5), null, SARA)).toMatchObject({ status: 'ukjent', detail: 'Legg inn snittet ditt' });
  });

  it('ranks a low average, then later steps, then a different path', () => {
    const low = assessStudy(withCutoff(5), 3, SARA);
    const later = assessStudy(study('hu-oslomet-sykepleie'), 3, SARA);
    const locked = assessStudy(study('vg2-ulsrud-hs-helsearbeiderfag'), 3, SARA);
    expect(statusRank(low)).toBeLessThan(statusRank(later));
    expect(statusRank(later)).toBeLessThan(statusRank(locked));
    expect(statusRank(assessStudy(withCutoff(3), 5, SARA))).toBe(0);
  });
});

describe('relevance and marks', () => {
  it('keeps a Teknologi- og industrifag student to their own offers plus open studies', () => {
    expect(isRelevant(study('vg2-kuben-tp-industriteknologi'), 'tp')).toBe(true);
    expect(isRelevant(study('vg2-ulsrud-hs-helsearbeiderfag'), 'tp')).toBe(false);
    expect(isRelevant(study('vg3-kuben-pabygg'), 'tp')).toBe(true);
    expect(isRelevant(study('hu-uio-informatikk'), 'tp')).toBe(true);
    expect(isRelevant(study('hu-oslomet-yrkesfaglaerer-tp'), 'hs')).toBe(false);
    expect(isRelevant(study('fs-oslo-psykisk-helse'), 'tp')).toBe(false);
  });

  it('marks påbygg and Y-veien', () => {
    expect(pathMark(study('hu-oslomet-sykepleie'))).toBe('pabygg');
    expect(pathMark(study('yv-usn-maskin'))).toBe('yvei');
    expect(pathMark(study('fs-viken-automatisering'))).toBe('fagbrev');
  });

  it('formats grades with a decimal comma', () => {
    expect(formatGrade(4)).toBe('4,0');
    expect(formatGrade(3.96)).toBe('4,0');
    expect(formatGrade(0.5)).toBe('0,5');
  });
});
