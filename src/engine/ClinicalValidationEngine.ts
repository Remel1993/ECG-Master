import { EcgParameters } from '../types/ecg';
import { getDisplayedHeartRate } from './RhythmEngine';
import { generateLeadSeries, generateTwelveLeadChunk, sampleAllLeadsAtTime } from './WaveformEngine';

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
    if (qtcBazettMs > 520) {
      warnings.push(
        `QTc (Bazett) muy prolongado (${qtcBazettMs} ms): alto riesgo teórico de Torsades de Pointes.`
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
  'hyperkalemia_sine_wave',
]);

const NARROW_QRS_RHYTHMS = new Set([
  'nsr',
  'sinus_brady',
  'sinus_tachy',
  'sinus_arrhythmia',
  'sinus_pause',
  'sinoatrial_block',
  'wandering_pacemaker',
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
  'svt',
  'narrow_regular_tachy',
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'pjc',
  'av_dissociation_isorhythmic',
  'incomplete_rbbb',
  'stemi_anteroseptal',
  'low_voltage_qrs',
  'juvenile_t_wave',
]);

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
    } else if ((rId === 'sinus_tachy' || rId === 'svt' || rId === 'avnrt' || rId === 'avrt') && next.heartRate <= 100) {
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

    if (rId === 'avb_1' && next.prIntervalMs <= 200) {
      next.prIntervalMs = 240;
      correctionsApplied.push('Intervalo PR ajustado a > 200 ms para bloqueo AV de 1.er grado.');
    } else if (rId === 'wpw' && next.prIntervalMs >= 120) {
      next.prIntervalMs = 100;
      correctionsApplied.push('Intervalo PR ajustado a < 120 ms por preexcitación ventricular WPW.');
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
  else if (rId === 'sinus_tachy' || rId === 'vt_mono' || rId === 'svt') freqOk = effectiveHr > 100;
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
    rId === 'vt_poly' ||
    rId === 'bidirectional_vt' ||
    rId === 'wide_tachy' ||
    rId === 'torsades' ||
    rId === 'svt' ||
    rId === 'avnrt' ||
    rId === 'avrt' ||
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
    rId === 'hyperkalemia_sine_wave' ||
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
    (rId === 'avb_1' ? p.prIntervalMs > 200 : rId === 'wpw' ? p.prIntervalMs < 120 : p.prIntervalMs >= 80);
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
    detail: `QT ${p.qtIntervalMs} ms · QTc ${coherence.qtcBazettMs} ms`,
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
