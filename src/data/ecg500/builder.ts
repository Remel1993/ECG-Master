import { getDisplayedHeartRate, sanitizeClinicalEcgParams } from '../../engine/ecgMath';
import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  EcgParameters,
  LeadName,
  RhythmId,
} from '../../types/ecg';
import { getRhythmById } from '../rhythms';
import { getEcg500CategoryMeta } from './categories';

export interface Ecg500VariantSpec {
  diagnosisName: string;
  baseRhythmId: RhythmId;
  subcategory: string;
  level: DifficultyLevel;
  paramOverrides: Partial<EcgParameters>;
  vignette: string;
  pWaveStatus?: string;
  pToQrsRatio?: string;
  regularity?: string;
  prDisplay?: string;
  qtDisplay?: string;
  morphology?: Partial<Ecg500Record['morphology']>;
  stSegment?: string;
  affectedLeads?: LeadName[];
  differentialDiagnoses?: string[];
  interpretationDetail?: string;
  extraFindings?: string[];
  urgency?: Ecg500Record['clinicalRelevance']['urgency'];
  clinicalSummary?: string;
  commonPitfalls?: string[];
  extraCitation?: { sourceId: string; citation: string };
  shockable?: boolean;
}

function resolveAxisQuadrant(deg: number): string {
  if (deg >= -30 && deg <= 90) return 'Normal (-30° a +90°)';
  if (deg < -30 && deg >= -90) return 'Desviación izquierda (< -30°)';
  if (deg > 90 && deg <= 180) return 'Desviación derecha (+90° a +180°)';
  return 'Eje extremo / indeterminado';
}

function inferDefaultUrgency(
  catId: Ecg500CategoryId,
  baseRhythmId: RhythmId,
  hr: number
): Ecg500Record['clinicalRelevance']['urgency'] {
  if (
    catId === 'emergencias' ||
    baseRhythmId === 'vfib' ||
    baseRhythmId === 'asystole' ||
    baseRhythmId === 'vt_mono' ||
    baseRhythmId === 'vt_poly' ||
    baseRhythmId === 'torsades' ||
    baseRhythmId === 'bidirectional_vt' ||
    baseRhythmId === 'pea' ||
    baseRhythmId === 'agonal_rhythm' ||
    baseRhythmId === 'hyperkalemia_sinoventricular' ||
    baseRhythmId === 'hyperkalemia_pre_sinusoidal' ||
    baseRhythmId === 'hyperkalemia_sine_wave' ||
    baseRhythmId === 'cpvt' ||
    baseRhythmId === 'pacemaker_runaway'
  ) {
    return 'Crítica / Emergencia Vital';
  }
  if (
    catId === 'isquemia' ||
    baseRhythmId === 'avb_3' ||
    baseRhythmId === 'frederick_syndrome' ||
    baseRhythmId === 'avb_2_mobitz2' ||
    baseRhythmId === 'avb_2_advanced' ||
    baseRhythmId === 'trifascicular_complete' ||
    baseRhythmId === 'wpw_afib' ||
    baseRhythmId === 'brugada_type1' ||
    baseRhythmId === 'hyperkalemia' ||
    baseRhythmId === 'spiked_helmet_sign' ||
    baseRhythmId === 'ccb_bb_toxicity' ||
    baseRhythmId === 'digitalis_toxicity' ||
    baseRhythmId === 'sodium_channel_blocker_toxicity' ||
    baseRhythmId === 'avrt_antidromic' ||
    baseRhythmId === 'vt_fascicular_verapamil' ||
    baseRhythmId === 'fascicular_vt_anterior' ||
    baseRhythmId === 'vt_outflow_tract' ||
    baseRhythmId === 'junctional_ectopic_tachy' ||
    baseRhythmId === 'pacemaker_pmt' ||
    baseRhythmId === 'myopericarditis' ||
    baseRhythmId === 'hyperkalemia_moderate' ||
    baseRhythmId === 'hypokalemia_severe' ||
    baseRhythmId === 'hypocalcemia_severe' ||
    baseRhythmId === 'hypercalcemia_severe' ||
    baseRhythmId === 'hypermagnesemia' ||
    hr > 165 ||
    (hr > 0 && hr < 35)
  ) {
    return 'Alta / Urgencia';
  }
  if (
    catId === 'sinusales' &&
    (baseRhythmId === 'nsr' || baseRhythmId === 'sinus_arrhythmia')
  ) {
    return 'Rutina / Benigno';
  }
  return 'Moderada / Seguimiento';
}

const DEFAULT_LEADS_BY_CAT: Record<Ecg500CategoryId, LeadName[]> = {
  sinusales: ['II', 'V1', 'I', 'aVF'],
  supraventriculares: ['II', 'V1', 'III', 'aVF'],
  ventriculares: ['II', 'V1', 'V4', 'V6'],
  conduccion: ['V1', 'II', 'I', 'V6'],
  isquemia: ['V2', 'V3', 'V4', 'II'],
  electrolitos: ['V2', 'V3', 'II', 'V5'],
  sindromes: ['V1', 'V2', 'V5', 'II'],
  emergencias: ['II', 'V1', 'V4', 'I'],
};

export function buildEcg500CategoryRecords(
  categoryId: Ecg500CategoryId,
  startIndex: number,
  specs: Ecg500VariantSpec[]
): Ecg500Record[] {
  const catMeta = getEcg500CategoryMeta(categoryId);
  const categoryLabel = catMeta ? catMeta.title : categoryId;

  return specs.map((spec, idx) => {
    const seqNum = startIndex + idx;
    const id = `ECG-${String(seqNum).padStart(3, '0')}`;
    const baseDef = getRhythmById(spec.baseRhythmId);
    const sheet = baseDef.clinicalSheet;

    const rawParams: EcgParameters = {
      ...baseDef.defaultParams,
      ...spec.paramOverrides,
    };
    const { correctedParams: params } = sanitizeClinicalEcgParams(rawParams);

    const effectiveHr = getDisplayedHeartRate(params) ?? 0;
    const hasRegularZeroRate =
      params.rhythmId === 'asystole' ||
      params.rhythmId === 'vfib' ||
      effectiveHr === 0;

    const rrMs = effectiveHr > 0 ? Math.round((60 / effectiveHr) * 1000) : null;
    const qtMs = hasRegularZeroRate ? null : params.qtIntervalMs;
    const qtcBazettMs =
      hasRegularZeroRate || effectiveHr <= 0 || qtMs === null
        ? null
        : Math.round((qtMs / 1000 / Math.sqrt(60 / effectiveHr)) * 1000);

    const hasNoP =
      hasRegularZeroRate ||
      params.pWaveMv <= 0.015 ||
      baseDef.pWaves.toLowerCase().includes('ausent');

    const prIntervalMs =
      (hasNoP &&
        params.rhythmId !== 'avb_3' &&
        params.rhythmId !== 'avb_2_mobitz1' &&
        params.rhythmId !== 'avb_2_mobitz2' &&
        params.rhythmId !== 'trifascicular_complete') ||
      hasRegularZeroRate ||
      params.rhythmId === 'junctional_ectopic_tachy' ||
      params.rhythmId === 'fascicular_vt_anterior' ||
      params.rhythmId === 'pacemaker_runaway'
        ? null
        : params.prIntervalMs;

    const rateDisplay = hasRegularZeroRate
      ? params.rhythmId === 'asystole'
        ? '0 lpm (línea isoeléctrica sin latidos)'
        : 'Sin QRS medibles (actividad ventricular caótica)'
      : `${effectiveHr} lpm${rrMs ? ` (R-R ~${rrMs} ms)` : ''}`;

    const prDisplay =
      spec.prDisplay ??
      (prIntervalMs !== null
        ? `${prIntervalMs} ms`
        : 'No medible / disociado');

    const qrsDisplay = hasRegularZeroRate
      ? params.rhythmId === 'asystole'
        ? 'Ausente'
        : 'Ondulación fibrilatoria caótica'
      : `${params.qrsDurationMs} ms (${params.qrsDurationMs >= 120 ? 'Ancho' : 'Estrecho'})`;

    const qtDisplay =
      spec.qtDisplay ??
      (qtMs !== null && qtcBazettMs !== null
        ? `QT ${qtMs} ms · QTc (Bazett) ${qtcBazettMs} ms`
        : 'No medible');

    const axisDeg = params.axisDegrees;
    const axisQuadrant = resolveAxisQuadrant(axisDeg);

    const affectedLeads =
      spec.affectedLeads ?? sheet?.bestLeads ?? DEFAULT_LEADS_BY_CAT[categoryId];

    const pWaveStatus =
      spec.pWaveStatus ??
      (hasNoP
        ? baseDef.pWaves
        : `Presente (${params.pWaveMv.toFixed(2)} mV) · ${baseDef.pWaves}`);

    const pToQrsRatio =
      spec.pToQrsRatio ??
      (params.rhythmId === 'dual_av_nodal_double_fire'
        ? '1 P : 2 QRS (doble disparo nodal)'
        : params.rhythmId === 'avb_2_2to1' || params.rhythmId === 'pat_with_block'
        ? '2:1'
        : params.rhythmId === 'avb_2_advanced'
        ? '3:1 o mayor'
        : params.rhythmId === 'trifascicular_complete'
        ? '3:2 / Mobitz II'
        : params.rhythmId === 'avb_2_mobitz1'
        ? 'Variable tipo Wenckebach (4:3 / 5:4 / 3:2)'
        : params.rhythmId === 'avb_2_mobitz2'
        ? 'Intermitente (3:2 / 4:3 con PR fijo)'
        : params.rhythmId === 'frederick_syndrome'
        ? 'Disociado (ondas f sin P + escape regular)'
        : params.rhythmId === 'junctional_ectopic_tachy' || params.rhythmId === 'fascicular_vt_anterior'
        ? 'Disociación AV (QRS > P)'
        : params.rhythmId === 'pacemaker_pmt'
        ? '1:1 retrógrado (P\' → espícula)'
        : params.rhythmId === 'pacemaker_runaway'
        ? 'Variable / disociada'
        : params.rhythmId === 'avb_3'
        ? 'Disociación AV completa (P > QRS)'
        : hasNoP
        ? 'Ausente / independiente'
        : '1:1');

    const morphology = {
      pWave: spec.morphology?.pWave ?? baseDef.pWaves,
      qrsComplex:
        spec.morphology?.qrsComplex ??
        `${baseDef.qrsComplex} (Duración parametrizada: ${params.qrsDurationMs} ms, amplitud relativa ${params.amplitudeMv.toFixed(2)} mV)`,
      tWave:
        spec.morphology?.tWave ??
        `${sheet?.tWave ?? 'Acorde al patrón de repolarización'} (Amplitud parametrizada: ${params.tWaveMv.toFixed(2)} mV)`,
    };

    const stSegment =
      spec.stSegment ??
      `${sheet?.stSegment ?? 'Isoeléctrico / acorde a la entidad'} (Desviación basal parametrizada: ${
        params.stDeviationMv >= 0 ? '+' : ''
      }${params.stDeviationMv.toFixed(2)} mV)`;

    const differentialDiagnoses =
      spec.differentialDiagnoses ?? baseDef.differentialDiagnosis;

    const characteristicFindings = Array.from(
      new Set([
        ...(spec.extraFindings ?? []),
        ...(sheet?.diagnosticCriteria ?? baseDef.characteristics),
      ])
    ).slice(0, 6);

    const interpretationExplanation = [
      `Caso ${id} (${spec.diagnosisName}):`,
      `1) Frecuencia y ritmo: ${rateDisplay}, regularidad ${spec.regularity ?? baseDef.regularity}.`,
      `2) Conducción auricular y AV: ${pWaveStatus}; relación P:QRS ${pToQrsRatio}; intervalo PR ${prDisplay}.`,
      `3) Despolarización ventricular: complejo QRS de ${qrsDisplay}, eje eléctrico frontal en ${axisDeg > 0 ? `+${axisDeg}` : axisDeg}° (${axisQuadrant}).`,
      `4) Repolarización y derivaciones clave (${affectedLeads.join(', ')}): segmento ST ${stSegment}; ${qtDisplay}.`,
      spec.interpretationDetail ?? baseDef.physiologicalExplanation,
    ].join(' ');

    const urgency =
      spec.urgency ?? inferDefaultUrgency(categoryId, params.rhythmId, effectiveHr);

    const commonPitfalls =
      spec.commonPitfalls ??
      sheet?.commonPitfalls ?? [
        'No verificar la relación P:QRS en varias derivaciones simultáneas.',
        'Confundir artefactos de línea base o amplitud con alteraciones isquémicas o auriculares.',
      ];

    const baseCitations = (baseDef.citations ?? []).map((c) => ({
      sourceId: c.sourceId,
      citation: c.chapter,
    }));
    const bibliography = [...baseCitations];
    if (spec.extraCitation) {
      bibliography.push(spec.extraCitation);
    }
    if (bibliography.length === 0) {
      bibliography.push({
        sourceId: 'marriott',
        citation: 'Bases electrofisiológicas e interpretación sistemática',
      });
    }

    return {
      id,
      diagnosisName: spec.diagnosisName,
      categoryId,
      categoryLabel,
      subcategory: spec.subcategory,
      level: spec.level,
      measurements: {
        heartRateBpm: effectiveHr,
        rateDisplay,
        regularity: spec.regularity ?? baseDef.regularity,
        pWaveStatus,
        pToQrsRatio,
        prIntervalMs,
        prDisplay,
        qrsDurationMs: params.qrsDurationMs,
        qrsDisplay,
        qtIntervalMs: qtMs,
        qtcBazettMs,
        qtDisplay,
        axisDegrees: axisDeg,
        axisQuadrant,
      },
      morphology,
      stSegment,
      affectedLeads,
      primaryDiagnosis: spec.diagnosisName,
      differentialDiagnoses,
      interpretationExplanation,
      characteristicFindings,
      clinicalRelevance: {
        urgency,
        clinicalSummary: spec.clinicalSummary ?? baseDef.clinicalRelevance,
        clinicalVignette: spec.vignette,
        commonPitfalls,
      },
      bibliography,
      shockable: spec.shockable,
      params,
    };
  });
}
