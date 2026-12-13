import { BIBLIOGRAPHY_SOURCES } from '../data/bibliography';
import { ALL_19_LEADS, RhythmDefinition, RhythmId } from '../types/ecg';

export const EXPECTED_RHYTHM_IDS: RhythmId[] = [
  // A. Sinusales (8)
  'nsr', 'sinus_brady', 'sinus_tachy', 'sinus_arrhythmia', 'sinus_pause', 'sinoatrial_block', 'sick_sinus',
  'wandering_pacemaker',
  // B. Supraventriculares (20)
  'pac', 'blocked_pac', 'atach', 'atach_variable', 'pat_with_block', 'mat', 'aflutter', 'aflutter_variable', 'aflutter_atypical', 'afib',
  'avnrt', 'avrt', 'wpw_afib', 'svt', 'narrow_regular_tachy', 'junctional_escape', 'accelerated_junctional', 'junctional_tachy', 'pjc', 'ashman_phenomenon',
  // C. Ventriculares (17)
  'pvc', 'pvc_polymorphic', 'pvc_r_on_t', 'interpolated_pvc', 'ventricular_bigeminy', 'ventricular_trigeminy', 'ventricular_couplet', 'vt_mono', 'nsvt',
  'vt_poly', 'bidirectional_vt', 'torsades', 'vfib', 'idioventricular', 'ventricular_escape', 'riva', 'wide_tachy',
  // D. Bloqueos AV (7)
  'avb_1', 'avb_2_mobitz1', 'avb_2_mobitz2', 'avb_2_2to1', 'avb_2_advanced', 'avb_3', 'av_dissociation_isorhythmic',
  // E. Bloqueos de Rama y Conducción (9)
  'rbbb', 'incomplete_rbbb', 'lbbb', 'lafb', 'lpfb', 'bifascicular_block', 'trifascicular_block', 'ivcd', 'wpw',
  // F. Síndromes Coronarios e Isquemia (42)
  'subendocardial_ischemia', 'lmca_avr_pattern', 'stemi_anterior', 'stemi_anterior_concave', 'stemi_anterior_straight', 'stemi_high_j_straight', 'stemi_high_j_plateau', 'stemi_high_j_concave', 'stemi_high_j_convex', 'stemi_anterior_minimal', 'stemi_anteroseptal', 'stemi_apical', 'stemi_tombstone', 'stemi_anterolateral', 'stemi_high_lateral', 'stemi_low_lateral', 'stemi_inferior', 'stemi_inferior_concave', 'stemi_inferior_straight', 'stemi_inferior_high_j_plateau', 'stemi_inferior_high_j_convex', 'stemi_inferior_minimal',
  'stemi_inferolateral', 'stemi_inferoposterior', 'stemi_lateral', 'stemi_posterior', 'rv_infarction', 'aslanger_pattern', 'nstemi', 'nonspecific_st_t', 'subacute_stemi_qs', 'old_q_infarct',
  'old_q_inferior', 'old_q_lateral', 'ventricular_aneurysm', 'sgarbossa_lbbb', 'wellens_type_a', 'wellens_type_b', 'de_winter', 'hyperacute_t', 'prinzmetal_vasospasm', 'reperfusion_t_inversion',
  // G. Síndromes y Patrones Especiales (28)
  'pericarditis', 'brugada_type1', 'brugada_type2', 'long_qt', 'short_qt', 'early_repolarization', 'takotsubo',
  's1q3t3', 'electrical_alternans', 'epsilon_waves', 'lvh_strain', 'rvh', 'lae', 'rae', 'low_voltage_qrs', 'low_voltage_limb', 'amyloidosis_low_voltage', 'copd_emphysema', 'poor_r_progression', 'isolated_q3', 'juvenile_t_wave', 'dextrocardia',
  'lgl_syndrome', 'bayes_syndrome', 'haissaguerre_syndrome', 'kounis_syndrome', 'andersen_tawil', 'cerebral_t_waves',
  // H. Electrolitos, Metabólicas y Fármacos (10)
  'hyperkalemia', 'hyperkalemia_sine_wave', 'hypokalemia', 'hypercalcemia', 'hypocalcemia', 'hypomagnesemia', 'hypothermia', 'hypothyroidism', 'digitalis_effect', 'tca_toxicity',
  // I. Paro Cardiorrespiratorio y Marcapasos (11)
  'pacemaker', 'pacemaker_aai', 'pacemaker_ddd', 'pacemaker_crt', 'pacemaker_fusion', 'pacemaker_failure_capture', 'pacemaker_failure_sense',
  'pacemaker_oversensing', 'asystole', 'pea', 'agonal_rhythm',
  // J. Artefactos y Simulaciones Técnicas (4)
  'artifact_motion', 'artifact_ac_60hz', 'lead_reversal_la_ra', 'artifact_loose_lead',
];

export interface RhythmAuditReport {
  valid: boolean;
  totalCount: number;
  errors: string[];
  warnings: string[];
}

export function auditRhythmCatalog(catalog: RhythmDefinition[]): RhythmAuditReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const validSourceIds = new Set(BIBLIOGRAPHY_SOURCES.map((s) => s.id));
  const validLeads = new Set<string>(ALL_19_LEADS);
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();

  for (const r of catalog) {
    if (seenIds.has(r.id)) {
      errors.push(`ID duplicado en catálogo: ${r.id}`);
    }
    seenIds.add(r.id);

    const normName = r.name.trim().toLowerCase();
    if (seenNames.has(normName)) {
      errors.push(`Nombre duplicado en catálogo: ${r.name}`);
    }
    seenNames.add(normName);

    if (!r.megaCategory) {
      errors.push(`Falta megaCategory en ${r.id}`);
    }

    if (!r.citations || r.citations.length === 0) {
      errors.push(`Faltan citas bibliográficas en ${r.id}`);
    } else {
      for (const cite of r.citations) {
        if (!validSourceIds.has(cite.sourceId)) {
          errors.push(`Cita con sourceId inválido (${cite.sourceId}) en ${r.id}`);
        }
        if (!cite.chapter.trim()) {
          errors.push(`Cita sin capítulo en ${r.id}`);
        }
      }
    }

    const s = r.clinicalSheet;
    if (!s) {
      errors.push(`Falta clinicalSheet completa en ${r.id}`);
    } else {
      const requiredTextFields: Array<[string, string]> = [
        ['classification', s.classification],
        ['definition', s.definition],
        ['electrophysiologicalMechanism', s.electrophysiologicalMechanism],
        ['stSegment', s.stSegment],
        ['tWave', s.tWave],
        ['qtInterval', s.qtInterval],
        ['characteristicMorphology', s.characteristicMorphology],
        ['educationalManagement', s.educationalManagement],
      ];
      for (const [fieldName, val] of requiredTextFields) {
        if (!val || !val.trim()) {
          errors.push(`Campo clinicalSheet.${fieldName} vacío en ${r.id}`);
        }
      }

      if (!s.bestLeads || s.bestLeads.length === 0) {
        errors.push(`Falta bestLeads en ${r.id}`);
      } else {
        for (const l of s.bestLeads) {
          if (!validLeads.has(l)) {
            errors.push(`Derivación inválida (${l}) en bestLeads de ${r.id}`);
          }
        }
      }

      if (!s.diagnosticCriteria || s.diagnosticCriteria.length === 0) {
        errors.push(`Faltan diagnosticCriteria en ${r.id}`);
      }
      if (!s.commonCauses || s.commonCauses.length === 0) {
        errors.push(`Faltan commonCauses en ${r.id}`);
      }
      if (!s.clinicalManifestations || s.clinicalManifestations.length === 0) {
        errors.push(`Faltan clinicalManifestations en ${r.id}`);
      }
      if (!s.severitySigns || s.severitySigns.length === 0) {
        errors.push(`Faltan severitySigns en ${r.id}`);
      }
      if (!s.commonPitfalls || s.commonPitfalls.length === 0) {
        errors.push(`Faltan commonPitfalls en ${r.id}`);
      }
    }

    if (!r.exercise || r.exercise.options.length < 2) {
      errors.push(`Ejercicio de reconocimiento incompleto en ${r.id}`);
    } else if (
      r.exercise.correctIndex < 0 ||
      r.exercise.correctIndex >= r.exercise.options.length
    ) {
      errors.push(`correctIndex fuera de rango en ${r.id}`);
    }

    // Physiological sanity checks
    if ((r.id === 'asystole' || r.id === 'vfib') && r.defaultParams.heartRate !== 0) {
      errors.push(`${r.id} debe tener heartRate=0 en defaultParams`);
    }
    if (
      (r.id === 'vt_mono' ||
        r.id === 'vt_poly' ||
        r.id === 'bidirectional_vt' ||
        r.id === 'torsades' ||
        r.id === 'wide_tachy' ||
        r.id === 'wpw_afib' ||
        r.id === 'rbbb' ||
        r.id === 'lbbb' ||
        r.id === 'sgarbossa_lbbb' ||
        r.id === 'tca_toxicity' ||
        r.id === 'idioventricular' ||
        r.id === 'ventricular_escape' ||
        r.id === 'riva') &&
      r.defaultParams.qrsDurationMs < 120
    ) {
      errors.push(`${r.id} debe modelarse con QRS ancho (>= 120 ms)`);
    }
  }

  for (const expectedId of EXPECTED_RHYTHM_IDS) {
    if (!seenIds.has(expectedId)) {
      errors.push(`Falta el ritmo esperado en RHYTHM_CATALOG: ${expectedId}`);
    }
  }

  return {
    valid: errors.length === 0,
    totalCount: catalog.length,
    errors,
    warnings,
  };
}
