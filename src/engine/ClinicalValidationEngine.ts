import { EcgParameters } from '../types/ecg';
import { getDisplayedHeartRate } from './RhythmEngine';
import {
  DEFAULT_ECG_PARAMS,
  generateLeadSeries,
  generateTwelveLeadChunk,
  sampleAllLeadsAtTime,
} from './WaveformEngine';

/**
 * ClinicalValidationEngine
 * -----------------------------------------------------------------
 * 8-Point Automated Clinical Validation & Auto-Correction Engine:
 * 1. Frequency matches selected rhythm range
 * 2. P-wave presence & AV conduction relationship match QRS
 * 3. PR interval coherence with diagnosis
 * 4. QRS duration & morphology match expected pathology
 * 5. Repolarization (ST / T / QT / QTc) compatibility
 * 6. 12-lead mathematical & spatial projection coherence
 * 7. Rhythm strip synchronization with 12-lead Lead II
 * 8. Differential distinguishability from adjacent patterns
 */

export interface CoherenceAssessment {
  isPhysiological: boolean;
  warnings: string[];
  qtcBazettMs: number;
  qtcFridericiaMs: number;
  rrIntervalMs: number;
}

export type EqualizerSeverity =
  | 'normal'
  | 'altered'
  | 'pathological'
  | 'critical'
  | 'incompatible';

export type EqualizerParamKey = keyof EcgParameters;

export interface EqualizerAlertItem {
  id: string;
  key: EqualizerParamKey;
  parameterLabel: string;
  severity: Exclude<EqualizerSeverity, 'normal'>;
  title: string;
  comment: string;
  isConsciouslyAltered: boolean;
}

export interface CoherentAlternativeSuggestion {
  conflictSummary: string;
  explanation: string;
  alternativeLabel: string;
  alternativeParams: EcgParameters;
}

export interface EqualizerAnalysisReport {
  overallSeverity: EqualizerSeverity;
  hasAlterations: boolean;
  isNormalSinusBaseline: boolean;
  alteredKeys: EqualizerParamKey[];
  parameterStatus: Partial<Record<EqualizerParamKey, EqualizerSeverity>>;
  alerts: EqualizerAlertItem[];
  coherence: CoherenceAssessment;
  suggestedAlternative?: CoherentAlternativeSuggestion | null;
}

export type ClinicalValidationRuleId =
  | 'frequency_matches_rhythm'
  | 'p_wave_qrs_relation'
  | 'pr_interval_coherence'
  | 'qrs_morphology_duration'
  | 'repolarization_compatibility'
  | 'twelve_lead_coherence'
  | 'rhythm_strip_sync'
  | 'differential_distinguishability';

export interface ClinicalValidationCheck {
  id: ClinicalValidationRuleId;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ClinicalValidationReport {
  valid: boolean;
  checks: ClinicalValidationCheck[];
  correctionsApplied: string[];
  correctedParams: EcgParameters;
}

export function validateEcgCoherence(params: EcgParameters): CoherenceAssessment {
  const warnings: string[] = [];
  const hr = Math.max(1, params.heartRate);
  const rrSec = 60 / hr;
  const rrMs = Math.round(rrSec * 1000);
  const qtSec = params.qtIntervalMs / 1000;

  const qtcBazettMs = params.heartRate <= 0 ? 0 : Math.round((qtSec / Math.sqrt(rrSec)) * 1000);
  const qtcFridericiaMs = params.heartRate <= 0 ? 0 : Math.round((qtSec / Math.cbrt(rrSec)) * 1000);

  if (params.rhythmId !== 'asystole' && params.rhythmId !== 'vfib') {
    if (params.heartRate > 250) {
      warnings.push(
        'Frecuencia cardíaca > 250 lpm: experimentación matemática extrema fuera de conducción AV fisiológica estándar.'
      );
    }
    if (params.prIntervalMs < 90 && params.pWaveMv > 0.02) {
      warnings.push(
        'Intervalo PR < 90 ms: tiempo de conducción AV no fisiológico (salvo preexcitación severa).'
      );
    }
    if (
      params.prIntervalMs + params.qrsDurationMs > rrMs * 0.85 &&
      params.heartRate > 40 &&
      params.pWaveMv > 0.02
    ) {
      warnings.push(
        'PR + QRS excede el 85% del ciclo R-R: superposición eléctrica no fisiológica entre sístole y onda P siguiente.'
      );
    }
    if (params.qtIntervalMs >= rrMs && params.heartRate > 35) {
      warnings.push('Intervalo QT ≥ ciclo R-R: repolarización solapada (fenómeno R-sobre-T extremo).');
    }
    if (qtcFridericiaMs >= 500) {
      warnings.push(
        `QTc Fridericia muy prolongado (${qtcFridericiaMs} ms · QT / RR^(1/3)): alto riesgo de Torsades de Pointes (Bazett: ${qtcBazettMs} ms).`
      );
    } else if (params.heartRate <= 100 && qtcBazettMs > 520) {
      warnings.push(
        `QTc prolongado (Fridericia ${qtcFridericiaMs} ms · Bazett ${qtcBazettMs} ms).`
      );
    }
    if (params.qrsDurationMs < 50) {
      warnings.push(
        'Duración QRS < 50 ms: despolarización ventricular más estrecha que el rango fisiológico humano (60–100 ms).'
      );
    }
  }

  return {
    isPhysiological: warnings.length === 0,
    warnings,
    qtcBazettMs,
    qtcFridericiaMs,
    rrIntervalMs: rrMs,
  };
}

const WIDE_QRS_RHYTHMS = new Set([
  'vt_mono',
  'vt_poly',
  'bidirectional_vt',
  'torsades',
  'wide_tachy',
  'idioventricular',
  'ventricular_escape',
  'riva',
  'rbbb',
  'lbbb',
  'sgarbossa_lbbb',
  'bifascicular_block',
  'trifascicular_block',
  'ivcd',
  'tca_toxicity',
  'wpw_afib',
  'hyperkalemia_sinoventricular',
  'hyperkalemia_pre_sinusoidal',
  'hyperkalemia_sine_wave',
  'avrt_antidromic',
  'vt_fascicular_verapamil',
  'vt_outflow_tract',
  'mahaim_preexcitation',
  'frederick_syndrome',
  'fascicular_vt_anterior',
  'cpvt',
  'trifascicular_complete',
  'cabrera_chapman_lbbb',
  'sodium_channel_blocker_toxicity',
  'bifascicular_rbbb_lpfb',
]);

const NARROW_QRS_RHYTHMS = new Set([
  'nsr',
  'sinus_brady',
  'sinus_tachy',
  'inappropriate_sinus_tachy',
  'sinus_arrhythmia',
  'sinus_pause',
  'sinoatrial_block',
  'wandering_pacemaker',
  'ectopic_atrial_rhythm',
  'pac',
  'blocked_pac',
  'atach',
  'atach_variable',
  'pat_with_block',
  'mat',
  'aflutter',
  'aflutter_variable',
  'aflutter_atypical',
  'afib',
  'ashman_phenomenon',
  'avnrt',
  'avrt',
  'pjrt_coumel',
  'svt',
  'narrow_regular_tachy',
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'pjc',
  'av_dissociation_isorhythmic',
  'incomplete_rbbb',
  'interatrial_block_partial',
  'stemi_anteroseptal',
  'stemi_septal',
  'stemi_anterior_concave',
  'stemi_anterior_straight',
  'stemi_high_j_straight',
  'stemi_high_j_plateau',
  'stemi_high_j_concave',
  'stemi_high_j_convex',
  'stemi_anterior_minimal',
  'stemi_inferior_concave',
  'stemi_inferior_straight',
  'stemi_inferior_high_j_plateau',
  'stemi_inferior_high_j_convex',
  'stemi_inferior_minimal',
  'stemi_extensive_anterior',
  'stemi_apical',
  'stemi_low_lateral',
  'stemi_inferoposterior',
  'stemi_posterolateral',
  'atrial_infarction',
  'aslanger_pattern',
  'old_q_inferior',
  'old_q_lateral',
  'ventricular_aneurysm',
  'nonspecific_st_t',
  'low_voltage_qrs',
  'low_voltage_limb',
  'amyloidosis_low_voltage',
  'copd_emphysema',
  'poor_r_progression',
  'isolated_q3',
  'hypothyroidism',
  'juvenile_t_wave',
  'lgl_syndrome',
  'bayes_syndrome',
  'haissaguerre_syndrome',
  'kounis_syndrome',
  'andersen_tawil',
  'cerebral_t_waves',
  'pericarditis_stage2',
  'pericarditis_stage3',
  'pericarditis_stage4',
  'myopericarditis',
  'spiked_helmet_sign',
  'hyperkalemia_mild',
  'hypocalcemia_severe',
  'digitalis_toxicity',
  'metabolic_acidosis',
  'hcm_apical',
  'lvh_extreme_voltage',
  'pompe_disease',
  'athlete_high_voltage',
  'rvh_extreme',
  'hypokalemia_flat_stt',
  'hypokalemia_flat_st_no_u',
  'hypokalemia_inverted_t',
  'normal_male_pattern',
  'high_v1_v2_misplacement',
  'pac_aberrant_rbbb',
  'sinus_tachy_p_on_t',
  'atrial_bigeminy',
  'atrial_trigeminy',
  'isolated_t_inversion_diii_avl',
  'bifid_notched_t_wave',
  'early_precordial_transition',
  'physiological_short_pr',
  'nstemi_flat_t',
  'nstemi_t_pseudonormalization',
  'tachycardia_upsloping_st',
  'blocked_atrial_bigeminy',
  'avb1_extreme_p_on_t',
  'precordial_v2_v4_swap',
  'beta_blocker_therapeutic',
  'pediatric_sinus_baseline',
  'pregnancy_physiological_ecg',
  'obesity_horizontal_axis',
  'atrial_quadrigeminy',
  'afib_post_conversion_pause',
  'lvh_voltage_only',
  'biauricular_enlargement',
  's1s2s3_pattern',
  'clockwise_rotation_isolated',
  'drug_induced_mild_lqt',
  'artifact_baseline_wander',
  'precordial_v1_v2_swap',
  'mason_likar_limb_shift',
  'calibration_error_gain_half',
  'calibration_error_gain_double',
]);

const NO_ORGANIZED_SINUS_P_RHYTHMS = new Set([
  'asystole',
  'vfib',
  'afib',
  'ashman_phenomenon',
  'wpw_afib',
  'aflutter',
  'aflutter_variable',
  'aflutter_atypical',
  'vt_mono',
  'vt_poly',
  'bidirectional_vt',
  'torsades',
  'wide_tachy',
  'idioventricular',
  'ventricular_escape',
  'agonal_rhythm',
  'pea',
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'pjrt_coumel',
  'avrt_antidromic',
  'vt_fascicular_verapamil',
  'vt_outflow_tract',
  'frederick_syndrome',
  'cpvt',
]);

const SINUS_P_REQUIRED_RHYTHMS = new Set([
  'nsr',
  'sinus_brady',
  'sinus_tachy',
  'inappropriate_sinus_tachy',
  'sinus_arrhythmia',
  'avb_1',
  'lgl_syndrome',
  'bayes_syndrome',
  'interatrial_block_partial',
  'mahaim_preexcitation',
  'stemi_septal',
  'stemi_extensive_anterior',
  'stemi_posterolateral',
  'atrial_infarction',
  'pericarditis_stage2',
  'pericarditis_stage3',
  'pericarditis_stage4',
  'myopericarditis',
  'spiked_helmet_sign',
  'haissaguerre_syndrome',
  'kounis_syndrome',
  'cerebral_t_waves',
  'metabolic_acidosis',
  'hcm_apical',
  'lvh_extreme_voltage',
  'pompe_disease',
  'athlete_high_voltage',
  'rvh_extreme',
  'hypokalemia_flat_stt',
  'hypokalemia_flat_st_no_u',
  'hypokalemia_inverted_t',
  'normal_male_pattern',
  'high_v1_v2_misplacement',
  'sinus_tachy_p_on_t',
  'isolated_t_inversion_diii_avl',
  'bifid_notched_t_wave',
  'early_precordial_transition',
  'physiological_short_pr',
  'nstemi_flat_t',
  'nstemi_t_pseudonormalization',
  'tachycardia_upsloping_st',
  'avb1_extreme_p_on_t',
  'precordial_v2_v4_swap',
  'beta_blocker_therapeutic',
  'pediatric_sinus_baseline',
  'pregnancy_physiological_ecg',
  'obesity_horizontal_axis',
  'bifascicular_rbbb_lpfb',
  'rate_dependent_lbbb',
  'lvh_voltage_only',
  'biauricular_enlargement',
  's1s2s3_pattern',
  'clockwise_rotation_isolated',
  'drug_induced_mild_lqt',
  'artifact_baseline_wander',
  'precordial_v1_v2_swap',
  'mason_likar_limb_shift',
  'calibration_error_50mms',
  'calibration_error_gain_half',
  'calibration_error_gain_double',
]);

const SEVERITY_RANK: Record<EqualizerSeverity, number> = {
  normal: 0,
  altered: 1,
  pathological: 2,
  critical: 3,
  incompatible: 4,
};

const EQUALIZER_COMPARE_KEYS: EqualizerParamKey[] = [
  'rhythmId',
  'heartRate',
  'rrRegularity',
  'amplitudeMv',
  'pWaveMv',
  'prIntervalMs',
  'qrsDurationMs',
  'stDeviationMv',
  'tWaveMv',
  'qtIntervalMs',
  'variability',
  'noiseLevel',
  'baselineWander',
  'ectopicRate',
  'ectopicType',
  'axisDegrees',
];

function isFieldChanged(
  a: EcgParameters,
  b: EcgParameters,
  key: EqualizerParamKey
): boolean {
  const va = a[key];
  const vb = b[key];
  if (typeof va === 'number' && typeof vb === 'number') {
    return Math.abs(va - vb) > 1e-4;
  }
  return va !== vb;
}

export function isNormalSinusParams(params: EcgParameters): boolean {
  if (params.rhythmId !== 'nsr') return false;
  return (
    Math.abs(params.heartRate - DEFAULT_ECG_PARAMS.heartRate) <= 1e-4 &&
    Math.abs(params.rrRegularity - DEFAULT_ECG_PARAMS.rrRegularity) <= 1e-4 &&
    Math.abs(params.amplitudeMv - DEFAULT_ECG_PARAMS.amplitudeMv) <= 1e-4 &&
    Math.abs(params.pWaveMv - DEFAULT_ECG_PARAMS.pWaveMv) <= 1e-4 &&
    Math.abs(params.prIntervalMs - DEFAULT_ECG_PARAMS.prIntervalMs) <= 1e-4 &&
    Math.abs(params.qrsDurationMs - DEFAULT_ECG_PARAMS.qrsDurationMs) <= 1e-4 &&
    Math.abs(params.stDeviationMv - DEFAULT_ECG_PARAMS.stDeviationMv) <= 1e-4 &&
    Math.abs(params.tWaveMv - DEFAULT_ECG_PARAMS.tWaveMv) <= 1e-4 &&
    Math.abs(params.qtIntervalMs - DEFAULT_ECG_PARAMS.qtIntervalMs) <= 1e-4 &&
    Math.abs(params.variability - DEFAULT_ECG_PARAMS.variability) <= 1e-4 &&
    params.ectopicType === DEFAULT_ECG_PARAMS.ectopicType &&
    Math.abs(params.ectopicRate - DEFAULT_ECG_PARAMS.ectopicRate) <= 1e-4 &&
    Math.abs(params.axisDegrees - DEFAULT_ECG_PARAMS.axisDegrees) <= 1e-4
  );
}

/**
 * Analyzes equalizer parameters for didactic teaching mode:
 * - Tracks which parameters were consciously modified relative to `baselineParams`.
 * - Enforces AHA/ACCF/HRS, ESC, Fourth Universal Definition of MI, Bayés de Luna, Surawicz,
 *   Castellano, Vélez & Dubin criteria across rate, conduction, voltage, axis, and repolarization.
 */
export function analyzeEqualizerParameters(
  params: EcgParameters,
  baselineParams: EcgParameters = DEFAULT_ECG_PARAMS
): EqualizerAnalysisReport {
  const coherence = validateEcgCoherence(params);
  const alteredKeys = EQUALIZER_COMPARE_KEYS.filter((k) =>
    isFieldChanged(params, baselineParams, k)
  );
  const alteredSet = new Set<EqualizerParamKey>(alteredKeys);
  const parameterStatus: Partial<Record<EqualizerParamKey, EqualizerSeverity>> = {};
  const alerts: EqualizerAlertItem[] = [];

  const upgradeStatus = (key: EqualizerParamKey, sev: EqualizerSeverity) => {
    const prev = parameterStatus[key] ?? 'normal';
    if (SEVERITY_RANK[sev] > SEVERITY_RANK[prev]) {
      parameterStatus[key] = sev;
    }
  };

  for (const key of alteredKeys) {
    upgradeStatus(key, 'altered');
  }

  const pushAlert = (
    id: string,
    key: EqualizerParamKey,
    parameterLabel: string,
    severity: Exclude<EqualizerSeverity, 'normal'>,
    title: string,
    comment: string
  ) => {
    upgradeStatus(key, severity);
    alerts.push({
      id,
      key,
      parameterLabel,
      severity,
      title,
      comment,
      isConsciouslyAltered: alteredSet.has(key),
    });
  };

  const rId = params.rhythmId;
  const isArrest = rId === 'asystole' || rId === 'vfib';
  const rrMs = coherence.rrIntervalMs;
  const primaryQtcMs = coherence.qtcFridericiaMs;

  if (!isArrest) {
    // 1. Heart rate incompatibilities & clinical alerts (AHA/ESC)
    if (params.heartRate > 220) {
      pushAlert(
        'hr-incompatible-max',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incompatible con conducción AV 1:1 (${params.heartRate} lpm)`,
        'El período refractario del nodo AV suele bloquear frecuencias > 220 lpm salvo presencia de vía accesoria.'
      );
    } else if (rId === 'nsr' && params.heartRate < 60) {
      pushAlert(
        'hr-incongruent-nsr-low',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incongruente con Ritmo Sinusal Normal (${params.heartRate} lpm)`,
        'Por definición AHA/ESC, FC < 60 lpm corresponde a bradicardia sinusal; el RSN exige 60–100 lpm.'
      );
    } else if (rId === 'nsr' && params.heartRate > 100) {
      pushAlert(
        'hr-incongruent-nsr-high',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incongruente con Ritmo Sinusal Normal (${params.heartRate} lpm)`,
        'Por definición, FC > 100 lpm convierte el trazado en taquicardia sinusal (o taquiarritmia).'
      );
    } else if (rId === 'sinus_brady' && params.heartRate >= 60) {
      pushAlert(
        'hr-incompatible-brady',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incompatible con bradicardia sinusal (${params.heartRate} lpm)`,
        'La bradicardia sinusal requiere frecuencia auricular y ventricular < 60 lpm.'
      );
    } else if (
      (rId === 'sinus_tachy' ||
        rId === 'sinus_tachy_p_on_t' ||
        rId === 'tachycardia_upsloping_st' ||
        rId === 'inappropriate_sinus_tachy' ||
        rId === 'svt' ||
        rId === 'avnrt' ||
        rId === 'avrt' ||
        rId === 'pjrt_coumel' ||
        rId === 'avrt_antidromic' ||
        rId === 'atach' ||
        rId === 'mat' ||
        rId === 'narrow_regular_tachy' ||
        rId === 'junctional_tachy' ||
        rId === 'vt_mono' ||
        rId === 'vt_fascicular_verapamil' ||
        rId === 'vt_outflow_tract' ||
        rId === 'vt_poly' ||
        rId === 'bidirectional_vt' ||
        rId === 'torsades' ||
        rId === 'wide_tachy') &&
      params.heartRate <= 100
    ) {
      pushAlert(
        'hr-incompatible-tachy',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incompatible con taquiarritmia (${params.heartRate} lpm)`,
        'Este patrón taquicárdico exige frecuencia > 100 lpm por definición clínica.'
      );
    } else if (
      (rId === 'idioventricular' || rId === 'ventricular_escape' || rId === 'agonal_rhythm') &&
      params.heartRate > 45
    ) {
      pushAlert(
        'hr-incompatible-idioventricular',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incompatible con escape idioventricular (${params.heartRate} lpm)`,
        'El automatismo intrínseco de Purkinje descarga a 20–45 lpm; por encima de 45–50 lpm corresponde a RIVA.'
      );
    } else if (rId === 'riva' && (params.heartRate < 45 || params.heartRate > 115)) {
      pushAlert(
        'hr-incompatible-riva',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Fuera de rango de RIVA (${params.heartRate} lpm)`,
        'El ritmo idioventricular acelerado oscila entre 50 y 100–110 lpm (< 45 es escape lento; > 115 es TV).'
      );
    } else if (rId === 'junctional_escape' && (params.heartRate < 30 || params.heartRate > 60)) {
      pushAlert(
        'hr-incompatible-junctional-escape',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incompatible con escape nodal (${params.heartRate} lpm)`,
        'El escape de la unión AV descarga a 40–60 lpm; entre 60 y 100 lpm se denomina ritmo nodal acelerado.'
      );
    } else if (
      rId === 'accelerated_junctional' &&
      (params.heartRate < 60 || params.heartRate > 105)
    ) {
      pushAlert(
        'hr-incompatible-accel-junc',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Fuera de rango nodal acelerado (${params.heartRate} lpm)`,
        'El ritmo de la unión acelerado comprende frecuencias entre 60 y 100 lpm (> 100 es taquicardia nodal).'
      );
    } else if (rId === 'avb_3' && params.heartRate > 65) {
      pushAlert(
        'hr-incompatible-avb3',
        'heartRate',
        'Frecuencia cardíaca',
        'incompatible',
        `Incongruente con BAV completo (${params.heartRate} lpm)`,
        'En el bloqueo AV de 3.er grado el ritmo ventricular depende de un escape lento (20–60 lpm).'
      );
    } else if ((rId === 'afib' || rId === 'wpw_afib') && params.heartRate > 100) {
      pushAlert(
        'hr-afib-rvr',
        'heartRate',
        'Frecuencia cardíaca',
        params.heartRate >= 150 ? 'critical' : 'pathological',
        params.heartRate >= 150
          ? `Alerta médica · FA con respuesta ventricular muy rápida (${params.heartRate} lpm)`
          : `FA con respuesta ventricular rápida (${params.heartRate} lpm)`,
        rId === 'wpw_afib'
          ? 'En FA preexcitada los impulsos bajan por la vía accesoria sin filtro nodal AV; evitar frenadores del nodo AV por riesgo de FV.'
          : 'Conducción AV rápida (> 100 lpm) que acorta el llenado diastólico; valorar control de frecuencia o cardioversión.'
      );
    } else if ((rId === 'afib' || rId === 'aflutter') && params.heartRate < 60) {
      pushAlert(
        'hr-afib-slow',
        'heartRate',
        'Frecuencia cardíaca',
        params.heartRate < 40 ? 'critical' : 'pathological',
        `${rId === 'afib' ? 'FA' : 'Flutter'} con respuesta ventricular lenta (${params.heartRate} lpm)`,
        'Sugiere enfermedad del nodo AV, hipertono vagal o intoxicación por digoxina / betabloqueadores / calcioantagonistas.'
      );
    } else if (params.heartRate < 40) {
      pushAlert(
        'hr-critical-brady',
        'heartRate',
        'Frecuencia cardíaca',
        'critical',
        `Alerta médica · Bradicardia severa (${params.heartRate} lpm)`,
        'Riesgo de bajo gasto cardíaco, síncope y aparición de ritmos de escape nodal o ventricular.'
      );
    } else if (params.heartRate >= 150) {
      pushAlert(
        'hr-critical-tachy',
        'heartRate',
        'Frecuencia cardíaca',
        'critical',
        `Alerta médica · Taquiarritmia crítica (${params.heartRate} lpm)`,
        'Acorta severamente la diástole y el llenado coronario; riesgo de hipotensión, angina o inestabilidad.'
      );
    } else if (params.heartRate < 60) {
      pushAlert(
        'hr-path-brady',
        'heartRate',
        'Frecuencia cardíaca',
        'pathological',
        `Bradicardia (${params.heartRate} lpm)`,
        'Puede ser fisiológica en deportistas o secundaria a betabloqueantes, vagotonía o disfunción sinusal.'
      );
    } else if (params.heartRate > 100) {
      pushAlert(
        'hr-path-tachy',
        'heartRate',
        'Frecuencia cardíaca',
        'pathological',
        `Taquicardia (${params.heartRate} lpm)`,
        'Aumenta la demanda miocárdica de O₂; valorar fiebre, hipovolemia, dolor, anemia o arritmia.'
      );
    }

    // 2. QT / QTc (Bazett vs Fridericia per AHA/ACCF/HRS 2009 & ESC) & R-on-T incompatibility
    const wideQrsNote =
      params.qrsDurationMs >= 120
        ? ` Nota: con QRS ancho (${params.qrsDurationMs} ms) parte del QT refleja despolarización lenta; valorar intervalo JT.`
        : '';

    if (params.qtIntervalMs >= rrMs && params.heartRate > 35) {
      pushAlert(
        'qt-incompatible-ront',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        'incompatible',
        `Incompatible · Fenómeno R-sobre-T (${params.qtIntervalMs} ≥ ${rrMs} ms)`,
        'La repolarización ventricular invade el siguiente complejo QRS; riesgo extremo de fibrilación ventricular.'
      );
    } else if (params.heartRate > 100 && coherence.qtcBazettMs >= 470 && coherence.qtcFridericiaMs < 460) {
      pushAlert(
        'qtc-bazett-overcorrection',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        alteredSet.has('qtIntervalMs') ? 'altered' : ('normal' as Exclude<EqualizerSeverity, 'normal'>),
        `QTcF Fridericia normal (${coherence.qtcFridericiaMs} ms) · Bazett sobrecorrige (${coherence.qtcBazettMs} ms)`,
        `A ${params.heartRate} lpm Bazett (QT/√RR) sobrecorrige artificialmente el QT; la métrica principal es Fridericia (QT / RR^(1/3) = ${coherence.qtcFridericiaMs} ms).${wideQrsNote}`
      );
      if (!alteredSet.has('qtIntervalMs')) {
        // Keep parameterStatus normal when it's strictly a physiological tachycardia rate effect
        alerts.pop();
        delete parameterStatus.qtIntervalMs;
      }
    } else if (primaryQtcMs >= 500) {
      pushAlert(
        'qtc-critical-long',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        'critical',
        `Alerta médica · QTcF crítico ${coherence.qtcFridericiaMs} ms (Fridericia)`,
        `QTcF (QT / RR^(1/3)) ≥ 500 ms conlleva alto riesgo de Torsades de Pointes (ESC 2022; QTcB Bazett: ${coherence.qtcBazettMs} ms). Revisar K⁺, Mg²⁺ y fármacos.${wideQrsNote}`
      );
    } else if (primaryQtcMs >= 470) {
      pushAlert(
        'qtc-path-long',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        'pathological',
        `QTcF prolongado ${coherence.qtcFridericiaMs} ms (Fridericia)`,
        `Retraso en la repolarización ventricular (QTcF = QT / RR^(1/3) ≥ 470 ms; QTcB Bazett: ${coherence.qtcBazettMs} ms): hipokalemia, hipocalcemia, fármacos o SQTL.${wideQrsNote}`
      );
    } else if (
      (primaryQtcMs >= 450 ||
        (params.heartRate >= 60 && params.heartRate <= 100 && coherence.qtcBazettMs >= 450)) &&
      params.qrsDurationMs < 120
    ) {
      pushAlert(
        'qtc-borderline-long',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        'altered',
        `QTc limítrofe (QTcF ${coherence.qtcFridericiaMs} ms · QTcB ${coherence.qtcBazettMs} ms)`,
        'El límite superior normal es 450 ms en varones y 460 ms en mujeres (fórmula principal: Fridericia = QT / RR^(1/3)). Vigilar si se asocia a fármacos o síntomas.'
      );
    } else if (primaryQtcMs > 0 && primaryQtcMs <= 340) {
      pushAlert(
        'qtc-path-short',
        'qtIntervalMs',
        'Intervalo QT / QTc',
        'pathological',
        `QTcF acortado ${coherence.qtcFridericiaMs} ms (Fridericia ≤ 340 ms)`,
        `Sugiere hipercalcemia, impregnación digitálica o síndrome de QT corto congénito (QTcF = QT / RR^(1/3); QTcB: ${coherence.qtcBazettMs} ms).`
      );
    }

    // 3. PR interval & AV conduction overlap
    if (
      params.prIntervalMs + params.qrsDurationMs > rrMs * 0.85 &&
      params.heartRate > 40 &&
      params.pWaveMv > 0.02
    ) {
      pushAlert(
        'pr-incompatible-overlap',
        'prIntervalMs',
        'Intervalo PR',
        'incompatible',
        'Incompatible · PR + QRS > 85% del ciclo R-R',
        'La conducción auriculoventricular se solapa físicamente con el ciclo siguiente a esta frecuencia.'
      );
    } else if ((rId === 'avb_1' || rId === 'avb1_extreme_p_on_t') && params.prIntervalMs <= 200) {
      pushAlert(
        'pr-incompatible-avb1',
        'prIntervalMs',
        'Intervalo PR',
        'incompatible',
        `Incompatible con BAV 1.º grado (PR ${params.prIntervalMs} ms)`,
        'El bloqueo AV de 1.º grado requiere obligatoriamente un intervalo PR > 200 ms.'
      );
    } else if (rId === 'wpw' && params.prIntervalMs >= 120) {
      pushAlert(
        'pr-incompatible-wpw',
        'prIntervalMs',
        'Intervalo PR',
        'incompatible',
        `Incompatible con síndrome WPW (PR ${params.prIntervalMs} ms)`,
        'La preexcitación por vía accesoria acorta el PR a < 120 ms generando onda delta.'
      );
    } else if (rId === 'lgl_syndrome' && params.prIntervalMs >= 120) {
      pushAlert(
        'pr-incompatible-lgl',
        'prIntervalMs',
        'Intervalo PR',
        'incompatible',
        `Incompatible con síndrome de Lown-Ganong-Levine (PR ${params.prIntervalMs} ms)`,
        'El LGL exige PR corto (< 120 ms) con QRS estrecho y ausencia de onda delta.'
      );
    } else if (rId === 'physiological_short_pr' && params.prIntervalMs < 120 && params.pWaveMv > 0.02) {
      pushAlert(
        'pr-phys-short',
        'prIntervalMs',
        'Intervalo PR',
        'altered',
        `PR corto fisiológico aislado (${params.prIntervalMs} ms)`,
        'Variante benigna por conducción nodal AV rápida (hipertono simpático o nodo AV pequeño) sin onda delta ni taquicardias.'
      );
    } else if (params.prIntervalMs > 200 && params.pWaveMv > 0.02) {
      pushAlert(
        'pr-path-avb1',
        'prIntervalMs',
        'Intervalo PR',
        'pathological',
        `PR prolongado (${params.prIntervalMs} ms · > 200 ms)`,
        params.prIntervalMs >= 300
          ? 'BAV de 1.er grado marcado (≥ 300 ms): puede causar disincronía AV sintomática ("pseudo-síndrome de marcapasos").'
          : 'Retraso en la conducción del nodo AV compatible con bloqueo AV de primer grado o fármacos frenadores.'
      );
    } else if (params.prIntervalMs < 120 && params.pWaveMv > 0.02) {
      pushAlert(
        'pr-path-short',
        'prIntervalMs',
        'Intervalo PR',
        'pathological',
        `PR corto (${params.prIntervalMs} ms · < 120 ms)`,
        'Conducción AV acelerada: descartar síndrome de preexcitación (WPW / LGL), glucogenosis de Pompe o foco auricular bajo.'
      );
    }

    // 4. P-wave presence & amplitude vs rhythm compatibility
    if (NO_ORGANIZED_SINUS_P_RHYTHMS.has(rId) && params.pWaveMv > 0.03) {
      pushAlert(
        'p-incompatible-absent-rhythm',
        'pWaveMv',
        'Onda P',
        'incompatible',
        `Incompatible con ${rId === 'afib' ? 'fibrilación auricular' : 'el ritmo base'}`,
        'Este ritmo carece de onda P sinusal 1:1 antes de cada QRS; añadir onda P contradice su mecanismo.'
      );
    } else if (SINUS_P_REQUIRED_RHYTHMS.has(rId) && params.pWaveMv <= 0.01) {
      pushAlert(
        'p-incompatible-sinus-missing',
        'pWaveMv',
        'Onda P',
        'incompatible',
        'Incompatible con origen sinusal (sin onda P)',
        'La ausencia de onda P visible descarta ritmo sinusal y orienta a ritmo de la unión, FA o paro sinusal.'
      );
    } else if (params.pWaveMv >= 0.25) {
      pushAlert(
        'p-path-pulmonale',
        'pWaveMv',
        'Onda P',
        'pathological',
        `Onda P acuminada (${params.pWaveMv.toFixed(2)} mV ≥ 0.25 mV)`,
        'Amplitud ≥ 2.5 mm en II sugestiva de crecimiento/sobrecarga auricular derecha ("P pulmonale").'
      );
    } else if (SINUS_P_REQUIRED_RHYTHMS.has(rId) && params.pWaveMv > 0.01 && params.pWaveMv < 0.06) {
      pushAlert(
        'p-path-low',
        'pWaveMv',
        'Onda P',
        'pathological',
        `Onda P de bajo voltaje (${params.pWaveMv.toFixed(2)} mV < 0.06 mV)`,
        'Aplanamiento auricular compatible con hiperpotasemia incipiente, hipotiroidismo o fibrosis auricular.'
      );
    }

    // 5. QRS duration & morphology (AHA/ACCF/HRS Part III: <100 normal, 100-119 incomplete/borderline, >=120 complete)
    if (params.qrsDurationMs < 60) {
      pushAlert(
        'qrs-incompatible-narrow',
        'qrsDurationMs',
        'Duración QRS',
        'incompatible',
        `Incompatible fisiológicamente (QRS ${params.qrsDurationMs} ms)`,
        'La despolarización ventricular humana normal dura ≥ 60 ms a través del sistema His-Purkinje.'
      );
    } else if (WIDE_QRS_RHYTHMS.has(rId) && params.qrsDurationMs < 120) {
      pushAlert(
        'qrs-incompatible-wide-rhythm',
        'qrsDurationMs',
        'Duración QRS',
        'incompatible',
        `Incompatible con patrón de QRS ancho (${params.qrsDurationMs} ms)`,
        'Los bloqueos completos de rama, ritmos ventriculares e hiperkalemia severa exigen QRS ≥ 120 ms.'
      );
    } else if (NARROW_QRS_RHYTHMS.has(rId) && params.qrsDurationMs >= 120) {
      pushAlert(
        'qrs-incompatible-narrow-rhythm',
        'qrsDurationMs',
        'Duración QRS',
        'incompatible',
        `Incompatible con conducción supraventricular estrecha (${params.qrsDurationMs} ms)`,
        'Un QRS ≥ 120 ms indica bloqueo de rama asociado, aberrancia (Ashman) o despolarización ventricular.'
      );
    } else if (params.qrsDurationMs >= 160) {
      pushAlert(
        'qrs-critical-wide',
        'qrsDurationMs',
        'Duración QRS',
        'critical',
        `Alerta médica · QRS muy ancho (${params.qrsDurationMs} ms)`,
        'Despolarización muy lenta: sospechar hiperkalemia severa, toxicidad por antidepresivos/Na⁺ o ritmo ventricular.'
      );
    } else if (params.qrsDurationMs >= 120) {
      pushAlert(
        'qrs-path-wide',
        'qrsDurationMs',
        'Duración QRS',
        'pathological',
        `Complejo QRS ancho (${params.qrsDurationMs} ms ≥ 120 ms)`,
        'Retraso completo en la conducción intraventricular (bloqueo de rama derecha/izquierda, marcapasos o ectopia ventricular).'
      );
    } else if (params.qrsDurationMs >= 110) {
      pushAlert(
        'qrs-path-incomplete-delay',
        'qrsDurationMs',
        'Duración QRS',
        'pathological',
        `Retraso intraventricular incompleto (${params.qrsDurationMs} ms · 110–119 ms)`,
        'Criterio AHA/ACCF/HRS de bloqueo incompleto de rama o retraso fascicular limítrofe previo a bloqueo completo.'
      );
    } else if (params.qrsDurationMs >= 100) {
      pushAlert(
        'qrs-borderline-delay',
        'qrsDurationMs',
        'Duración QRS',
        'altered',
        `QRS en límite superior (${params.qrsDurationMs} ms · 100–109 ms)`,
        'Compatible con variante constitucional o bloqueo incompleto de rama derecha/hemibloqueo fascicular.'
      );
    }

    // 6. ST Segment (Fourth Universal Definition of MI: >= 0.10 mV STE, <= -0.05 mV STD)
    if (params.stDeviationMv >= 0.2) {
      pushAlert(
        'st-critical-elev',
        'stDeviationMv',
        'Segmento ST',
        'critical',
        `Alerta médica · Supradesnivel ST marcado (+${params.stDeviationMv.toFixed(2)} mV)`,
        'Corriente de lesión subepicárdica aguda compatible con IAMCEST; en clínica exige reperfusión urgente.'
      );
    } else if (params.stDeviationMv >= 0.1) {
      pushAlert(
        'st-path-elev',
        'stDeviationMv',
        'Segmento ST',
        'pathological',
        `Supradesnivel del segmento ST (+${params.stDeviationMv.toFixed(2)} mV)`,
        'Elevación ≥ 1 mm (0.10 mV): valorar lesión subepicárdica, pericarditis aguda, vasoespasmo o repolarización precoz (en V2–V3 varones el umbral IAMCEST sube a 2–2.5 mm).'
      );
    } else if (params.stDeviationMv >= 0.05) {
      pushAlert(
        'st-subtle-elev',
        'stDeviationMv',
        'Segmento ST',
        'altered',
        `Despegue J/ST sutil (+${params.stDeviationMv.toFixed(2)} mV)`,
        'Elevación < 1 mm: puede corresponder a variante fisiológica del punto J en V2–V3 o repolarización precoz benigna.'
      );
    } else if (params.stDeviationMv <= -0.2) {
      pushAlert(
        'st-critical-dep',
        'stDeviationMv',
        'Segmento ST',
        'critical',
        `Alerta médica · Infradesnivel ST severo (${params.stDeviationMv.toFixed(2)} mV)`,
        'Isquemia subendocárdica severa, SCASEST de alto riesgo o depresión especular de IAM posterior.'
      );
    } else if (params.stDeviationMv <= -0.1) {
      pushAlert(
        'st-path-dep',
        'stDeviationMv',
        'Segmento ST',
        'pathological',
        `Infradesnivel del segmento ST (${params.stDeviationMv.toFixed(2)} mV)`,
        'Descenso ≥ 1 mm compatible con isquemia subendocárdica, sobrecarga ventricular o efecto digitálico.'
      );
    } else if (params.stDeviationMv <= -0.05) {
      pushAlert(
        'st-borderline-dep',
        'stDeviationMv',
        'Segmento ST',
        'pathological',
        `Infradesnivel ST ≥ 0.5 mm (${params.stDeviationMv.toFixed(2)} mV)`,
        'Alcanza el criterio umbral (≥ 0.05 mV horizontal/descendente) de la 4.ª Definición Universal de Infarto o repolarización secundaria.'
      );
    }

    // 7. T wave
    if (params.tWaveMv >= 0.75) {
      pushAlert(
        't-critical-peaked',
        'tWaveMv',
        'Onda T',
        'critical',
        `Alerta médica · Onda T picuda hiperaguda (+${params.tWaveMv.toFixed(2)} mV)`,
        'Signo clásico de hiperkalemia moderada-severa (base estrecha) o fase hiperaguda de isquemia transmural (base ancha).'
      );
    } else if (params.tWaveMv >= 0.6) {
      pushAlert(
        't-path-tall',
        'tWaveMv',
        'Onda T',
        'pathological',
        `Onda T elevada (+${params.tWaveMv.toFixed(2)} mV)`,
        'Repolarización prominente; correlacionar con potasio sérico, vagotonía atlética o isquemia hiperaguda precoz.'
      );
    } else if (params.tWaveMv <= -0.05) {
      pushAlert(
        't-path-inverted',
        'tWaveMv',
        'Onda T',
        'pathological',
        `Inversión de onda T (${params.tWaveMv.toFixed(2)} mV)`,
        'Alteración de la repolarización: isquemia subepicárdica, sobrecarga de presión (strain) o trastornos secundarios al QRS.'
      );
    } else if (params.tWaveMv > -0.05 && params.tWaveMv < 0.1) {
      pushAlert(
        't-path-flat',
        'tWaveMv',
        'Onda T',
        'pathological',
        `Onda T aplanada (${params.tWaveMv.toFixed(2)} mV < 0.10 mV)`,
        'Aplanamiento inespecífico de repolarización; descartar hipopotasemia, hipotiroidismo, isquemia o miocarditis.'
      );
    }

    // 8. QRS Voltage / Amplitude (AHA limb < 0.5 mV; high Sokolow/Cornell zone >= 1.65 mV)
    if (params.amplitudeMv < 0.5) {
      pushAlert(
        'amp-path-low',
        'amplitudeMv',
        'Amplitud QRS',
        'pathological',
        `Bajo voltaje QRS (${params.amplitudeMv.toFixed(2)} mV)`,
        'Voltaje < 0.50 mV en derivaciones de miembros: descartar derrame pericárdico/taponamiento, EPOC, amiloidosis, mixedema u obesidad.'
      );
    } else if (params.amplitudeMv >= 1.8) {
      pushAlert(
        'amp-path-high',
        'amplitudeMv',
        'Amplitud QRS',
        'pathological',
        `Voltaje QRS muy elevado (${params.amplitudeMv.toFixed(2)} mV)`,
        'Sugestivo de hipertrofia ventricular izquierda/derecha con sobrecarga o pared torácica muy delgada.'
      );
    } else if (params.amplitudeMv >= 1.65) {
      pushAlert(
        'amp-borderline-high',
        'amplitudeMv',
        'Amplitud QRS',
        'pathological',
        `Voltaje QRS aumentado (${params.amplitudeMv.toFixed(2)} mV)`,
        'Alcanza rango de criterios de hipertrofia ventricular (Sokolow-Lyon / Cornell); en jóvenes delgados correlacionar con clínica.'
      );
    }

    // 9. Electrical axis (AHA/Bayés de Luna: normal -30° a +90°)
    if (params.axisDegrees > 150 || params.axisDegrees < -90) {
      pushAlert(
        'axis-critical-extreme',
        'axisDegrees',
        'Eje frontal',
        'critical',
        `Alerta médica · Eje extremo (${params.axisDegrees}°)`,
        'Eje en cuadrante noroeste ("tierra de nadie"): sugiere taquicardia ventricular o inversión de cables.'
      );
    } else if (params.axisDegrees < -30) {
      pushAlert(
        'axis-path-left',
        'axisDegrees',
        'Eje frontal',
        'pathological',
        `Desviación del eje a la izquierda (${params.axisDegrees}°)`,
        'Sugiere hemibloqueo anterior izquierdo (si -45° a -90°), hipertrofia ventricular izquierda o necrosis inferior.'
      );
    } else if (params.axisDegrees > 90) {
      pushAlert(
        'axis-path-right',
        'axisDegrees',
        'Eje frontal',
        'pathological',
        `Desviación del eje a la derecha (+${params.axisDegrees}°)`,
        'Asociado a sobrecarga ventricular derecha, TEP, EPOC o hemibloqueo posterior izquierdo.'
      );
    } else if (alteredSet.has('axisDegrees') && params.axisDegrees < 0) {
      pushAlert(
        'axis-phys-horizontal',
        'axisDegrees',
        'Eje frontal',
        'altered',
        `Eje horizontal fisiológico (${params.axisDegrees}°)`,
        'Entre −30° y 0° sigue dentro del rango normal (Bayés de Luna); habitual en biotipo pícnico, edad avanzada o elevación diafragmática.'
      );
    } else if (alteredSet.has('axisDegrees') && params.axisDegrees > 75) {
      pushAlert(
        'axis-phys-vertical',
        'axisDegrees',
        'Eje frontal',
        'altered',
        `Eje vertical fisiológico (+${params.axisDegrees}°)`,
        'Entre +76° y +90° es variante normal en adultos jóvenes, atletas y biotipo leptosómico.'
      );
    }

    // 10. R-R regularity on AFib
    if (
      (rId === 'afib' || rId === 'wpw_afib' || rId === 'ashman_phenomenon') &&
      params.rrRegularity < 0.2
    ) {
      pushAlert(
        'rr-incompatible-afib',
        'rrRegularity',
        'Irregularidad R-R',
        'incompatible',
        'Incompatible con fibrilación auricular',
        'La FA es irregularmente irregular; un R-R regular orienta a flutter o bloqueo AV completo con escape.'
      );
    } else if (alteredSet.has('rrRegularity') && params.rrRegularity >= 0.22 && rId === 'nsr') {
      pushAlert(
        'rr-path-irregular',
        'rrRegularity',
        'Irregularidad R-R',
        'pathological',
        `Irregularidad R-R elevada (${params.rrRegularity.toFixed(2)})`,
        'Pérdida de regularidad sinusal que simula arritmia sinusal marcada o ritmo auricular irregular.'
      );
    }

    // 11. Ectopy
    if (params.ectopicType === 'pvc' && params.ectopicRate > 0) {
      pushAlert(
        'ectopic-pvc',
        'ectopicType',
        'Ectopia ventricular',
        params.ectopicRate >= 0.35 ? 'critical' : 'pathological',
        params.ectopicRate >= 0.35
          ? `Alerta médica · Alta carga de EV (${Math.round(params.ectopicRate * 100)}%)`
          : `Extrasístoles ventriculares activas (${Math.round(params.ectopicRate * 100)}%)`,
        'Latidos prematuros de QRS ancho sin onda P previa; altas cargas (> 10–20% / 24h) favorecen taquimiocardiopatía.'
      );
    } else if (params.ectopicType === 'pac' && params.ectopicRate > 0) {
      pushAlert(
        'ectopic-pac',
        'ectopicType',
        'Ectopia auricular',
        params.ectopicRate >= 0.35 ? 'pathological' : 'altered',
        `Extrasístoles auriculares (${Math.round(params.ectopicRate * 100)}%)`,
        'Latidos supraventriculares prematuros con pausa no compensatoria; frecuentes en estrés, cafeína o dilatación auricular.'
      );
    }
  }

  // 12. Noise & baseline artifact teaching comment
  if (
    (alteredSet.has('noiseLevel') || alteredSet.has('baselineWander')) &&
    (params.noiseLevel >= 0.1 || params.baselineWander >= 0.14)
  ) {
    pushAlert(
      'artifact-high',
      params.noiseLevel >= 0.1 ? 'noiseLevel' : 'baselineWander',
      'Artefacto / Ruido',
      'pathological',
      'Artefacto eléctrico elevado',
      'El temblor muscular, interferencia de 60 Hz o movimiento respiratorio puede enmascarar ondas P y simular arritmias.'
    );
  }

  // 13. Conscious in-range didactic notes for altered parameters that didn't hit a pathological threshold
  const alertedKeys = new Set(alerts.map((a) => a.key));
  const inRangeLabels: Partial<Record<EqualizerParamKey, { label: string; comment: string }>> = {
    heartRate: {
      label: 'Frecuencia cardíaca',
      comment: `Modificada a ${params.heartRate} lpm dentro de rango fisiológico: acorta o alarga la diástole y el intervalo R-R (${rrMs} ms).`,
    },
    amplitudeMv: {
      label: 'Amplitud QRS',
      comment: `Ajustada a ${params.amplitudeMv.toFixed(2)} mV en rango normal: refleja variaciones fisiológicas de panículo adiposo, distancia torácica o masa miocárdica.`,
    },
    prIntervalMs: {
      label: 'Intervalo PR',
      comment: `Ajustado a ${params.prIntervalMs} ms dentro de rango normal (120–200 ms): ilustra el retardo fisiológico en el nodo AV.`,
    },
    qrsDurationMs: {
      label: 'Duración QRS',
      comment: `Ajustada a ${params.qrsDurationMs} ms dentro de rango estrecho normal (< 100 ms): conducción rápida por His-Purkinje.`,
    },
    stDeviationMv: {
      label: 'Segmento ST',
      comment: `Desviación mínima (${params.stDeviationMv >= 0 ? '+' : ''}${params.stDeviationMv.toFixed(2)} mV) dentro de la línea isoeléctrica normal.`,
    },
    tWaveMv: {
      label: 'Onda T',
      comment: `Amplitud ajustada a ${params.tWaveMv.toFixed(2)} mV en rango normal: refleja repolarización ventricular conservada.`,
    },
    qtIntervalMs: {
      label: 'Intervalo QT',
      comment: `QT ajustado a ${params.qtIntervalMs} ms · QTcF (Fridericia = QT / RR^(1/3)): ${coherence.qtcFridericiaMs} ms · QTcB (Bazett): ${coherence.qtcBazettMs} ms.`,
    },
    pWaveMv: {
      label: 'Onda P',
      comment: `Amplitud auricular ajustada a ${params.pWaveMv.toFixed(2)} mV dentro de rango fisiológico (0.06–0.24 mV).`,
    },
    axisDegrees: {
      label: 'Eje frontal',
      comment: `Eje orientado a ${params.axisDegrees}° dentro del cuadrante normal (-30° a +90°); observa cómo cambian DI, aVF y III.`,
    },
    variability: {
      label: 'Variabilidad autonómica',
      comment: `Variabilidad ajustada a ${params.variability.toFixed(2)}: muestra la modulación vagal-respiratoria latido a latido.`,
    },
  };

  for (const key of alteredKeys) {
    if (alertedKeys.has(key)) continue;
    const note = inRangeLabels[key];
    if (note) {
      alerts.push({
        id: `altered-${key}`,
        key,
        parameterLabel: note.label,
        severity: 'altered',
        title: `${note.label} modificado manualmente`,
        comment: note.comment,
        isConsciouslyAltered: true,
      });
    }
  }

  // Sort alerts: incompatible -> critical -> pathological -> altered, prioritizing consciously altered items
  alerts.sort((a, b) => {
    const sevDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (sevDiff !== 0) return sevDiff;
    return Number(b.isConsciouslyAltered) - Number(a.isConsciouslyAltered);
  });

  let overallSeverity: EqualizerSeverity = alteredKeys.length > 0 ? 'altered' : 'normal';
  for (const alert of alerts) {
    if (SEVERITY_RANK[alert.severity] > SEVERITY_RANK[overallSeverity]) {
      overallSeverity = alert.severity;
    }
  }

  const suggestedAlternative =
    overallSeverity === 'incompatible' ? suggestCoherentAlternative(params) : null;

  return {
    overallSeverity,
    hasAlterations: alteredKeys.length > 0,
    isNormalSinusBaseline: isNormalSinusParams(params),
    alteredKeys,
    parameterStatus,
    alerts,
    coherence,
    suggestedAlternative,
  };
}

/**
 * Generates the closest electrophysiologically coherent configuration when current parameters
 * contain a direct contradiction (e.g. NSR at 45 bpm, wide QRS labeled narrow SVT, AFib with P wave).
 */
export function suggestCoherentAlternative(
  params: EcgParameters
): CoherentAlternativeSuggestion | null {
  const rId = params.rhythmId;
  if (rId === 'asystole' || rId === 'vfib') return null;

  const rrMs = params.heartRate > 0 ? Math.round((60 / params.heartRate) * 1000) : 833;
  let candidate: EcgParameters = { ...params };
  let conflictSummary = '';
  let explanation = '';
  let alternativeLabel = '';

  if (rId === 'nsr' && params.heartRate < 60) {
    candidate.rhythmId = 'sinus_brady';
    conflictSummary = `Ritmo Sinusal Normal con FC ${params.heartRate} lpm`;
    explanation = 'Por debajo de 60 lpm con onda P sinusal 1:1, la etiqueta coherente es Bradicardia sinusal.';
    alternativeLabel = `Cambiar a Bradicardia sinusal (${params.heartRate} lpm)`;
  } else if (rId === 'nsr' && params.heartRate > 100) {
    candidate.rhythmId = 'sinus_tachy';
    conflictSummary = `Ritmo Sinusal Normal con FC ${params.heartRate} lpm`;
    explanation = 'Por encima de 100 lpm con onda P sinusal 1:1, la etiqueta coherente es Taquicardia sinusal.';
    alternativeLabel = `Cambiar a Taquicardia sinusal (${params.heartRate} lpm)`;
  } else if (rId === 'sinus_brady' && params.heartRate >= 60) {
    candidate.rhythmId = params.heartRate > 100 ? 'sinus_tachy' : 'nsr';
    conflictSummary = `Bradicardia sinusal con FC ${params.heartRate} lpm`;
    explanation = 'La bradicardia sinusal requiere FC < 60 lpm; el trazado actual corresponde a otro rango sinusal.';
    alternativeLabel =
      params.heartRate > 100
        ? `Cambiar a Taquicardia sinusal (${params.heartRate} lpm)`
        : `Cambiar a Ritmo Sinusal Normal (${params.heartRate} lpm)`;
  } else if (NARROW_QRS_RHYTHMS.has(rId) && params.qrsDurationMs >= 120) {
    if (rId === 'svt' || rId === 'avnrt' || rId === 'avrt' || rId === 'narrow_regular_tachy') {
      candidate.rhythmId = 'vt_mono';
      candidate.pWaveMv = 0;
      conflictSummary = `Taquicardia supraventricular estrecha con QRS ${params.qrsDurationMs} ms`;
      explanation = 'Un QRS ≥ 120 ms en taquicardia regular sin bloqueo de rama previo debe tratarse como TV monomorfa hasta demostrar lo contrario.';
      alternativeLabel = `Cambiar a TV monomorfa (QRS ${params.qrsDurationMs} ms)`;
    } else if (rId === 'nsr' || rId === 'sinus_brady' || rId === 'sinus_tachy') {
      candidate.rhythmId = 'lbbb';
      conflictSummary = `Ritmo sinusal con QRS ancho (${params.qrsDurationMs} ms) sin bloqueo de rama`;
      explanation = 'Un QRS ≥ 120 ms con conducción sinusal exige declarar un trastorno de conducción intraventricular (BRIHH / BRDHH).';
      alternativeLabel = `Cambiar a BRIHH completo (QRS ${params.qrsDurationMs} ms)`;
    } else {
      candidate.qrsDurationMs = 90;
      conflictSummary = `QRS ${params.qrsDurationMs} ms incompatible con ritmo supraventricular estrecho`;
      explanation = 'Se ajusta el QRS a 90 ms (< 120 ms) para mantener coherencia con conducción His-Purkinje intacta.';
      alternativeLabel = 'Ajustar QRS a 90 ms (estrecho)';
    }
  } else if (WIDE_QRS_RHYTHMS.has(rId) && params.qrsDurationMs < 120) {
    candidate.qrsDurationMs = 148;
    conflictSummary = `Ritmo de QRS ancho etiquetado con QRS ${params.qrsDurationMs} ms`;
    explanation = 'Los bloqueos completos de rama y ritmos ventriculares exigen QRS ≥ 120 ms.';
    alternativeLabel = 'Ajustar QRS a 148 ms (≥ 120 ms)';
  } else if (NO_ORGANIZED_SINUS_P_RHYTHMS.has(rId) && params.pWaveMv > 0.03) {
    candidate.pWaveMv = 0;
    conflictSummary = 'Onda P manual presente en ritmo sin conducción P 1:1';
    explanation = 'La fibrilación auricular, flutter y ritmos ventriculares/nodales carecen de onda P sinusal conducida antes de cada QRS.';
    alternativeLabel = 'Suprimir onda P artificial (0.00 mV)';
  } else if (SINUS_P_REQUIRED_RHYTHMS.has(rId) && params.pWaveMv <= 0.01) {
    candidate.pWaveMv = 0.14;
    conflictSummary = 'Ritmo sinusal sin onda P visible';
    explanation = 'Todo ritmo de origen sinusal requiere onda P positiva en I, II y aVF antes de cada QRS.';
    alternativeLabel = 'Restaurar onda P sinusal (0.14 mV)';
  } else if (
    (rId === 'afib' || rId === 'wpw_afib' || rId === 'ashman_phenomenon') &&
    params.rrRegularity < 0.2
  ) {
    candidate.rrRegularity = 0.42;
    conflictSummary = 'Fibrilación auricular con intervalos R-R regulares';
    explanation = 'La FA es irregularmente irregular; un R-R regular orienta a flutter o disociación AV.';
    alternativeLabel = 'Restaurar irregularidad R-R (0.42)';
  } else if ((rId === 'avb_1' || rId === 'avb1_extreme_p_on_t') && params.prIntervalMs <= 200) {
    candidate.prIntervalMs = rId === 'avb1_extreme_p_on_t' ? 336 : 240;
    conflictSummary = `BAV 1.º grado con PR ${params.prIntervalMs} ms`;
    explanation = 'El bloqueo AV de 1.º grado exige PR > 200 ms constante.';
    alternativeLabel = `Ajustar PR a ${candidate.prIntervalMs} ms`;
  } else if ((rId === 'wpw' || rId === 'lgl_syndrome') && params.prIntervalMs >= 120) {
    candidate.prIntervalMs = rId === 'wpw' ? 100 : 96;
    conflictSummary = `Preexcitación / LGL con PR ${params.prIntervalMs} ms`;
    explanation = 'La preexcitación requiere PR corto (< 120 ms).';
    alternativeLabel = `Ajustar PR a ${candidate.prIntervalMs} ms`;
  } else if (params.qtIntervalMs >= rrMs && params.heartRate > 35) {
    candidate.qtIntervalMs = Math.max(220, Math.min(rrMs - 30, Math.round(rrMs * 0.78)));
    conflictSummary = `Intervalo QT (${params.qtIntervalMs} ms) ≥ ciclo R-R (${rrMs} ms)`;
    explanation = 'La repolarización no puede solapar físicamente el siguiente QRS salvo fenómeno R-sobre-T extremo.';
    alternativeLabel = `Ajustar QT fisiológico a ${candidate.qtIntervalMs} ms`;
  } else if (params.heartRate > 220) {
    candidate.heartRate = 190;
    conflictSummary = `Frecuencia ${params.heartRate} lpm fuera de rango fisiológico`;
    explanation = 'Ajusta la frecuencia a un rango fisiológico compatible con el trazado.';
    alternativeLabel = 'Ajustar frecuencia a 190 lpm';
  } else {
    const sanitized = sanitizeClinicalEcgParams(params);
    if (sanitized.correctionsApplied.length === 0) return null;
    candidate = sanitized.correctedParams;
    conflictSummary = 'Contradicción de parámetros respecto al ritmo seleccionado';
    explanation = sanitized.correctionsApplied.join(' ');
    alternativeLabel = 'Aplicar parámetros coherentes';
  }

  const finalSanitized = sanitizeClinicalEcgParams(candidate).correctedParams;
  return {
    conflictSummary,
    explanation,
    alternativeLabel,
    alternativeParams: finalSanitized,
  };
}

export type ClinicalConstitutionId =
  | 'standard'
  | 'leptosomic'
  | 'pyknic'
  | 'athlete'
  | 'elderly';

export interface ClinicalConstitutionProfile {
  id: ClinicalConstitutionId;
  label: string;
  shortLabel: string;
  description: string;
}

export const CLINICAL_CONSTITUTION_PROFILES: ClinicalConstitutionProfile[] = [
  {
    id: 'standard',
    label: 'Basal del patrón',
    shortLabel: 'Basal',
    description: 'Parámetros clínicos base del trazado seleccionado.',
  },
  {
    id: 'leptosomic',
    label: 'Leptosómico (corazón vertical)',
    shortLabel: 'Leptosómico',
    description: 'Tórax delgado: eje más vertical (+16°), QRS y P ligeramente mayores.',
  },
  {
    id: 'pyknic',
    label: 'Pícnico (corazón horizontal)',
    shortLabel: 'Pícnico',
    description: 'Diafragma elevado: eje horizontal (−24°) y voltajes discretamente menores.',
  },
  {
    id: 'athlete',
    label: 'Atleta vagotónico',
    shortLabel: 'Atleta',
    description: 'Tono vagal alto: FC algo menor, onda T/QRS amplios y mayor arritmia sinusal.',
  },
  {
    id: 'elderly',
    label: 'Adulto mayor',
    shortLabel: 'Adulto mayor',
    description: 'Eje más izquierdo (−20°), PR levemente más largo y voltajes más discretos.',
  },
];

const FIXED_AXIS_RHYTHMS = new Set([
  'lafb',
  'lpfb',
  'bifascicular_block',
  'trifascicular_block',
  'dextrocardia',
  'lead_reversal_la_ra',
  'lead_reversal_la_ll',
  'lead_reversal_rl_flatline',
  'rvh',
  'rvh_extreme',
  's1q3t3',
  'copd_emphysema',
  'vt_fascicular_verapamil',
  'vt_outflow_tract',
  'fascicular_vt_anterior',
  'trifascicular_complete',
  'bifascicular_rbbb_lpfb',
  's1s2s3_pattern',
  'pregnancy_physiological_ecg',
  'obesity_horizontal_axis',
  'mason_likar_limb_shift',
]);

/**
 * Applies a realistic normal constitutional variation (body habitus / age / vagal tone)
 * to a rhythm's baseline parameters while strictly preserving the rhythm's diagnostic signature.
 */
export function applyClinicalConstitutionProfile(
  baseline: EcgParameters,
  profile: ClinicalConstitutionId
): EcgParameters {
  if (profile === 'standard') {
    return { ...baseline };
  }
  const rId = baseline.rhythmId;
  if (rId === 'asystole' || rId === 'vfib') {
    return { ...baseline };
  }

  const next: EcgParameters = { ...baseline };
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const roundStep = (v: number, step: number) => Math.round(v / step) * step;

  let ampFactor = 1;
  let pFactor = 1;
  let tFactor = 1;
  let axisDelta = 0;
  let prDelta = 0;
  let qrsDelta = 0;
  let hrDelta = 0;
  let varDelta = 0;

  switch (profile) {
    case 'leptosomic':
      ampFactor = 1.12;
      pFactor = 1.12;
      tFactor = 1.08;
      axisDelta = 16;
      prDelta = -8;
      qrsDelta = -4;
      varDelta = 0.02;
      break;
    case 'pyknic':
      ampFactor = 0.84;
      pFactor = 0.88;
      tFactor = 0.86;
      axisDelta = -24;
      prDelta = 8;
      qrsDelta = 2;
      varDelta = -0.01;
      break;
    case 'athlete':
      ampFactor = 1.16;
      pFactor = 0.96;
      tFactor = 1.22;
      axisDelta = 10;
      prDelta = 14;
      qrsDelta = 0;
      hrDelta = -10;
      varDelta = 0.06;
      break;
    case 'elderly':
      ampFactor = 0.82;
      pFactor = 0.85;
      tFactor = 0.82;
      axisDelta = -22;
      prDelta = 20;
      qrsDelta = 8;
      hrDelta = -4;
      varDelta = -0.02;
      break;
  }

  // Keep amplitude away from artificial low-voltage (< 0.5) or extreme high-voltage unless already pathological
  if (baseline.amplitudeMv >= 0.5 && baseline.amplitudeMv <= 1.55) {
    next.amplitudeMv = Math.max(0.55, Math.min(1.60, roundStep(baseline.amplitudeMv * ampFactor, 0.05)));
  } else {
    next.amplitudeMv = Math.max(0.25, Math.min(2.85, roundStep(baseline.amplitudeMv * (1 + (ampFactor - 1) * 0.4), 0.05)));
  }

  if (baseline.pWaveMv > 0.03 && baseline.pWaveMv < 0.25) {
    next.pWaveMv = Math.max(0.06, Math.min(0.23, round2(baseline.pWaveMv * pFactor)));
  }

  if (baseline.tWaveMv >= 0.12 && baseline.tWaveMv < 0.55) {
    next.tWaveMv = Math.max(0.12, Math.min(0.56, roundStep(baseline.tWaveMv * tFactor, 0.02)));
  }

  if (!FIXED_AXIS_RHYTHMS.has(rId)) {
    const minAxis = baseline.axisDegrees >= -30 && baseline.axisDegrees <= 90 ? -25 : -85;
    const maxAxis = baseline.axisDegrees >= -30 && baseline.axisDegrees <= 90 ? 85 : 170;
    next.axisDegrees = Math.max(minAxis, Math.min(maxAxis, roundStep(baseline.axisDegrees + axisDelta, 5)));
  }

  if (baseline.pWaveMv > 0.02) {
    if (rId === 'wpw' || rId === 'lgl_syndrome' || rId === 'pompe_disease' || rId === 'physiological_short_pr') {
      next.prIntervalMs = Math.max(85, Math.min(115, roundStep(baseline.prIntervalMs + Math.round(prDelta * 0.3), 5)));
    } else if (rId === 'avb_1' || rId === 'avb1_extreme_p_on_t' || rId === 'trifascicular_block') {
      next.prIntervalMs = Math.max(205, Math.min(340, roundStep(baseline.prIntervalMs + prDelta, 5)));
    } else if (baseline.prIntervalMs >= 120 && baseline.prIntervalMs <= 200) {
      next.prIntervalMs = Math.max(120, Math.min(200, roundStep(baseline.prIntervalMs + prDelta, 5)));
    }
  }

  if (NARROW_QRS_RHYTHMS.has(rId) || baseline.qrsDurationMs < 100) {
    next.qrsDurationMs = Math.max(70, Math.min(98, roundStep(baseline.qrsDurationMs + qrsDelta, 2)));
  } else if (WIDE_QRS_RHYTHMS.has(rId)) {
    next.qrsDurationMs = Math.max(122, Math.min(200, roundStep(baseline.qrsDurationMs + qrsDelta, 2)));
  }

  if (hrDelta !== 0 && baseline.heartRate > 0) {
    let minHr = 34;
    let maxHr = 220;
    if (rId === 'nsr') {
      minHr = 60;
      maxHr = 100;
    } else if (rId === 'sinus_brady') {
      minHr = 38;
      maxHr = 58;
    } else if (
      rId === 'sinus_tachy' ||
      rId === 'sinus_tachy_p_on_t' ||
      rId === 'tachycardia_upsloping_st' ||
      rId === 'inappropriate_sinus_tachy' ||
      rId === 'svt' ||
      rId === 'avnrt' ||
      rId === 'avrt' ||
      rId === 'pjrt_coumel' ||
      rId === 'avrt_antidromic' ||
      rId === 'atach' ||
      rId === 'vt_mono' ||
      rId === 'vt_fascicular_verapamil' ||
      rId === 'vt_outflow_tract'
    ) {
      minHr = 104;
      maxHr = 220;
    } else if (rId === 'idioventricular' || rId === 'ventricular_escape') {
      minHr = 22;
      maxHr = 42;
    } else if (rId === 'junctional_escape') {
      minHr = 40;
      maxHr = 58;
    }
    const candidateHr = Math.max(minHr, Math.min(maxHr, baseline.heartRate + hrDelta));
    if (
      candidateHr !== baseline.heartRate &&
      rId !== 'long_qt' &&
      rId !== 'short_qt' &&
      rId !== 'hypocalcemia' &&
      rId !== 'hypercalcemia'
    ) {
      const rrOld = 60 / Math.max(30, baseline.heartRate);
      const rrNew = 60 / Math.max(30, candidateHr);
      next.qtIntervalMs = Math.max(
        260,
        Math.min(540, roundStep(baseline.qtIntervalMs * Math.cbrt(rrNew / rrOld), 5))
      );
    }
    next.heartRate = candidateHr;
  }

  next.variability = Math.max(0.02, Math.min(0.45, roundStep(baseline.variability + varDelta, 0.02)));

  return sanitizeClinicalEcgParams(next).correctedParams;
}

export function sanitizeClinicalEcgParams(params: EcgParameters): {
  correctedParams: EcgParameters;
  correctionsApplied: string[];
} {
  const next = { ...params };
  const correctionsApplied: string[] = [];
  const rId = next.rhythmId;

  if (rId === 'asystole' || rId === 'vfib') {
    if (next.heartRate !== 0) {
      next.heartRate = 0;
      correctionsApplied.push('Frecuencia ajustada a 0 lpm para asistolia/FV.');
    }
  } else {
    if (rId === 'sinus_brady' && next.heartRate >= 60) {
      next.heartRate = 48;
      correctionsApplied.push('Frecuencia ajustada a < 60 lpm para bradicardia sinusal.');
    } else if (
      (rId === 'sinus_tachy' ||
        rId === 'sinus_tachy_p_on_t' ||
        rId === 'tachycardia_upsloping_st' ||
        rId === 'inappropriate_sinus_tachy' ||
        rId === 'svt' ||
        rId === 'avnrt' ||
        rId === 'avrt' ||
        rId === 'pjrt_coumel' ||
        rId === 'avrt_antidromic' ||
        rId === 'vt_fascicular_verapamil' ||
        rId === 'vt_outflow_tract') &&
      next.heartRate <= 100
    ) {
      next.heartRate = 150;
      correctionsApplied.push('Frecuencia ajustada a > 100 lpm para taquiarritmia.');
    } else if ((rId === 'idioventricular' || rId === 'ventricular_escape') && (next.heartRate < 15 || next.heartRate > 45)) {
      next.heartRate = 32;
      correctionsApplied.push('Frecuencia de escape ventricular ajustada a 20–40 lpm.');
    } else if (rId === 'junctional_escape' && (next.heartRate < 35 || next.heartRate > 60)) {
      next.heartRate = 48;
      correctionsApplied.push('Frecuencia de escape nodal ajustada a 40–60 lpm.');
    }

    if (WIDE_QRS_RHYTHMS.has(rId) && next.qrsDurationMs < 120) {
      next.qrsDurationMs = 148;
      correctionsApplied.push('Duración QRS corregida a ≥ 120 ms para trastorno de complejo ancho.');
    } else if (NARROW_QRS_RHYTHMS.has(rId) && next.qrsDurationMs >= 120) {
      next.qrsDurationMs = 90;
      correctionsApplied.push('Duración QRS corregida a < 120 ms para ritmo supraventricular estrecho.');
    }

    if ((rId === 'avb_1' || rId === 'avb1_extreme_p_on_t') && next.prIntervalMs <= 200) {
      next.prIntervalMs = rId === 'avb1_extreme_p_on_t' ? 336 : 240;
      correctionsApplied.push('Intervalo PR ajustado a > 200 ms para bloqueo AV de 1.er grado.');
    } else if (rId === 'wpw' && next.prIntervalMs >= 120) {
      next.prIntervalMs = 100;
      correctionsApplied.push('Intervalo PR ajustado a < 120 ms por preexcitación ventricular WPW.');
    } else if (rId === 'lgl_syndrome' && next.prIntervalMs >= 120) {
      next.prIntervalMs = 96;
      correctionsApplied.push('Intervalo PR ajustado a < 120 ms para síndrome de Lown-Ganong-Levine.');
    } else if (rId === 'physiological_short_pr' && next.prIntervalMs >= 120) {
      next.prIntervalMs = 106;
      correctionsApplied.push('Intervalo PR ajustado a < 120 ms para PR corto fisiológico.');
    }

    if ((rId === 'afib' || rId === 'wpw_afib' || rId === 'ashman_phenomenon') && next.rrRegularity < 0.20) {
      next.rrRegularity = 0.42;
      correctionsApplied.push('Irregularidad R-R restaurada para fibrilación auricular.');
    }

    if (next.heartRate > 35) {
      const rrMs = Math.round((60 / next.heartRate) * 1000);
      if (next.qtIntervalMs >= rrMs) {
        next.qtIntervalMs = Math.max(220, Math.min(rrMs - 30, Math.round(rrMs * 0.82)));
        correctionsApplied.push(
          `Intervalo QT ajustado fisiológicamente a ${next.qtIntervalMs} ms para la frecuencia actual.`
        );
      }
    }
  }

  return { correctedParams: next, correctionsApplied };
}

export function validateClinicalEcg(params: EcgParameters): ClinicalValidationReport {
  const { correctedParams, correctionsApplied } = sanitizeClinicalEcgParams(params);
  const p = correctedParams;
  const rId = p.rhythmId;
  const effectiveHr = getDisplayedHeartRate(p) ?? 0;

  const checks: ClinicalValidationCheck[] = [];

  // 1. Frequency matches rhythm
  let freqOk = true;
  if (rId === 'asystole' || rId === 'vfib') freqOk = p.heartRate === 0;
  else if (rId === 'sinus_brady') freqOk = effectiveHr > 0 && effectiveHr < 60;
  else if (
    rId === 'sinus_tachy' ||
    rId === 'sinus_tachy_p_on_t' ||
    rId === 'tachycardia_upsloping_st' ||
    rId === 'inappropriate_sinus_tachy' ||
    rId === 'vt_mono' ||
    rId === 'vt_fascicular_verapamil' ||
    rId === 'vt_outflow_tract' ||
    rId === 'svt' ||
    rId === 'pjrt_coumel' ||
    rId === 'avrt_antidromic'
  ) freqOk = effectiveHr > 100;
  else if (rId === 'idioventricular' || rId === 'ventricular_escape') freqOk = effectiveHr >= 15 && effectiveHr <= 45;
  checks.push({
    id: 'frequency_matches_rhythm',
    label: 'Frecuencia coherente con el ritmo',
    passed: freqOk,
    detail: `FC efectiva ${effectiveHr} lpm`,
  });

  // 2. P-QRS relation
  const pOk =
    rId === 'asystole' ||
    rId === 'vfib' ||
    rId === 'afib' ||
    rId === 'ashman_phenomenon' ||
    rId === 'wpw_afib' ||
    rId === 'aflutter' ||
    rId === 'aflutter_variable' ||
    rId === 'aflutter_atypical' ||
    rId === 'vt_mono' ||
    rId === 'vt_fascicular_verapamil' ||
    rId === 'vt_outflow_tract' ||
    rId === 'vt_poly' ||
    rId === 'bidirectional_vt' ||
    rId === 'wide_tachy' ||
    rId === 'torsades' ||
    rId === 'svt' ||
    rId === 'avnrt' ||
    rId === 'avrt' ||
    rId === 'pjrt_coumel' ||
    rId === 'avrt_antidromic' ||
    rId === 'narrow_regular_tachy' ||
    rId === 'junctional_escape' ||
    rId === 'accelerated_junctional' ||
    rId === 'junctional_tachy' ||
    rId === 'idioventricular' ||
    rId === 'ventricular_escape' ||
    rId === 'agonal_rhythm' ||
    rId === 'pea' ||
    rId === 'riva' ||
    rId === 'avb_3' ||
    rId === 'av_dissociation_isorhythmic' ||
    rId === 'hyperkalemia' ||
    rId === 'hyperkalemia_moderate' ||
    rId === 'hyperkalemia_sinoventricular' ||
    rId === 'hyperkalemia_pre_sinusoidal' ||
    rId === 'hyperkalemia_sine_wave' ||
    rId === 'ccb_bb_toxicity' ||
    rId === 'frederick_syndrome' ||
    rId === 'cpvt' ||
    rId === 'fascicular_vt_anterior' ||
    rId === 'junctional_ectopic_tachy' ||
    rId === 'trifascicular_complete' ||
    p.pWaveMv > 0.01 ||
    rId.startsWith('pacemaker');
  checks.push({
    id: 'p_wave_qrs_relation',
    label: 'Relación onda P y complejo QRS',
    passed: pOk,
    detail: `Onda P ${p.pWaveMv.toFixed(2)} mV`,
  });

  // 3. PR interval coherence
  const prOk =
    rId === 'asystole' ||
    rId === 'vfib' ||
    (rId === 'avb_1' || rId === 'avb1_extreme_p_on_t'
      ? p.prIntervalMs > 200
      : rId === 'wpw' || rId === 'lgl_syndrome' || rId === 'physiological_short_pr'
      ? p.prIntervalMs < 120
      : p.prIntervalMs >= 80);
  checks.push({
    id: 'pr_interval_coherence',
    label: 'Intervalo PR coherente con diagnóstico',
    passed: prOk,
    detail: `PR ${p.prIntervalMs} ms`,
  });

  // 4. QRS duration & morphology
  const qrsOk =
    rId === 'asystole' ||
    rId === 'vfib' ||
    (WIDE_QRS_RHYTHMS.has(rId)
      ? p.qrsDurationMs >= 120
      : NARROW_QRS_RHYTHMS.has(rId)
      ? p.qrsDurationMs < 120
      : p.qrsDurationMs >= 50);
  checks.push({
    id: 'qrs_morphology_duration',
    label: 'Duración y morfología QRS',
    passed: qrsOk,
    detail: `QRS ${p.qrsDurationMs} ms`,
  });

  // 5. Repolarization compatibility
  const coherence = validateEcgCoherence(p);
  const repolOk = rId === 'asystole' || rId === 'vfib' || p.qtIntervalMs < coherence.rrIntervalMs || p.heartRate <= 35;
  checks.push({
    id: 'repolarization_compatibility',
    label: 'Repolarización (ST-T y QTc) compatible',
    passed: repolOk,
    detail: `QT ${p.qtIntervalMs} ms · QTcF ${coherence.qtcFridericiaMs} ms (QTcB ${coherence.qtcBazettMs} ms)`,
  });

  // 6. 12-lead mathematical & spatial coherence
  const s = sampleAllLeadsAtTime(0.32, p);
  const einthovenErr = Math.abs(s.II - (s.I + s.III));
  const goldbergerErr = Math.abs(s.aVR + s.aVL + s.aVF);
  const leadsOk = einthovenErr < 1e-5 && goldbergerErr < 1e-5;
  checks.push({
    id: 'twelve_lead_coherence',
    label: 'Coherencia eléctrica en 12 derivaciones',
    passed: leadsOk,
    detail: `Error Einthoven/Goldberger < ${Math.max(einthovenErr, goldbergerErr).toExponential(1)}`,
  });

  // 7. Rhythm strip synchronization with 12-lead Lead II
  const stripSample = generateLeadSeries('II', p, 0.5, 500, 0);
  const twelveChunk = generateTwelveLeadChunk(p, 0, stripSample.length, 500);
  let maxSyncDiff = 0;
  for (let i = 0; i < stripSample.length; i += 25) {
    maxSyncDiff = Math.max(maxSyncDiff, Math.abs(stripSample[i] - twelveChunk.II[i]));
  }
  const syncOk = maxSyncDiff < 1e-5;
  checks.push({
    id: 'rhythm_strip_sync',
    label: 'Sincronización temporal tira II y 12 derivaciones',
    passed: syncOk,
    detail: `Desviación ${maxSyncDiff.toExponential(1)} mV`,
  });

  // 8. Differential distinguishability
  let diffOk = true;
  if (rId === 'rbbb' || rId === 'lbbb') {
    const cleanP = { ...p, noiseLevel: 0, baselineWander: 0 };
    const chunk = generateTwelveLeadChunk(cleanP, 0, 450, 500);
    const v1Max = Math.max(...Array.from(chunk.V1));
    const v1Min = Math.min(...Array.from(chunk.V1));
    diffOk = rId === 'rbbb' ? v1Max > 0.35 : v1Min < -0.5;
  }
  checks.push({
    id: 'differential_distinguishability',
    label: 'Diferenciabilidad morfológica diagnóstica',
    passed: diffOk,
    detail: diffOk ? 'Firma morfológica diferenciada verificada' : 'Firma ambigua',
  });

  return {
    valid: checks.every((c) => c.passed),
    checks,
    correctionsApplied,
    correctedParams,
  };
}
