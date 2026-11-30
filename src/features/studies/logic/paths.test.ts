import { describe, expect, it } from 'vitest';
import { findStudy, STUDIES } from '@/data/seed/studies';
import { getPathNode } from '@/features/info/data/paths';
import { programmePaths } from './paths';
import { mapStepFor, requirementLines } from './requirements';

describe('programmePaths', () => {
  it('lists every path for Teknologi- og industrifag, with Y-veien', () => {
    const paths = programmePaths('tp', 'tp-industriteknologi', STUDIES);
    expect(paths.map((p) => p.id)).toEqual(['vg2', 'laretid', 'vg3skole', 'fagskole', 'pabygg', 'yvei', 'hoyere']);
    expect(paths.find((p) => p.id === 'hoyere')?.requirement).toBe('pabygg-or-yvei');
    expect(paths.find((p) => p.id === 'pabygg')?.requirement).toBe('gives-gsk');
    expect(paths.find((p) => p.id === 'yvei')?.requirement).toBe('yvei');
    expect(paths.find((p) => p.id === 'laretid')?.detail).toContain('industrimekaniker');
    expect(paths.find((p) => p.id === 'vg2')?.detail).toBe(
      '9 programområder og 8 kryssløp, du har valgt Industriteknologi',
    );
  });

  it('leaves Y-veien out when the programme has none, and then needs påbygg', () => {
    const paths = programmePaths('hs', null, STUDIES);
    expect(paths.some((p) => p.id === 'yvei')).toBe(false);
    expect(paths.at(-1)).toMatchObject({ id: 'hoyere', requirement: 'needs-pabygg' });
  });

  it('only links to steps that exist on the Utdanningsveier map', () => {
    for (const path of programmePaths('tp', null, STUDIES)) expect(getPathNode(path.id), path.id).toBeDefined();
    for (const study of STUDIES) expect(getPathNode(mapStepFor(study)), study.id).toBeDefined();
  });
});

describe('requirementLines', () => {
  it('spells out the basis and extra requirements', () => {
    expect(requirementLines(findStudy('vg2-bleiker-el-automatisering')!)[0]).toMatch(/Vg1 .*Teknologi- og industrifag/);
    const engineering = requirementLines(findStudy('hu-oslomet-maskin')!);
    expect(engineering[0]).toContain('påbygg');
    expect(engineering[1]).toContain('R1');
    expect(requirementLines(findStudy('yv-usn-maskin')!).join(' ')).toContain('ikke påbygg');
  });
});
