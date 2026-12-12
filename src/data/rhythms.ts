import { MEGA_CATEGORY_META } from './bibliography';
import { ELECTROLYTE_ARREST_ARTIFACT_RHYTHMS } from './rhythms/electrolytesArrestArtifacts';
import { ISCHEMIA_AND_SYNDROME_RHYTHMS } from './rhythms/ischemiaAndSyndromes';
import { SINUS_AND_SVT_RHYTHMS } from './rhythms/sinusAndSvt';
import { VENTRICULAR_AND_BLOCK_RHYTHMS } from './rhythms/ventricularAndBlocks';
import { DifficultyLevel, MegaCategoryId, RhythmDefinition, RhythmId } from '../types/ecg';

export const MEGA_CATEGORIES = MEGA_CATEGORY_META;

/**
 * Orden clínico y progresivo del catálogo base (Mega-Categorías A → J).
 * Dentro de cada sección se agrupan las entidades por familia fisiopatológica
 * y severidad/progresión clínica (basal → leve → moderado → avanzado → crítico).
 */
export const CLINICAL_RHYTHM_ORDER: RhythmId[] = [
  // A. Ritmos Sinusales y Disfunción del Nodo SA (21)
  'nsr',
  'normal_male_pattern',
  'athlete_high_voltage',
  'physiological_short_pr',
  'pediatric_sinus_baseline',
  'pregnancy_physiological_ecg',
  'obesity_horizontal_axis',
  'sinus_brady',
  'beta_blocker_therapeutic',
  'sinus_tachy',
  'sinus_tachy_p_on_t',
  'tachycardia_upsloping_st',
  'inappropriate_sinus_tachy',
  'sinus_arrhythmia',
  'wandering_pacemaker',
  'ectopic_atrial_rhythm',
  'sinus_pause',
  'sinoatrial_block',
  'sinoatrial_block_type2',
  'sick_sinus',
  'sick_sinus_tachy_brady',

  // B. Arritmias Auriculares y Supraventriculares (30)
  'pac',
  'pac_aberrant_rbbb',
  'atrial_bigeminy',
  'atrial_trigeminy',
  'atrial_quadrigeminy',
  'blocked_pac',
  'blocked_atrial_bigeminy',
  'atach',
  'atach_variable',
  'pat_with_block',
  'mat',
  'aflutter',
  'aflutter_variable',
  'aflutter_atypical',
  'afib',
  'afib_post_conversion_pause',
  'ashman_phenomenon',
  'wpw_afib',
  'svt',
  'narrow_regular_tachy',
  'avnrt',
  'dual_av_nodal_double_fire',
  'avrt',
  'avrt_antidromic',
  'pjrt_coumel',
  'pjc',
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'junctional_ectopic_tachy',

  // C. Arritmias Ventriculares (23)
  'pvc',
  'interpolated_pvc',
  'pvc_polymorphic',
  'ventricular_bigeminy',
  'ventricular_trigeminy',
  'ventricular_quadrigeminy',
  'ventricular_couplet',
  'ventricular_parasystole',
  'pvc_r_on_t',
  'ventricular_escape',
  'idioventricular',
  'riva',
  'nsvt',
  'wide_tachy',
  'vt_outflow_tract',
  'vt_fascicular_verapamil',
  'fascicular_vt_anterior',
  'vt_mono',
  'vt_poly',
  'bidirectional_vt',
  'cpvt',
  'torsades',
  'vfib',

  // D. Bloqueos Auriculoventriculares (9)
  'avb_1',
  'avb1_extreme_p_on_t',
  'avb_2_mobitz1',
  'avb_2_mobitz2',
  'avb_2_2to1',
  'avb_2_advanced',
  'avb_3',
  'frederick_syndrome',
  'av_dissociation_isorhythmic',

  // E. Bloqueos de Rama, Fasciculares y Preexcitación (18)
  'interatrial_block_partial',
  'incomplete_rbbb',
  'rbbb',
  'lbbb_incomplete',
  'lbbb',
  'rate_dependent_lbbb',
  'lafb',
  'lpfb',
  'bifascicular_block',
  'bifascicular_rbbb_lpfb',
  'trifascicular_block',
  'trifascicular_complete',
  'ivcd',
  'phase3_aberrancy',
  'phase4_aberrancy',
  'wpw_intermittent',
  'wpw',
  'mahaim_preexcitation',

  // F. Síndromes Coronarios e Isquemia Miocárdica (55)
  'nonspecific_st_t',
  'nstemi_flat_t',
  'nstemi',
  'subendocardial_ischemia',
  'ischemia_circumferential_nstemi',
  'lmca_avr_pattern',
  'nstemi_t_pseudonormalization',
  'reperfusion_t_inversion',
  'wellens_type_a',
  'wellens_type_b',
  'de_winter',
  'hyperacute_t',
  'prinzmetal_vasospasm',
  'stemi_septal',
  'stemi_anteroseptal',
  'stemi_anterior_minimal',
  'stemi_anterior_concave',
  'stemi_anterior_straight',
  'stemi_anterior',
  'stemi_high_j_concave',
  'stemi_high_j_straight',
  'stemi_high_j_plateau',
  'stemi_high_j_convex',
  'stemi_tombstone',
  'stemi_apical',
  'stemi_anterolateral',
  'stemi_extensive_anterior',
  'stemi_low_lateral',
  'stemi_high_lateral',
  'stemi_lateral',
  'stemi_circumflex_lateral',
  'stemi_inferior_minimal',
  'stemi_inferior_concave',
  'stemi_inferior_straight',
  'stemi_inferior',
  'stemi_inferior_high_j_plateau',
  'stemi_inferior_high_j_convex',
  'stemi_inferolateral',
  'stemi_posterior',
  'stemi_inferoposterior',
  'stemi_posterolateral',
  'rv_infarction',
  'stemi_biventricular',
  'aslanger_pattern',
  'atrial_infarction',
  'atrial_infarction_isolated',
  'sgarbossa_lbbb',
  'cabrera_chapman_lbbb',
  'subacute_stemi_qs',
  'old_q_infarct',
  'old_q_inferior',
  'old_q_lateral',
  'ventricular_aneurysm',
  'ventricular_aneurysm_inferior',
  'dressler_syndrome',

  // G. Síndromes Eléctricos y Patrones Especiales (50)
  'early_precordial_transition',
  'poor_r_progression',
  'clockwise_rotation_isolated',
  's1s2s3_pattern',
  'isolated_q3',
  'isolated_t_inversion_diii_avl',
  'juvenile_t_wave',
  'bifid_notched_t_wave',
  'early_repolarization',
  'haissaguerre_syndrome',
  'pericarditis',
  'pericarditis_stage2',
  'pericarditis_stage3',
  'pericarditis_stage4',
  'myopericarditis',
  'low_voltage_limb',
  'low_voltage_qrs',
  'electrical_alternans',
  'brugada_type1',
  'brugada_type2',
  'brugada_phenocopy',
  'long_qt',
  'andersen_tawil',
  'short_qt',
  'lgl_syndrome',
  'bayes_syndrome',
  'lae',
  'rae',
  'biauricular_enlargement',
  'copd_emphysema',
  'lvh_voltage_only',
  'lvh_strain',
  'lvh_extreme_voltage',
  'rvh',
  'rvh_extreme',
  'katz_wachtel',
  'hcm_septal',
  'hcm_apical',
  'pompe_disease',
  'amyloidosis_low_voltage',
  'chagas_cardiomyopathy',
  'ebstein_anomaly',
  'epsilon_waves',
  'dextrocardia',
  's1q3t3',
  'takotsubo',
  'kounis_syndrome',
  'cerebral_t_waves',
  'cardiac_memory',
  'spiked_helmet_sign',

  // H. Alteraciones Electrolíticas, Metabólicas y Fármacos (26)
  'hyperkalemia_mild',
  'hyperkalemia_moderate',
  'hyperkalemia',
  'hyperkalemia_sinoventricular',
  'hyperkalemia_pre_sinusoidal',
  'hyperkalemia_sine_wave',
  'hypokalemia_flat_st_no_u',
  'hypokalemia_flat_stt',
  'hypokalemia',
  'hypokalemia_inverted_t',
  'hypokalemia_severe',
  'hypocalcemia',
  'hypocalcemia_severe',
  'hypercalcemia',
  'hypercalcemia_severe',
  'hypomagnesemia',
  'hypermagnesemia',
  'metabolic_acidosis',
  'hypothermia',
  'hypothyroidism',
  'digitalis_effect',
  'digitalis_toxicity',
  'drug_induced_mild_lqt',
  'ccb_bb_toxicity',
  'tca_toxicity',
  'sodium_channel_blocker_toxicity',

  // I. Paro Cardiorrespiratorio y Marcapasos (13)
  'pacemaker_aai',
  'pacemaker',
  'pacemaker_ddd',
  'pacemaker_crt',
  'pacemaker_fusion',
  'pacemaker_failure_capture',
  'pacemaker_failure_sense',
  'pacemaker_oversensing',
  'pacemaker_pmt',
  'pacemaker_runaway',
  'pea',
  'agonal_rhythm',
  'asystole',

  // J. Artefactos Técnicos y Errores de Registro (14)
  'artifact_ac_60hz',
  'artifact_motion',
  'artifact_baseline_wander',
  'artifact_loose_lead',
  'lead_reversal_la_ra',
  'lead_reversal_la_ll',
  'lead_reversal_rl_flatline',
  'mason_likar_limb_shift',
  'high_v1_v2_misplacement',
  'precordial_v1_v2_swap',
  'precordial_v2_v4_swap',
  'calibration_error_50mms',
  'calibration_error_gain_half',
  'calibration_error_gain_double',
];

export const RHYTHM_CLINICAL_ORDER_INDEX = new Map<RhythmId, number>(
  CLINICAL_RHYTHM_ORDER.map((id, idx) => [id, idx])
);

const MEGA_CATEGORY_RANK = new Map<MegaCategoryId, number>(
  MEGA_CATEGORY_META.map((m, idx) => [m.id, idx])
);

const LEVEL_RANK: Record<DifficultyLevel, number> = {
  Básico: 0,
  Intermedio: 1,
  Avanzado: 2,
  Experto: 3,
};

const RAW_RHYTHM_CATALOG: RhythmDefinition[] = [
  ...SINUS_AND_SVT_RHYTHMS,
  ...VENTRICULAR_AND_BLOCK_RHYTHMS,
  ...ISCHEMIA_AND_SYNDROME_RHYTHMS,
  ...ELECTROLYTE_ARREST_ARTIFACT_RHYTHMS,
];

export const RHYTHM_CATALOG: RhythmDefinition[] = [...RAW_RHYTHM_CATALOG].sort((a, b) => {
  const catA = MEGA_CATEGORY_RANK.get(a.megaCategory ?? 'sinusales') ?? 99;
  const catB = MEGA_CATEGORY_RANK.get(b.megaCategory ?? 'sinusales') ?? 99;
  if (catA !== catB) return catA - catB;

  const ordA = RHYTHM_CLINICAL_ORDER_INDEX.get(a.id) ?? 9999;
  const ordB = RHYTHM_CLINICAL_ORDER_INDEX.get(b.id) ?? 9999;
  if (ordA !== ordB) return ordA - ordB;

  const lvlA = LEVEL_RANK[a.level] ?? 9;
  const lvlB = LEVEL_RANK[b.level] ?? 9;
  if (lvlA !== lvlB) return lvlA - lvlB;

  return a.name.localeCompare(b.name, 'es');
});

const RHYTHM_MAP = new Map<RhythmId, RhythmDefinition>(
  RHYTHM_CATALOG.map((r) => [r.id, r])
);

export function getRhythmById(id: RhythmId): RhythmDefinition {
  return RHYTHM_MAP.get(id) ?? RHYTHM_CATALOG[0];
}

export function getRhythmsByMegaCategory(megaCategory: MegaCategoryId): RhythmDefinition[] {
  return RHYTHM_CATALOG.filter((r) => r.megaCategory === megaCategory);
}
