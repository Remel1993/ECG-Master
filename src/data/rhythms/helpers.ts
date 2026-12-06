import { DEFAULT_ECG_PARAMS } from '../../engine/ecgMath';
import {
  EcgParameters,
  LeadName,
  MegaCategoryId,
  RhythmCitation,
  RhythmClinicalSheet,
  RhythmDefinition,
  RhythmId,
} from '../../types/ecg';

export function makeParams(overrides: Partial<EcgParameters>): EcgParameters {
  return { ...DEFAULT_ECG_PARAMS, ...overrides };
}

export interface SheetExtras {
  megaCategory: MegaCategoryId;
  subcategory: string;
  citations: RhythmCitation[];
  classification: string;
  definition: string;
  electrophysiologicalMechanism: string;
  stSegment: string;
  tWave: string;
  qtInterval: string;
  characteristicMorphology: string;
  bestLeads: LeadName[];
  diagnosticCriteria: string[];
  commonCauses: string[];
  clinicalManifestations: string[];
  severitySigns: string[];
  educationalManagement: string;
  commonPitfalls: string[];
  subtypes?: string[];
  relatedRhythmIds?: RhythmId[];
}

export function buildRhythmWithSheet(
  base: Omit<RhythmDefinition, 'megaCategory' | 'subcategory' | 'citations' | 'clinicalSheet'>,
  extras: SheetExtras
): RhythmDefinition {
  const clinicalSheet: RhythmClinicalSheet = {
    classification: extras.classification,
    definition: extras.definition,
    electrophysiologicalMechanism: extras.electrophysiologicalMechanism,
    stSegment: extras.stSegment,
    tWave: extras.tWave,
    qtInterval: extras.qtInterval,
    characteristicMorphology: extras.characteristicMorphology,
    bestLeads: extras.bestLeads,
    diagnosticCriteria: extras.diagnosticCriteria,
    commonCauses: extras.commonCauses,
    clinicalManifestations: extras.clinicalManifestations,
    severitySigns: extras.severitySigns,
    educationalManagement: extras.educationalManagement,
    commonPitfalls: extras.commonPitfalls,
    subtypes: extras.subtypes,
    relatedRhythmIds: extras.relatedRhythmIds,
  };

  return {
    ...base,
    megaCategory: extras.megaCategory,
    subcategory: extras.subcategory,
    citations: extras.citations,
    clinicalSheet,
  };
}
