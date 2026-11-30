import { findArea, findProgramme } from '@shared/programmes';
import type { Study } from '@/data/seed/studies';
import type { MapStep } from './paths';
import { programmesReaching } from './status';

const programmeNames = (ids: readonly string[]) => ids.map((id) => findProgramme(id)?.name ?? id).join(' eller ');

/** The formal admission requirements in plain words, built from how the study admits. */
export function requirementLines(study: Study): string[] {
  const basis = study.basis;
  const lines: string[] = [];
  switch (basis.type) {
    case 'vg1': {
      const programmes = study.areaId ? programmesReaching(study.areaId) : [];
      lines.push(`Bestått Vg1 ${programmes.map((id) => findProgramme(id)?.name ?? id).join(' eller Vg1 ')}.`);
      break;
    }
    case 'vg2':
      lines.push('Bestått Vg1 og Vg2 på et yrkesfaglig utdanningsprogram, eller fagbrev.');
      break;
    case 'vg2-area':
      lines.push(`Bestått Vg2 ${basis.areaIds.map((id) => findArea(id)?.name ?? id).join(' eller ')}.`);
      break;
    case 'fagbrev':
      lines.push(`Fagbrev eller svennebrev i et relevant fag fra ${programmeNames(basis.programmeIds)}.`);
      lines.push('Noen fagskoler tar også opp søkere med realkompetanse.');
      break;
    case 'yvei':
      lines.push(`Fagbrev i et relevant fag fra ${programmeNames(basis.programmeIds)}.`);
      lines.push('Du trenger ikke påbygg. Du søker direkte til universitetet eller høgskolen.');
      break;
    case 'gsk':
      lines.push('Generell studiekompetanse. Med yrkesfag får du det med Vg3 påbygg.');
      break;
  }
  return [...lines, ...(study.extraRequirements ?? [])];
}

/** The step on the "Utdanningsveier" map (`/info/veier?steg=`) that matches the study. */
export function mapStepFor(study: Study): MapStep {
  switch (study.basis.type) {
    case 'vg1':
      return 'vg2';
    case 'vg2':
      return 'pabygg';
    case 'vg2-area':
      return 'vg3skole';
    case 'fagbrev':
      return 'fagskole';
    case 'yvei':
      return 'yvei';
    case 'gsk':
      return 'hoyere';
  }
}
