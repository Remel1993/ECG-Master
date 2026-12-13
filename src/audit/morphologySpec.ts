import { ALL_LEADS, RhythmId, StandardLeadName } from '../types/ecg';
import {
  DEFAULT_MORPHOLOGY_CONFIG,
  MorphologyThresholdsConfig,
} from './morphologyConfig';

export type ExpectationSeverity = 'error' | 'warning';

export type ExpectationCategory = 'specific' | 'common';

export type ExpectationMeasure =
  | 'anterograde_p_polarity'
  | 'p_to_qrs_ratio'
  | 'rr_regularity'
  | 'retrograde_p_prime_absent_beyond_cutoff'
  | 'terminal_pseudo_r_prime_vs_nsr'
  | 'terminal_pseudo_s_vs_nsr'
  | 'retrograde_p_prime_polarity'
  | 'retrograde_p_prime_timing'
  | 'qrs_alternans'
  | 'st_deviation_high_hr'
  | 'rr_irregularity_high'
  | 'no_organized_p_wave'
  | 'flutter_f_wave_rate'
  | 'flutter_f_wave_polarity'
  | 'flutter_2to1_ventricular_rate'
  | 'pp_regularity'
  | 'rr_regular_slower_than_pp'
  | 'p_greater_than_qrs'
  | 'pr_variable_dissociation'
  | 'wenckebach_pr_progression_and_recovery'
  | 'qrs_duration_wide'
  | 'qrs_duration_narrow'
  | 'heart_rate_above'
  | 'vt_p_dissociation_when_detectable'
  | 'vfib_no_identifiable_qrs'
  | 'vfib_variable_amplitude'
  | 'asystole_isoelectric'
  | 'axis_coherence_i_avf'
  | 'lead_amplitude_polarity_sanity';

export interface ExpectationCondition {
  operator:
    | 'polarity_is'
    | 'between'
    | 'lte'
    | 'lt'
    | 'gte'
    | 'gt'
    | 'present_diff_gt'
    | 'absent_or_below'
    | 'detected'
    | 'wenckebach_cycle'
    | 'coherent_with_axis';
  expectedValue: string | number | [number, number];
  thresholdRef?: string;
  conditionalNote?: string;
}

export interface Expectation {
  id: string;
  category: ExpectationCategory;
  leadGroupLabel: string;
  leads: StandardLeadName[];
  measure: ExpectationMeasure;
  condition: ExpectationCondition;
  severity: ExpectationSeverity;
  description: string;
}

export type RhythmSpecStatus = 'especificada' | 'sin especificación morfológica';

export interface RhythmSpecMeta {
  rhythmId: RhythmId;
  specified: boolean;
  status: RhythmSpecStatus;
}

export const SPECIFIED_RHYTHM_IDS: ReadonlySet<RhythmId> = new Set<RhythmId>([
  'nsr',
  'avnrt',
  'avrt',
  'afib',
  'aflutter',
  'avb_3',
  'avb_2_mobitz1',
  'vt_mono',
  'vfib',
  'asystole',
]);

export const ALL_RHYTHM_IDS: readonly RhythmId[] = [
  // A. Sinusales
  'nsr',
  'sinus_brady',
  'sinus_tachy',
  'sinus_arrhythmia',
  'sinus_pause',
  'sinoatrial_block',
  'sinoatrial_block_type2',
  'sick_sinus',
  'sick_sinus_tachy_brady',
  'wandering_pacemaker',
  'inappropriate_sinus_tachy',
  'ectopic_atrial_rhythm',
  'normal_male_pattern',
  'sinus_tachy_p_on_t',
  'physiological_short_pr',
  'tachycardia_upsloping_st',
  'beta_blocker_therapeutic',
  'pediatric_sinus_baseline',
  'pregnancy_physiological_ecg',
  'obesity_horizontal_axis',
  // B. Auriculares y Supraventriculares
  'pac',
  'blocked_pac',
  'pac_aberrant_rbbb',
  'atrial_bigeminy',
  'blocked_atrial_bigeminy',
  'atrial_trigeminy',
  'atrial_quadrigeminy',
  'atach',
  'atach_variable',
  'pat_with_block',
  'mat',
  'aflutter',
  'aflutter_variable',
  'aflutter_atypical',
  'afib',
  'afib_post_conversion_pause',
  'wpw_afib',
  'avnrt',
  'avrt',
  'pjrt_coumel',
  'avrt_antidromic',
  'dual_av_nodal_double_fire',
  'frederick_syndrome',
  'junctional_ectopic_tachy',
  'svt',
  'narrow_regular_tachy',
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'pjc',
  'ashman_phenomenon',
  // C. Ventriculares
  'pvc',
  'pvc_polymorphic',
  'pvc_r_on_t',
  'interpolated_pvc',
  'ventricular_bigeminy',
  'ventricular_trigeminy',
  'ventricular_quadrigeminy',
  'ventricular_parasystole',
  'ventricular_couplet',
  'vt_mono',
  'vt_fascicular_verapamil',
  'fascicular_vt_anterior',
  'vt_outflow_tract',
  'nsvt',
  'vt_poly',
  'bidirectional_vt',
  'cpvt',
  'torsades',
  'vfib',
  'idioventricular',
  'ventricular_escape',
  'riva',
  'wide_tachy',
  'phase3_aberrancy',
  'phase4_aberrancy',
  // D. Bloqueos AV
  'avb_1',
  'avb1_extreme_p_on_t',
  'avb_2_mobitz1',
  'avb_2_mobitz2',
  'avb_2_2to1',
  'avb_2_advanced',
  'avb_3',
  'av_dissociation_isorhythmic',
  // E. Bloqueos de Rama y Conducción
  'rbbb',
  'incomplete_rbbb',
  'lbbb',
  'lbbb_incomplete',
  'lafb',
  'lpfb',
  'bifascicular_block',
  'bifascicular_rbbb_lpfb',
  'trifascicular_block',
  'trifascicular_complete',
  'rate_dependent_lbbb',
  'ivcd',
  'wpw',
  'wpw_intermittent',
  'interatrial_block_partial',
  'mahaim_preexcitation',
  // F. Síndromes Coronarios e Isquemia
  'subendocardial_ischemia',
  'ischemia_circumferential_nstemi',
  'lmca_avr_pattern',
  'stemi_anteroseptal',
  'stemi_septal',
  'stemi_anterior',
  'stemi_anterior_concave',
  'stemi_anterior_straight',
  'stemi_high_j_straight',
  'stemi_high_j_plateau',
  'stemi_high_j_concave',
  'stemi_high_j_convex',
  'stemi_anterior_minimal',
  'stemi_extensive_anterior',
  'stemi_tombstone',
  'stemi_anterolateral',
  'stemi_high_lateral',
  'stemi_inferior',
  'stemi_inferior_concave',
  'stemi_inferior_straight',
  'stemi_inferior_high_j_plateau',
  'stemi_inferior_high_j_convex',
  'stemi_inferior_minimal',
  'stemi_inferolateral',
  'stemi_lateral',
  'stemi_circumflex_lateral',
  'stemi_low_lateral',
  'stemi_apical',
  'stemi_posterior',
  'stemi_inferoposterior',
  'stemi_posterolateral',
  'stemi_biventricular',
  'atrial_infarction',
  'atrial_infarction_isolated',
  'aslanger_pattern',
  'rv_infarction',
  'sgarbossa_lbbb',
  'cabrera_chapman_lbbb',
  'nstemi',
  'nstemi_flat_t',
  'nstemi_t_pseudonormalization',
  'nonspecific_st_t',
  'subacute_stemi_qs',
  'old_q_infarct',
  'old_q_inferior',
  'old_q_lateral',
  'ventricular_aneurysm',
  'ventricular_aneurysm_inferior',
  'dressler_syndrome',
  'wellens_type_a',
  'wellens_type_b',
  'de_winter',
  'hyperacute_t',
  'prinzmetal_vasospasm',
  'reperfusion_t_inversion',
  // G. Síndromes y Patrones Especiales
  'pericarditis',
  'pericarditis_stage2',
  'pericarditis_stage3',
  'pericarditis_stage4',
  'myopericarditis',
  'spiked_helmet_sign',
  'brugada_type1',
  'brugada_type2',
  'brugada_phenocopy',
  'long_qt',
  'short_qt',
  'early_repolarization',
  'takotsubo',
  'cardiac_memory',
  'hcm_septal',
  'chagas_cardiomyopathy',
  'ebstein_anomaly',
  'katz_wachtel',
  's1q3t3',
  'isolated_q3',
  'poor_r_progression',
  'isolated_t_inversion_diii_avl',
  'bifid_notched_t_wave',
  'early_precordial_transition',
  'electrical_alternans',
  'low_voltage_qrs',
  'low_voltage_limb',
  'amyloidosis_low_voltage',
  'copd_emphysema',
  'juvenile_t_wave',
  'epsilon_waves',
  'dextrocardia',
  'lvh_strain',
  'lvh_voltage_only',
  'lvh_extreme_voltage',
  'hcm_apical',
  'pompe_disease',
  'athlete_high_voltage',
  'rvh',
  'rvh_extreme',
  'lae',
  'rae',
  'biauricular_enlargement',
  's1s2s3_pattern',
  'clockwise_rotation_isolated',
  'lgl_syndrome',
  'bayes_syndrome',
  'haissaguerre_syndrome',
  'kounis_syndrome',
  'andersen_tawil',
  'cerebral_t_waves',
  // H. Electrolitos, Metabólicas y Fármacos
  'hyperkalemia_mild',
  'hyperkalemia_moderate',
  'hyperkalemia',
  'hyperkalemia_sinoventricular',
  'hyperkalemia_pre_sinusoidal',
  'hyperkalemia_sine_wave',
  'hypokalemia',
  'hypokalemia_flat_stt',
  'hypokalemia_flat_st_no_u',
  'hypokalemia_inverted_t',
  'hypokalemia_severe',
  'hypercalcemia',
  'hypercalcemia_severe',
  'hypocalcemia',
  'hypocalcemia_severe',
  'hypomagnesemia',
  'hypermagnesemia',
  'hypothermia',
  'hypothyroidism',
  'digitalis_effect',
  'digitalis_toxicity',
  'tca_toxicity',
  'sodium_channel_blocker_toxicity',
  'ccb_bb_toxicity',
  'drug_induced_mild_lqt',
  'metabolic_acidosis',
  // I. Paro Cardiorrespiratorio y Marcapasos
  'pacemaker',
  'pacemaker_aai',
  'pacemaker_ddd',
  'pacemaker_crt',
  'pacemaker_fusion',
  'pacemaker_pmt',
  'pacemaker_runaway',
  'pacemaker_failure_capture',
  'pacemaker_failure_sense',
  'pacemaker_oversensing',
  'asystole',
  'pea',
  'agonal_rhythm',
  // J. Artefactos y Simulaciones Técnicas
  'artifact_motion',
  'artifact_ac_60hz',
  'artifact_baseline_wander',
  'lead_reversal_la_ra',
  'lead_reversal_la_ll',
  'lead_reversal_rl_flatline',
  'artifact_loose_lead',
  'high_v1_v2_misplacement',
  'precordial_v2_v4_swap',
  'precordial_v1_v2_swap',
  'mason_likar_limb_shift',
  'calibration_error_50mms',
  'calibration_error_gain_half',
  'calibration_error_gain_double',
];

const FRONTAL_LEADS: StandardLeadName[] = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
const INFERIOR_LEADS: StandardLeadName[] = ['II', 'III', 'aVF'];

export function buildCommonExpectationsForRhythm(
  rhythmId: RhythmId,
  config: MorphologyThresholdsConfig = DEFAULT_MORPHOLOGY_CONFIG
): Expectation[] {
  const out: Expectation[] = [];
  const sinusPSet = new Set(config.common.sinusPRhythms);
  const narrowSet = new Set(config.common.narrowQrsRhythms);
  const wideSet = new Set(config.common.wideQrsRhythms);
  const axisExemptSet = new Set(config.common.axisExemptRhythms);

  if (sinusPSet.has(rhythmId)) {
    out.push(
      {
        id: 'common_sinus_p_pos',
        category: 'common',
        leadGroupLabel: 'I, II, aVF',
        leads: ['I', 'II', 'aVF'],
        measure: 'anterograde_p_polarity',
        condition: {
          operator: 'polarity_is',
          expectedValue: 'positive',
          thresholdRef: 'common.minSinusPPresenceRatio',
        },
        severity: 'error',
        description: 'P sinusal positiva en I, II y aVF',
      },
      {
        id: 'common_sinus_p_neg_avr',
        category: 'common',
        leadGroupLabel: 'aVR',
        leads: ['aVR'],
        measure: 'anterograde_p_polarity',
        condition: {
          operator: 'polarity_is',
          expectedValue: 'negative',
          thresholdRef: 'common.minSinusPPresenceRatio',
        },
        severity: 'error',
        description: 'P sinusal negativa en aVR',
      }
    );
  }

  if (narrowSet.has(rhythmId)) {
    out.push({
      id: 'common_qrs_narrow',
      category: 'common',
      leadGroupLabel: 'II (y derivaciones con QRS)',
      leads: ['II'],
      measure: 'qrs_duration_narrow',
      condition: {
        operator: 'lt',
        expectedValue: config.common.narrowQrsMaxMs,
        thresholdRef: 'common.narrowQrsMaxMs',
      },
      severity: 'error',
      description: `QRS estrecho (< ${config.common.narrowQrsMaxMs} ms) acorde al ritmo`,
    });
  } else if (wideSet.has(rhythmId)) {
    out.push({
      id: 'common_qrs_wide',
      category: 'common',
      leadGroupLabel: 'II (y precordiales)',
      leads: ['II', 'V1', 'V6'],
      measure: 'qrs_duration_wide',
      condition: {
        operator: 'gte',
        expectedValue: config.common.wideQrsMinMs,
        thresholdRef: 'common.wideQrsMinMs',
      },
      severity: 'error',
      description: `QRS ancho (≥ ${config.common.wideQrsMinMs} ms) acorde al ritmo`,
    });
  }

  if (!axisExemptSet.has(rhythmId)) {
    out.push(
      {
        id: 'common_axis_i_avf',
        category: 'common',
        leadGroupLabel: 'I, aVF (plano frontal)',
        leads: ['I', 'aVF'],
        measure: 'axis_coherence_i_avf',
        condition: {
          operator: 'coherent_with_axis',
          expectedValue: 'I_aVF_axis_consistent',
          thresholdRef: 'common.axisToleranceDeg',
        },
        severity: 'error',
        description: 'Eje eléctrico medido en señal coherente con I y aVF',
      },
      {
        id: 'common_lead_amplitude_polarity_sanity',
        category: 'common',
        leadGroupLabel: 'Todas las derivaciones frontales (I–aVF) y 12 derivaciones',
        leads: [...ALL_LEADS],
        measure: 'lead_amplitude_polarity_sanity',
        condition: {
          operator: 'coherent_with_axis',
          expectedValue: 'no_impossible_amplitude_or_polarity',
          thresholdRef: 'common.frontalLeadPolarityToleranceDeg',
        },
        severity: 'error',
        description:
          'Ninguna derivación con amplitud imposible ni polaridad frontal incompatible con el eje',
      }
    );
  }

  return out;
}

export function buildSpecificExpectationsForRhythm(
  rhythmId: RhythmId,
  config: MorphologyThresholdsConfig = DEFAULT_MORPHOLOGY_CONFIG
): Expectation[] {
  switch (rhythmId) {
    case 'nsr':
      return [
        {
          id: 'nsr_p_pos_i_ii_avf',
          category: 'specific',
          leadGroupLabel: 'I, II, aVF',
          leads: ['I', 'II', 'aVF'],
          measure: 'anterograde_p_polarity',
          condition: {
            operator: 'polarity_is',
            expectedValue: 'positive',
            thresholdRef: 'spec.nsr.minPPresenceRatio',
          },
          severity: 'error',
          description: 'Onda P positiva en I, II y aVF',
        },
        {
          id: 'nsr_p_neg_avr',
          category: 'specific',
          leadGroupLabel: 'aVR',
          leads: ['aVR'],
          measure: 'anterograde_p_polarity',
          condition: {
            operator: 'polarity_is',
            expectedValue: 'negative',
            thresholdRef: 'spec.nsr.minPPresenceRatio',
          },
          severity: 'error',
          description: 'Onda P negativa en aVR',
        },
        {
          id: 'nsr_one_p_per_qrs',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'p_to_qrs_ratio',
          condition: {
            operator: 'between',
            expectedValue: [config.spec.nsr.minPToQrsRatio, config.spec.nsr.maxPToQrsRatio],
            thresholdRef: 'spec.nsr.minPToQrsRatio..maxPToQrsRatio',
          },
          severity: 'error',
          description: 'Relación 1:1 (una onda P anterógrada por cada QRS)',
        },
        {
          id: 'nsr_rr_regular',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'rr_regularity',
          condition: {
            operator: 'lte',
            expectedValue: config.rhythm.regularMaxRrCv,
            thresholdRef: 'rhythm.regularMaxRrCv',
          },
          severity: 'error',
          description: 'Intervalos RR regulares',
        },
      ];

    case 'avnrt':
      return [
        {
          id: 'avnrt_no_p_prime_beyond_70ms',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF, V1',
          leads: ['II', 'III', 'aVF', 'V1'],
          measure: 'retrograde_p_prime_absent_beyond_cutoff',
          condition: {
            operator: 'absent_or_below',
            expectedValue: config.spec.avnrt.maxRpFromQrsOnsetMs,
            thresholdRef: 'spec.avnrt.maxRpFromQrsOnsetMs',
          },
          severity: 'error',
          description: `Sin P' retrógrada visible más allá de ${config.spec.avnrt.maxRpFromQrsOnsetMs} ms desde el inicio del QRS`,
        },
        {
          id: 'avnrt_pseudo_r_prime_v1_vs_nsr',
          category: 'specific',
          leadGroupLabel: 'V1 (comparada con versión NSR del mismo ECG)',
          leads: ['V1'],
          measure: 'terminal_pseudo_r_prime_vs_nsr',
          condition: {
            operator: 'present_diff_gt',
            expectedValue: config.spec.avnrt.pseudoRPrimeV1MinDiffMv,
            thresholdRef: 'spec.avnrt.pseudoRPrimeV1MinDiffMv',
          },
          severity: 'error',
          description:
            "En V1, deflexión positiva terminal (pseudo-r') ausente en una versión NSR del mismo ECG",
        },
        {
          id: 'avnrt_pseudo_s_inferior_vs_nsr',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF (comparadas con versión NSR del mismo ECG)',
          leads: INFERIOR_LEADS,
          measure: 'terminal_pseudo_s_vs_nsr',
          condition: {
            operator: 'present_diff_gt',
            expectedValue: config.spec.avnrt.pseudoSInferiorMinDiffMv,
            thresholdRef: 'spec.avnrt.pseudoSInferiorMinDiffMv',
          },
          severity: 'error',
          description:
            'Pseudo-S terminal en II, III, aVF respecto a una versión NSR del mismo ECG',
        },
      ];

    case 'avrt':
      return [
        {
          id: 'avrt_p_prime_negative_inferior',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF',
          leads: INFERIOR_LEADS,
          measure: 'retrograde_p_prime_polarity',
          condition: {
            operator: 'polarity_is',
            expectedValue: 'negative',
            thresholdRef: 'spec.avrt.minRetroPPresenceRatio',
          },
          severity: 'error',
          description: "Onda P' retrógrada negativa en II, III y aVF",
        },
        {
          id: 'avrt_rp_gt_70ms_separated',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF',
          leads: INFERIOR_LEADS,
          measure: 'retrograde_p_prime_timing',
          condition: {
            operator: 'gt',
            expectedValue: config.spec.avrt.minRpFromQrsOnsetMs,
            thresholdRef: 'spec.avrt.minRpFromQrsOnsetMs',
          },
          severity: 'error',
          description: `RP' > ${config.spec.avrt.minRpFromQrsOnsetMs} ms desde inicio QRS y claramente separada del QRS`,
        },
        {
          id: 'avrt_alternans_warning',
          category: 'specific',
          leadGroupLabel: 'II, V2, V4',
          leads: ['II', 'V2', 'V4'],
          measure: 'qrs_alternans',
          condition: {
            operator: 'detected',
            expectedValue: 'alternans_detected',
            thresholdRef: 'rhythm.alternansMinDeltaRatio',
          },
          severity: 'warning',
          description: 'Alternancia eléctrica de amplitud QRS (warning si está ausente)',
        },
        {
          id: 'avrt_st_depression_high_hr',
          category: 'specific',
          leadGroupLabel: 'II, V4, V5, V6',
          leads: ['II', 'V4', 'V5', 'V6'],
          measure: 'st_deviation_high_hr',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.avrt.stDepressionThresholdMv,
            thresholdRef: 'spec.avrt.stDepressionThresholdMv',
            conditionalNote: `Aplica a FC ≥ ${config.spec.avrt.highHrThresholdBpm} lpm`,
          },
          severity: 'error',
          description: `Descenso del ST (≤ ${config.spec.avrt.stDepressionThresholdMv} mV en J+60 ms) a frecuencias altas`,
        },
      ];

    case 'afib':
      return [
        {
          id: 'afib_rr_irregularly_irregular',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'rr_irregularity_high',
          condition: {
            operator: 'gte',
            expectedValue: config.spec.afib.minRrCv,
            thresholdRef: 'spec.afib.minRrCv',
          },
          severity: 'error',
          description: 'RR irregularmente irregular (CV alto)',
        },
        {
          id: 'afib_no_organized_p',
          category: 'specific',
          leadGroupLabel: 'II, V1',
          leads: ['II', 'V1'],
          measure: 'no_organized_p_wave',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.afib.maxOrganizedPPresenceRatio,
            thresholdRef: 'spec.afib.maxOrganizedPPresenceRatio',
          },
          severity: 'error',
          description: 'Sin onda P organizada antes de los QRS',
        },
      ];

    case 'aflutter':
      return [
        {
          id: 'aflutter_f_wave_rate',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF',
          leads: INFERIOR_LEADS,
          measure: 'flutter_f_wave_rate',
          condition: {
            operator: 'between',
            expectedValue: [
              config.spec.aflutter.minFlutterRatePerMin,
              config.spec.aflutter.maxFlutterRatePerMin,
            ],
            thresholdRef: 'spec.aflutter.minFlutterRatePerMin..maxFlutterRatePerMin',
          },
          severity: 'error',
          description: `Ondas F auriculares entre ${config.spec.aflutter.minFlutterRatePerMin} y ${config.spec.aflutter.maxFlutterRatePerMin}/min`,
        },
        {
          id: 'aflutter_f_waves_negative_inferior',
          category: 'specific',
          leadGroupLabel: 'II, III, aVF',
          leads: INFERIOR_LEADS,
          measure: 'flutter_f_wave_polarity',
          condition: {
            operator: 'polarity_is',
            expectedValue: 'negative',
            thresholdRef: 'spec.aflutter.minNegativeFraction',
          },
          severity: 'error',
          description: 'Ondas F predominantemente negativas (dientes de sierra) en II, III y aVF',
        },
        {
          id: 'aflutter_2to1_rate_around_150',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'flutter_2to1_ventricular_rate',
          condition: {
            operator: 'between',
            expectedValue: [
              config.spec.aflutter.twoToOneTargetHrBpm - config.spec.aflutter.twoToOneHrToleranceBpm,
              config.spec.aflutter.twoToOneTargetHrBpm + config.spec.aflutter.twoToOneHrToleranceBpm,
            ],
            thresholdRef: 'spec.aflutter.twoToOneTargetHrBpm±twoToOneHrToleranceBpm',
            conditionalNote: 'Aplica cuando la conducción es regular 2:1 (RR regular y FC > 115 lpm)',
          },
          severity: 'warning',
          description: 'En flutter 2:1 regular, la frecuencia ventricular ronda 150 lpm',
        },
      ];

    case 'avb_3':
      return [
        {
          id: 'avb3_pp_regular',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'pp_regularity',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.avb3.maxPpCv,
            thresholdRef: 'spec.avb3.maxPpCv',
          },
          severity: 'error',
          description: 'Intervalos PP regulares',
        },
        {
          id: 'avb3_rr_regular_and_slower',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'rr_regular_slower_than_pp',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.avb3.maxRrCv,
            thresholdRef: 'spec.avb3.maxRrCv',
          },
          severity: 'error',
          description: 'Intervalos RR regulares y más lentos que los intervalos PP',
        },
        {
          id: 'avb3_more_p_than_qrs',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'p_greater_than_qrs',
          condition: {
            operator: 'gte',
            expectedValue: config.spec.avb3.minPToQrsRatio,
            thresholdRef: 'spec.avb3.minPToQrsRatio',
          },
          severity: 'error',
          description: 'Más ondas P detectadas que complejos QRS',
        },
        {
          id: 'avb3_no_fixed_pr',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'pr_variable_dissociation',
          condition: {
            operator: 'gte',
            expectedValue: config.spec.avb3.minPrStdMs,
            thresholdRef: 'spec.avb3.minPrStdMs',
          },
          severity: 'error',
          description: 'Sin relación fija PR (disociación AV con PR variable)',
        },
      ];

    case 'avb_2_mobitz1':
      return [
        {
          id: 'avb2_mobitz1_wenckebach',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'wenckebach_pr_progression_and_recovery',
          condition: {
            operator: 'wenckebach_cycle',
            expectedValue: config.spec.avb2Mobitz1.minPrIncrementBeforePauseMs,
            thresholdRef: 'spec.avb2Mobitz1.minPrIncrementBeforePauseMs',
          },
          severity: 'error',
          description:
            'Alargamiento progresivo del PR antes de la pausa y acortamiento (recuperación) del PR tras la pausa',
        },
      ];

    case 'vt_mono':
      return [
        {
          id: 'vt_mono_wide_qrs',
          category: 'specific',
          leadGroupLabel: 'II, V1, V6',
          leads: ['II', 'V1', 'V6'],
          measure: 'qrs_duration_wide',
          condition: {
            operator: 'gte',
            expectedValue: config.spec.vtMono.minQrsDurationMs,
            thresholdRef: 'spec.vtMono.minQrsDurationMs',
          },
          severity: 'error',
          description: `QRS ≥ ${config.spec.vtMono.minQrsDurationMs} ms`,
        },
        {
          id: 'vt_mono_regular',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'rr_regularity',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.vtMono.maxRrCv,
            thresholdRef: 'spec.vtMono.maxRrCv',
          },
          severity: 'error',
          description: 'Ritmo regular (CV de RR bajo)',
        },
        {
          id: 'vt_mono_hr_above_100',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'heart_rate_above',
          condition: {
            operator: 'gt',
            expectedValue: config.spec.vtMono.minHeartRateBpm,
            thresholdRef: 'spec.vtMono.minHeartRateBpm',
          },
          severity: 'error',
          description: `Frecuencia ventricular > ${config.spec.vtMono.minHeartRateBpm} lpm`,
        },
        {
          id: 'vt_mono_p_dissociation',
          category: 'specific',
          leadGroupLabel: 'II, V1',
          leads: ['II', 'V1'],
          measure: 'vt_p_dissociation_when_detectable',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.vtMono.maxPToQrsRatioWhenDissociated,
            thresholdRef: 'spec.vtMono.maxPToQrsRatioWhenDissociated',
            conditionalNote: 'Evalúa disociación AV (P < QRS / sin relación 1:1 fija) cuando existen ondas P detectables',
          },
          severity: 'warning',
          description: 'Disociación AV (frecuencia auricular distinta e independiente de la TV) cuando las P son detectables',
        },
      ];

    case 'vfib':
      return [
        {
          id: 'vfib_no_identifiable_qrs',
          category: 'specific',
          leadGroupLabel: 'II (y derivaciones frontales)',
          leads: FRONTAL_LEADS,
          measure: 'vfib_no_identifiable_qrs',
          condition: {
            operator: 'lte',
            expectedValue: config.spec.vfib.maxIdentifiableQrsCount,
            thresholdRef: 'spec.vfib.maxIdentifiableQrsCount',
          },
          severity: 'error',
          description: 'Sin complejos QRS organizados identificables',
        },
        {
          id: 'vfib_variable_amplitude',
          category: 'specific',
          leadGroupLabel: 'II',
          leads: ['II'],
          measure: 'vfib_variable_amplitude',
          condition: {
            operator: 'gte',
            expectedValue: config.spec.vfib.minAmplitudeVariationRatio,
            thresholdRef: 'spec.vfib.minAmplitudeVariationRatio',
          },
          severity: 'error',
          description: 'Ondulaciones caóticas de amplitud variable',
        },
      ];

    case 'asystole':
      return [
        {
          id: 'asystole_isoelectric_all_leads',
          category: 'specific',
          leadGroupLabel: 'Todas las 12 derivaciones',
          leads: [...ALL_LEADS],
          measure: 'asystole_isoelectric',
          condition: {
            operator: 'lt',
            expectedValue: config.spec.asystole.maxPeakToPeakMv,
            thresholdRef: 'spec.asystole.maxPeakToPeakMv',
          },
          severity: 'error',
          description: 'Señal isoeléctrica en todas las 12 derivaciones',
        },
      ];

    default:
      return [];
  }
}

export function buildMorphologySpec(
  config: MorphologyThresholdsConfig = DEFAULT_MORPHOLOGY_CONFIG
): Record<RhythmId, Expectation[]> {
  const spec = {} as Record<RhythmId, Expectation[]>;
  for (const rId of ALL_RHYTHM_IDS) {
    const specific = buildSpecificExpectationsForRhythm(rId, config);
    const common = buildCommonExpectationsForRhythm(rId, config);
    // Deduplicate common rules already explicitly covered by specific rules on the same rhythm
    const specificIds = new Set(specific.map((e) => e.id));
    const filteredCommon = common.filter((ce) => {
      if (rId === 'nsr' && (ce.id === 'common_sinus_p_pos' || ce.id === 'common_sinus_p_neg_avr')) {
        return false;
      }
      if (rId === 'vt_mono' && ce.id === 'common_qrs_wide') {
        return false;
      }
      return !specificIds.has(ce.id);
    });
    spec[rId] = [...specific, ...filteredCommon];
  }
  return spec;
}

export function buildMorphologySpecMeta(): Record<RhythmId, RhythmSpecMeta> {
  const meta = {} as Record<RhythmId, RhythmSpecMeta>;
  for (const rId of ALL_RHYTHM_IDS) {
    const specified = SPECIFIED_RHYTHM_IDS.has(rId);
    meta[rId] = {
      rhythmId: rId,
      specified,
      status: specified ? 'especificada' : 'sin especificación morfológica',
    };
  }
  return meta;
}

export const MORPHOLOGY_SPEC: Record<RhythmId, Expectation[]> = buildMorphologySpec(
  DEFAULT_MORPHOLOGY_CONFIG
);

export const MORPHOLOGY_SPEC_META: Record<RhythmId, RhythmSpecMeta> = buildMorphologySpecMeta();

export function getRhythmSpecStatus(rhythmId: RhythmId): RhythmSpecStatus {
  return MORPHOLOGY_SPEC_META[rhythmId].status;
}
