import { MEGA_CATEGORY_META } from './bibliography';
import { ELECTROLYTE_ARREST_ARTIFACT_RHYTHMS } from './rhythms/electrolytesArrestArtifacts';
import { ISCHEMIA_AND_SYNDROME_RHYTHMS } from './rhythms/ischemiaAndSyndromes';
import { SINUS_AND_SVT_RHYTHMS } from './rhythms/sinusAndSvt';
import { VENTRICULAR_AND_BLOCK_RHYTHMS } from './rhythms/ventricularAndBlocks';
import { MegaCategoryId, RhythmDefinition, RhythmId } from '../types/ecg';

export const MEGA_CATEGORIES = MEGA_CATEGORY_META;

export const RHYTHM_CATALOG: RhythmDefinition[] = [
  ...SINUS_AND_SVT_RHYTHMS,
  ...VENTRICULAR_AND_BLOCK_RHYTHMS,
  ...ISCHEMIA_AND_SYNDROME_RHYTHMS,
  ...ELECTROLYTE_ARREST_ARTIFACT_RHYTHMS,
];

const RHYTHM_MAP = new Map<RhythmId, RhythmDefinition>(
  RHYTHM_CATALOG.map((r) => [r.id, r])
);

export function getRhythmById(id: RhythmId): RhythmDefinition {
  return RHYTHM_MAP.get(id) ?? RHYTHM_CATALOG[0];
}

export function getRhythmsByMegaCategory(megaCategory: MegaCategoryId): RhythmDefinition[] {
  return RHYTHM_CATALOG.filter((r) => r.megaCategory === megaCategory);
}
