import {
  ALL_LEADS,
  EXTENDED_LEADS,
  EcgParameters,
  ExtendedLeadName,
  LeadName,
  StandardLeadName,
} from '../types/ecg';
import { PRECORDIAL_INDEX, projectToLead } from './LeadProjectionEngine';
import {
  buildPrecordialNoiseTuple,
  computeHospitalNoise,
  computeLeadArtifactsAndNoise,
} from './NoiseEngine';
import {
  synthesizeBeatAtrialActivity,
  synthesizeContinuousAtrialActivity,
} from './PWaveGenerator';
import { synthesizeBeatQrs } from './QRSGenerator';
import {
  getBeatWindowAtTime,
  hasNoPrecedingSinusP,
} from './RhythmEngine';
import { chaoticSpline, computeBeatVariability, hashNoise } from './RhythmVariabilityEngine';
import { synthesizeBeatStSegment } from './STSegmentEngine';
import { synthesizeBeatTWaveAndU } from './TWaveGenerator';
import { gaussian, skewWave } from './waveKernels';
import { BeatContribution, BeatEvent, DipoleSample } from './waveformTypes';

/**
 * WaveformEngine
 * -----------------------------------------------------------------
 * Master multi-component synthesis orchestrator combining:
 * - RhythmEngine (beat events & pacing/conduction schedules)
 * - RhythmVariabilityEngine (respiration, HRV, axis drift, Starling filling)
 * - PWaveGenerator + QRSGenerator + STSegmentEngine + TWaveGenerator
 * - NoiseEngine + LeadProjectionEngine (simultaneous coherent 12-lead ECG)
 */

export const DEFAULT_ECG_PARAMS: EcgParameters = {
  rhythmId: 'nsr',
  heartRate: 72,
  rrRegularity: 0.03,
  amplitudeMv: 1.0,
  pWaveMv: 0.14,
  prIntervalMs: 160,
  qrsDurationMs: 88,
  stDeviationMv: 0.0,
  tWaveMv: 0.30,
  qtIntervalMs: 380,
  variability: 0.07,
  noiseLevel: 0.038,
  baselineWander: 0.055,
  ectopicRate: 0,
  ectopicType: 'none',
  axisDegrees: 60,
};

function accumulateBeatContribution(
  tSec: number,
  beat: BeatEvent,
  params: EcgParameters,
  acc: BeatContribution
): void {
  const localT = tSec - beat.startTimeSec;
  if (localT < -0.15 || localT > beat.durationSec + 0.72) return;

  const rId = params.rhythmId;
  const noPrecedingSinusP =
    hasNoPrecedingSinusP(rId, beat.isPvc, Boolean(beat.isPjc), Boolean(beat.isAfibPhase)) ||
    Boolean(beat.isDoubleFireSecond);

  const pOnset = 0.045;
  const prSec = Math.min(beat.prMs / 1000, Math.max(0.085, beat.durationSec * 0.48));
  const pCenter = pOnset + 0.042;
  const qrsCenter = noPrecedingSinusP
    ? Math.min(0.11, beat.durationSec * 0.28)
    : pOnset + prSec + 0.024;

  const varProfile = computeBeatVariability(
    beat.index,
    beat.startTimeSec,
    beat.durationSec,
    beat.isPvc,
    Boolean(beat.isPostEctopic),
    beat.ectopicFocusIndex ?? 0,
    params
  );

  if (localT >= 0 && localT <= beat.durationSec) {
    acc.axisBeatShiftDeg = varProfile.axisBeatShiftDeg;
  }

  synthesizeBeatAtrialActivity(
    localT,
    beat,
    params,
    pCenter,
    qrsCenter,
    noPrecedingSinusP,
    varProfile.beatPJitter,
    acc
  );

  const wpwFbiFusion =
    rId === 'wpw_afib'
      ? 0.72 + 0.46 * (0.5 + 0.5 * hashNoise(beat.index * 53 + 7))
      : 1.0;
  const qrsWidthSec =
    ((beat.isPvc
      ? Math.max(150, params.qrsDurationMs)
      : beat.isAshmanAberrant || beat.isPhase3Aberrant || beat.isPacAberrantRbbb
      ? Math.max(134, params.qrsDurationMs)
      : rId === 'phase3_aberrancy' && !beat.isPhase3Aberrant
      ? 86
      : beat.isPhase4Aberrant
      ? Math.max(138, params.qrsDurationMs)
      : rId === 'phase4_aberrancy' && !beat.isPhase4Aberrant
      ? 88
      : rId === 'wpw_intermittent' && !beat.isWpwPreexcited
      ? 86
      : beat.isRateDependentLbbb
      ? Math.max(142, params.qrsDurationMs)
      : rId === 'rate_dependent_lbbb' && !beat.isRateDependentLbbb
      ? 88
      : beat.isFusionParasystole
      ? 116
      : rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'paced'
      ? Math.max(148, params.qrsDurationMs)
      : rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'fusion'
      ? 118
      : rId === 'pacemaker_fusion' &&
        (beat.pacemakerBeatMode === 'intrinsic' || beat.pacemakerBeatMode === 'pseudofusion')
      ? Math.min(92, params.qrsDurationMs)
      : params.qrsDurationMs) /
      1000) *
    varProfile.beatWidthJitter *
    wpwFbiFusion;
  const halfQrs = qrsWidthSec * 0.5;

  const qrsRes = synthesizeBeatQrs(
    localT,
    beat,
    params,
    qrsCenter,
    qrsWidthSec,
    halfQrs,
    varProfile.ampScale,
    varProfile.beatTJitter,
    varProfile.beatTShift,
    acc
  );

  if (qrsRes.handledFullBeat) {
    return;
  }

  const sCenter = qrsCenter + halfQrs * 0.46;
  const jPoint = sCenter + halfQrs * 0.34;
  const isHyperKPreSineQt =
    rId === 'hyperkalemia_pre_sinusoidal' || (rId === 'hyperkalemia' && params.qrsDurationMs >= 175);
  const isHyperKSinovenQt =
    rId === 'hyperkalemia_sinoventricular' || (rId === 'hyperkalemia' && params.qrsDurationMs >= 155);
  const rawQtSec =
    isHyperKPreSineQt
      ? Math.max(0.45, params.qtIntervalMs / 1000)
      : isHyperKSinovenQt
      ? Math.max(0.41, params.qtIntervalMs / 1000)
      : params.qtIntervalMs / 1000;
  const qtSec = Math.min(rawQtSec, Math.max(0.22, beat.durationSec * 0.85));
  const tFraction =
    isHyperKPreSineQt || (rId === 'hyperkalemia' && params.qrsDurationMs >= 170)
      ? 0.44
      : isHyperKSinovenQt
      ? 0.49
      : rId === 'hyperkalemia' ||
        rId === 'hyperkalemia_mild' ||
        rId === 'hyperkalemia_moderate' ||
        rId === 'metabolic_acidosis'
      ? 0.56
      : rId === 'hypokalemia' || rId === 'hypokalemia_flat_stt' || rId === 'hypokalemia_flat_st_no_u'
      ? 0.56
      : rId === 'hypokalemia_severe' || rId === 'hypokalemia_inverted_t'
      ? 0.52
      : rId === 'avrt' || rId === 'avrt_antidromic'
      ? 0.72
      : rId === 'pjrt_coumel'
      ? 0.52
      : rId === 'hypocalcemia'
      ? 0.80
      : rId === 'hypocalcemia_severe'
      ? 0.83
      : rId === 'short_qt' || rId === 'hypercalcemia' || rId === 'hypercalcemia_severe'
      ? 0.50
      : 0.67;
  const tPeakCenter = qrsCenter - halfQrs * 0.45 + qtSec * tFraction + varProfile.beatTShift;

  const stSeg = synthesizeBeatStSegment(
    localT,
    params,
    varProfile.respAmp,
    varProfile.beatTJitter,
    qrsCenter,
    halfQrs,
    jPoint,
    tPeakCenter,
    acc
  );

  const tWave = synthesizeBeatTWaveAndU(
    localT,
    params,
    varProfile.respAmp,
    varProfile.beatTJitter,
    qtSec,
    jPoint,
    tPeakCenter,
    acc
  );

  const stWindow =
    localT >= jPoint - 0.01 && localT <= tPeakCenter + 0.04
      ? Math.exp(-Math.pow((localT - (jPoint + tPeakCenter) * 0.5) / 0.075, 2))
      : 0;
  acc.stTVal += stSeg + tWave + varProfile.beatStMicroMv * stWindow;
}

function emptyDipoleSample(precordialNoise: [number, number, number, number, number, number]): DipoleSample {
  return {
    leadI: 0,
    leadII: 0,
    pWaveVal: 0,
    pWaveV1Val: 0,
    prSegShiftMv: 0,
    prAtrialInfMv: 0,
    qrsTotal: 0,
    rVal: 0,
    sVal: 0,
    qVal: 0,
    antR: 0,
    postS: 0,
    stTVal: 0,
    uWaveVal: 0,
    spikeVal: 0,
    precordialBias: 0,
    rbbbV1ExtraMv: 0,
    rbbbLatSExtraMv: 0,
    stAnteriorMv: 0,
    stSeptalV123Mv: 0,
    stInferiorMv: 0,
    stLateralMv: 0,
    stHighLatV2Mv: 0,
    stPrecordialLatMv: 0,
    stApicalMv: 0,
    stInferiorRecipV12Mv: 0,
    stAslangerV1Mv: 0,
    stPericarditisMv: 0,
    stBrugadaV1Mv: 0,
    stStrainLatMv: 0,
    stDiscordantV1Mv: 0,
    stPosteriorMirrorMv: 0,
    stPosteriorDirectMv: 0,
    qPosteriorMv: 0,
    stDeWinterMv: 0,
    stRvV1Mv: 0,
    tAnteriorInvMv: 0,
    tWellensV23Mv: 0,
    tHyperacutePrecMv: 0,
    osbornJMv: 0,
    normalJTakeoffMv: 0,
    rvhLatSMv: 0,
    epsilonNotchMv: 0,
    wanderNoise: 0,
    precordialNoise,
    precordialRotationBias: 0,
    isChaoticOrFlat: true,
    isConcordantVentricular: false,
    isLbbbPrecordial: false,
    isPosteriorMirror: false,
    isRvh: false,
    isOldQ: false,
    isOldQLateral: false,
    isPoorRProg: false,
    isCopd: false,
    isDextrocardia: false,
    isKatzWachtel: false,
    isEarlyPrecTrans: false,
    isPrecordialV2V4Swap: false,
    isPrecordialV1V2Swap: false,
    isClockwiseRot: false,
  };
}

export function sampleDipoleAtTime(
  tSec: number,
  params: EcgParameters,
  precordialOnlyIdx?: number
): DipoleSample {
  const rId = params.rhythmId;

  if (rId === 'asystole') {
    const chII = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 41);
    const chI = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 97);
    const wanderNoise = chII.wander + chII.emg;
    const precordialNoise = buildPrecordialNoiseTuple(
      tSec,
      params.noiseLevel,
      params.baselineWander,
      chII.wander,
      chII.emg,
      precordialOnlyIdx
    );
    const flat = emptyDipoleSample(precordialNoise);
    flat.leadI = chI.wander * 0.85 + chI.emg * 0.9;
    flat.leadII = wanderNoise;
    flat.wanderNoise = wanderNoise;
    return flat;
  }

  if (rId === 'vfib') {
    const isFineVf = params.variantMod === 'fine_vfib';
    const isCoarseVf = params.variantMod === 'coarse_vfib';
    const f1 = isFineVf ? 7.2 : 5.7;
    const f2 = isFineVf ? 12.8 : 10.6;
    const f3 = isFineVf ? 18.5 : 16.2;
    const c1 = chaoticSpline(tSec, f1, 101);
    const c2 = 0.52 * chaoticSpline(tSec + 0.17, f2, 307);
    const c3 = 0.24 * chaoticSpline(tSec + 0.05, f3, 613);
    const env = 0.42 + 0.58 * (0.5 + 0.5 * chaoticSpline(tSec, 0.9, 881));
    const ampScaleVf = isFineVf ? 0.22 : isCoarseVf ? 0.78 : 0.56;
    const amp = params.amplitudeMv * ampScaleVf * env;
    const chII = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 151);
    const chI = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 223);
    const baseII = (c1 + c2 + c3) * amp + chII.wander * 0.65 + chII.emg;
    const baseI =
      (0.65 * chaoticSpline(tSec + 0.04, f1 + 0.2, 509) + 0.35 * c2 + 0.2 * c3) * amp * 0.85 +
      chI.wander * 0.6 +
      chI.emg * 0.9;
    const prec = (chaoticSpline(tSec + 0.09, f1 + 0.7, 701) + 0.35 * c3) * amp * 0.55;
    const precordialNoise = buildPrecordialNoiseTuple(
      tSec,
      params.noiseLevel,
      params.baselineWander,
      chII.wander * 0.65,
      chII.emg,
      precordialOnlyIdx
    );
    const chaotic = emptyDipoleSample(precordialNoise);
    chaotic.leadI = baseI;
    chaotic.leadII = baseII;
    chaotic.qrsTotal = baseII;
    chaotic.rVal = baseII;
    chaotic.precordialBias = prec;
    return chaotic;
  }

  const computeSineWaveDipole = (): DipoleSample => {
    const f = Math.max(0.35, params.heartRate / 60);
    const phase =
      2 * Math.PI * f * tSec +
      0.08 * Math.sin(2 * Math.PI * 0.19 * tSec) * (params.variability > 0 ? 1 : 0);
    const wave = Math.sin(phase) + 0.12 * Math.sin(2 * phase - 0.45);
    const env =
      params.variability > 0 ? 0.90 + 0.10 * Math.sin(2 * Math.PI * 0.23 * tSec + 0.8) : 1.0;
    const amp = params.amplitudeMv * 0.64 * env;
    const chII = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 173);
    const chI = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 241);
    const baseII = wave * amp + chII.wander * 0.65 + chII.emg;
    const baseI = wave * amp * 0.72 + chI.wander * 0.6 + chI.emg * 0.9;
    const prec = wave * amp * 0.48;
    const precordialNoise = buildPrecordialNoiseTuple(
      tSec,
      params.noiseLevel,
      params.baselineWander,
      chII.wander * 0.65,
      chII.emg,
      precordialOnlyIdx
    );
    const sine = emptyDipoleSample(precordialNoise);
    sine.leadI = baseI;
    sine.leadII = baseII;
    sine.qrsTotal = baseII;
    sine.rVal = baseII;
    sine.precordialBias = prec;
    return sine;
  };

  if (rId === 'hyperkalemia_sine_wave' || (rId === 'hyperkalemia' && params.qrsDurationMs >= 200)) {
    return computeSineWaveDipole();
  }

  const { prev, curr, next } = getBeatWindowAtTime(tSec, params);

  const acc: BeatContribution = {
    pWaveVal: 0,
    pWaveV1Val: 0,
    prSegShiftMv: 0,
    qVal: 0,
    rVal: 0,
    sVal: 0,
    antR: 0,
    postS: 0,
    stTVal: 0,
    uWaveVal: 0,
    spikeVal: 0,
    precordialBias: 0,
    rbbbV1ExtraMv: 0,
    rbbbLatSExtraMv: 0,
    stAnteriorMv: 0,
    stSeptalV123Mv: 0,
    stInferiorMv: 0,
    stLateralMv: 0,
    stHighLatV2Mv: 0,
    stPrecordialLatMv: 0,
    stApicalMv: 0,
    stInferiorRecipV12Mv: 0,
    stAslangerInfMv: 0,
    stAslangerV1Mv: 0,
    stPericarditisMv: 0,
    stBrugadaV1Mv: 0,
    stStrainLatMv: 0,
    stDiscordantV1Mv: 0,
    stReciprocalMv: 0,
    stPosteriorMirrorMv: 0,
    stPosteriorDirectMv: 0,
    qPosteriorMv: 0,
    stDeWinterMv: 0,
    stRvV1Mv: 0,
    tAnteriorInvMv: 0,
    tWellensV23Mv: 0,
    tHyperacutePrecMv: 0,
    osbornJMv: 0,
    normalJTakeoffMv: 0,
    rvhLatSMv: 0,
    epsilonNotchMv: 0,
    s1IExtraMv: 0,
    q3R1ExtraMv: 0,
    q3ExtraMv: 0,
    qInferiorMv: 0,
    qLateralMv: 0,
    t3InvExtraMv: 0,
    pBayesIExtraMv: 0,
    prAtrialInfMv: 0,
    cardiacMemoryTLeadIMv: 0,
    tIsoLeadIMv: 0,
    tIsoLeadIIMv: 0,
    limbScale: 1,
    axisBeatShiftDeg: 0,
    isVentricularBeat: false,
    ventricularBeatPolarity: 1,
  };

  if (prev) accumulateBeatContribution(tSec, prev, params, acc);
  accumulateBeatContribution(tSec, curr, params, acc);
  accumulateBeatContribution(tSec, next, params, acc);

  const atrial = synthesizeContinuousAtrialActivity(tSec, params, acc, curr);
  let pWaveLeadI = atrial.pWaveLeadI;
  let pWaveLeadII = atrial.pWaveLeadII;
  const pWavePrecordial = atrial.pWavePrecordial;
  const pWaveV1 = atrial.pWaveV1;

  if (rId === 'pacemaker_failure_sense') {
    const pacePeriod = 1.034;
    const paceOffset = 0.28;
    const kPace = Math.floor((tSec - paceOffset) / pacePeriod);
    for (let idx = kPace - 1; idx <= kPace + 1; idx++) {
      const tSpike = idx * pacePeriod + paceOffset;
      if (tSpike < 0) continue;
      const dtSpike = tSec - tSpike;
      if (dtSpike < -0.05 || dtSpike > 0.65) continue;

      acc.spikeVal += 0.78 * gaussian(dtSpike, 0, 0.0022);

      const nearBeat = getBeatWindowAtTime(tSpike, params).curr;
      const intrinsicPr = Math.min(nearBeat.prMs / 1000, Math.max(0.085, nearBeat.durationSec * 0.48));
      const intrinsicQrsTime = nearBeat.startTimeSec + 0.045 + intrinsicPr + 0.024;
      const sinceIntrinsicQrs = tSpike - intrinsicQrsTime;
      const beforeNextIntrinsicQrs =
        tSpike - (nearBeat.startTimeSec + nearBeat.durationSec + 0.045 + intrinsicPr + 0.024);

      const inRefractory =
        (sinceIntrinsicQrs >= -0.05 && sinceIntrinsicQrs <= 0.30) ||
        Math.abs(beforeNextIntrinsicQrs) <= 0.05;

      if (!inRefractory) {
        const paceQrsCenter = 0.072;
        const w = 0.145;
        const n1 = 0.76 * gaussian(dtSpike, paceQrsCenter - w * 0.14, w * 0.17) * params.amplitudeMv;
        const n2 = 0.72 * gaussian(dtSpike, paceQrsCenter + w * 0.16, w * 0.19) * params.amplitudeMv;
        acc.rVal += n1 + n2;
        acc.antR += 0.12 * (n1 + n2);
        acc.postS += -0.95 * gaussian(dtSpike, paceQrsCenter, w * 0.21) * params.amplitudeMv;
        acc.stTVal += -0.24 * skewWave(dtSpike, paceQrsCenter + 0.24, 0.062, 0.04);
        acc.stDiscordantV1Mv += 0.48 * skewWave(dtSpike, paceQrsCenter + 0.225, 0.064, 0.042);
      }
    }
  }

  // 3-Vector Frontal Hexaxial Projection
  const effectiveAxisDeg = params.axisDegrees + acc.axisBeatShiftDeg;
  const axisRad = (effectiveAxisDeg * Math.PI) / 180;
  const projI = Math.cos(axisRad);
  const projII = Math.cos(axisRad - Math.PI / 3);

  const septalDeg = 135 + (effectiveAxisDeg - 60) * 0.35;
  const septalRad = (septalDeg * Math.PI) / 180;
  const sepI = Math.cos(septalRad);
  const sepII = Math.cos(septalRad - Math.PI / 3);

  const termDeg = -150 + (effectiveAxisDeg - 60) * 0.45;
  const termRad = (termDeg * Math.PI) / 180;
  const termI = Math.cos(termRad);
  const termII = Math.cos(termRad - Math.PI / 3);

  const qrsTotal = acc.qVal + acc.rVal + acc.sVal;

  const noise = computeLeadArtifactsAndNoise(tSec, params, precordialOnlyIdx);

  const isPureSingleVector =
    acc.isVentricularBeat ||
    Boolean(curr.isRateDependentLbbb) ||
    rId === 'lbbb' ||
    rId === 'lbbb_incomplete' ||
    rId === 'cabrera_chapman_lbbb' ||
    rId === 'sgarbossa_lbbb' ||
    rId === 'vt_outflow_tract' ||
    rId === 'mahaim_preexcitation' ||
    rId === 'pacemaker' ||
    rId === 'pacemaker_ddd' ||
    rId === 'pacemaker_pmt' ||
    rId === 'pacemaker_runaway' ||
    rId === 'pacemaker_failure_capture' ||
    rId === 'pacemaker_oversensing';

  const qrsI = isPureSingleVector
    ? qrsTotal * projI * 1.12 + acc.spikeVal * 0.65 + acc.s1IExtraMv
    : acc.rVal * projI * 1.10 +
      Math.abs(acc.qVal) * sepI * 0.95 +
      Math.abs(acc.sVal) * termI * 0.92 +
      acc.rbbbLatSExtraMv +
      acc.spikeVal * 0.65 +
      acc.s1IExtraMv +
      acc.q3R1ExtraMv +
      acc.qLateralMv;

  const qrsII = isPureSingleVector
    ? qrsTotal * projII * 1.12 + acc.spikeVal + acc.q3ExtraMv
    : acc.rVal * projII * 1.10 +
      Math.abs(acc.qVal) * sepII * 0.88 +
      Math.abs(acc.sVal) * termII * 0.95 +
      acc.rbbbLatSExtraMv * 0.35 +
      acc.spikeVal +
      acc.q3ExtraMv +
      acc.qInferiorMv;

  const infStI = (rId === 'rv_infarction' ? -0.44 : -0.34) * acc.stInferiorMv;
  const infStII = (rId === 'rv_infarction' ? 0.84 : 0.90) * acc.stInferiorMv;
  const latStI = 0.85 * acc.stLateralMv + 0.90 * acc.stHighLatV2Mv;
  const latStII = -0.25 * acc.stLateralMv - 0.34 * acc.stHighLatV2Mv;

  const stTI =
    rId === 'wpw_afib'
      ? acc.stTVal * projI
      : (rId === 'cardiac_memory' ? acc.cardiacMemoryTLeadIMv : acc.stTVal * 0.78) +
        acc.uWaveVal * 0.55 +
        acc.osbornJMv * 0.45 +
        infStI +
        latStI -
        0.95 * acc.stAslangerInfMv +
        acc.stPericarditisMv * 0.85 +
        acc.stStrainLatMv * 0.75 +
        acc.tIsoLeadIMv;
  const stTII =
    rId === 'wpw_afib'
      ? acc.stTVal * projII
      : acc.stTVal +
        acc.uWaveVal +
        acc.osbornJMv * 0.85 +
        acc.stReciprocalMv +
        infStII +
        latStII -
        0.50 * acc.stAslangerInfMv +
        acc.t3InvExtraMv +
        acc.stPericarditisMv +
        acc.tIsoLeadIIMv;

  const limbScale =
    rId === 'low_voltage_limb'
      ? 0.30
      : rId === 'copd_emphysema'
      ? 0.68
      : rId === 'amyloidosis_low_voltage'
      ? 0.78
      : rId === 'pompe_disease'
      ? 0.39
      : rId === 'athlete_high_voltage'
      ? 0.46
      : 1.0;

  let rawLeadI = (pWaveLeadI + qrsI + stTI) * limbScale + noise.wanderI + noise.emgI;
  let rawLeadII = (pWaveLeadII + qrsII + stTII) * limbScale + noise.wanderNoise;

  if (rId === 'lead_reversal_la_ra' || rId === 'dextrocardia') {
    const origI = rawLeadI;
    const origII = rawLeadII;
    rawLeadI = -origI;
    rawLeadII = origII - origI;
  } else if (rId === 'lead_reversal_la_ll') {
    const origI = rawLeadI;
    const origII = rawLeadII;
    rawLeadI = origII;
    rawLeadII = origI;
  } else if (rId === 'lead_reversal_rl_flatline') {
    // RA <-> RL swap places both reference electrodes on legs: Lead II collapses near flatline while precordials stay active
    rawLeadII = rawLeadII * 0.015 + noise.wanderNoise;
  }

  const standardSample: DipoleSample = {
    leadI: rawLeadI,
    leadII: rawLeadII,
    pWaveVal: pWavePrecordial,
    pWaveV1Val: pWaveV1,
    prSegShiftMv: acc.prSegShiftMv,
    prAtrialInfMv: acc.prAtrialInfMv,
    qrsTotal,
    rVal: acc.rVal,
    sVal: acc.sVal,
    qVal: acc.qVal,
    antR: acc.antR,
    postS: acc.postS,
    stTVal: acc.stTVal,
    uWaveVal: acc.uWaveVal,
    spikeVal: acc.spikeVal,
    precordialBias: acc.precordialBias,
    rbbbV1ExtraMv: acc.rbbbV1ExtraMv,
    rbbbLatSExtraMv: acc.rbbbLatSExtraMv,
    stAnteriorMv: acc.stAnteriorMv,
    stSeptalV123Mv: acc.stSeptalV123Mv,
    stInferiorMv: acc.stInferiorMv,
    stLateralMv: acc.stLateralMv,
    stHighLatV2Mv: acc.stHighLatV2Mv,
    stPrecordialLatMv: acc.stPrecordialLatMv,
    stApicalMv: acc.stApicalMv,
    stInferiorRecipV12Mv: acc.stInferiorRecipV12Mv,
    stAslangerV1Mv: acc.stAslangerV1Mv,
    stPericarditisMv: acc.stPericarditisMv,
    stBrugadaV1Mv: acc.stBrugadaV1Mv,
    stStrainLatMv: acc.stStrainLatMv,
    stDiscordantV1Mv: acc.stDiscordantV1Mv,
    stPosteriorMirrorMv: acc.stPosteriorMirrorMv,
    stPosteriorDirectMv: acc.stPosteriorDirectMv,
    qPosteriorMv: acc.qPosteriorMv,
    stDeWinterMv: acc.stDeWinterMv,
    stRvV1Mv: acc.stRvV1Mv,
    tAnteriorInvMv: acc.tAnteriorInvMv,
    tWellensV23Mv: acc.tWellensV23Mv,
    tHyperacutePrecMv: acc.tHyperacutePrecMv,
    osbornJMv: acc.osbornJMv,
    normalJTakeoffMv: acc.normalJTakeoffMv,
    rvhLatSMv: acc.rvhLatSMv,
    epsilonNotchMv: acc.epsilonNotchMv,
    wanderNoise: noise.wanderNoise,
    precordialNoise: noise.precordialNoise,
    precordialRotationBias: Math.max(-0.14, Math.min(0.14, (60 - params.axisDegrees) / 360)),
    isChaoticOrFlat: false,
    isConcordantVentricular:
      acc.isVentricularBeat &&
      (rId === 'vt_mono' ||
        rId === 'vt_poly' ||
        rId === 'bidirectional_vt' ||
        rId === 'cpvt' ||
        rId === 'torsades' ||
        rId === 'wide_tachy' ||
        rId === 'idioventricular' ||
        rId === 'ventricular_escape' ||
        rId === 'riva' ||
        rId === 'agonal_rhythm'),
    isLbbbPrecordial:
      Boolean(curr.isRateDependentLbbb) ||
      rId === 'lbbb' ||
      rId === 'lbbb_incomplete' ||
      rId === 'cabrera_chapman_lbbb' ||
      rId === 'sgarbossa_lbbb' ||
      rId === 'vt_outflow_tract' ||
      rId === 'mahaim_preexcitation' ||
      rId === 'pacemaker' ||
      rId === 'pacemaker_ddd' ||
      rId === 'pacemaker_pmt' ||
      rId === 'pacemaker_runaway' ||
      rId === 'pacemaker_failure_capture' ||
      rId === 'pacemaker_oversensing',
    isPosteriorMirror:
      rId === 'stemi_posterior' ||
      rId === 'stemi_inferoposterior' ||
      rId === 'stemi_posterolateral',
    isRvh: rId === 'rvh' || rId === 'rvh_extreme',
    isOldQ:
      rId === 'old_q_infarct' ||
      rId === 'subacute_stemi_qs' ||
      rId === 'ventricular_aneurysm' ||
      rId === 'dressler_syndrome' ||
      rId === 'amyloidosis_low_voltage',
    isOldQLateral: rId === 'old_q_lateral',
    isPoorRProg: rId === 'poor_r_progression',
    isCopd: rId === 'copd_emphysema',
    isDextrocardia: rId === 'dextrocardia',
    isKatzWachtel: rId === 'katz_wachtel',
    isEarlyPrecTrans: rId === 'early_precordial_transition',
    isPrecordialV2V4Swap: rId === 'precordial_v2_v4_swap',
    isPrecordialV1V2Swap: rId === 'precordial_v1_v2_swap',
    isClockwiseRot: rId === 'clockwise_rotation_isolated',
  };

  if (rId === 'hyperkalemia' && params.qrsDurationMs >= 184) {
    const sineMix = Math.min(1, Math.max(0, (params.qrsDurationMs - 184) / 16));
    const sine = computeSineWaveDipole();
    const blend = (a: number, b: number) => a * (1 - sineMix) + b * sineMix;
    return {
      ...standardSample,
      leadI: blend(standardSample.leadI, sine.leadI),
      leadII: blend(standardSample.leadII, sine.leadII),
      pWaveVal: blend(standardSample.pWaveVal, 0),
      pWaveV1Val: blend(standardSample.pWaveV1Val, 0),
      rVal: blend(standardSample.rVal, sine.rVal),
      sVal: blend(standardSample.sVal, 0),
      qVal: blend(standardSample.qVal, 0),
      antR: blend(standardSample.antR, -0.7 * sine.leadII + sine.precordialBias),
      postS: blend(standardSample.postS, 0),
      stTVal: blend(standardSample.stTVal, 0),
      precordialBias: blend(standardSample.precordialBias, sine.precordialBias),
    };
  }

  return standardSample;
}

export function sampleLeadAtTime(tSec: number, lead: LeadName, params: EcgParameters): number {
  const pIdx = PRECORDIAL_INDEX[lead] ?? -1;
  const d = sampleDipoleAtTime(tSec, params, pIdx);
  return projectToLead(lead, d);
}

export function sampleAllLeadsAtTime(tSec: number, params: EcgParameters): Record<StandardLeadName, number> {
  const d = sampleDipoleAtTime(tSec, params);
  const result = {} as Record<StandardLeadName, number>;
  for (const lead of ALL_LEADS) {
    result[lead] = projectToLead(lead, d);
  }
  return result;
}

export function sampleExtendedLeadsAtTime(
  tSec: number,
  params: EcgParameters
): Record<ExtendedLeadName | 'II', number> {
  const d = sampleDipoleAtTime(tSec, params);
  const result = {} as Record<ExtendedLeadName | 'II', number>;
  for (const lead of EXTENDED_LEADS) {
    result[lead] = projectToLead(lead, d);
  }
  result.II = projectToLead('II', d);
  return result;
}

export function generateLeadSeries(
  lead: LeadName,
  params: EcgParameters,
  durationSec: number,
  samplingRateHz: number,
  startTimeSec = 0
): Float32Array {
  const count = Math.max(1, Math.floor(durationSec * samplingRateHz));
  const out = new Float32Array(count);
  const dt = 1 / samplingRateHz;
  for (let i = 0; i < count; i++) {
    out[i] = sampleLeadAtTime(startTimeSec + i * dt, lead, params);
  }
  return out;
}

/**
 * Headless single-lead signal generator using the exact same synthesis pipeline
 * as EcgMonitorCanvas / ecgWorker, without any Canvas, DOM, or React dependency.
 */
export function generateSignal(
  params: EcgParameters,
  lead: LeadName,
  durationSec: number,
  fs = 500,
  startTimeSec = 0
): Float32Array {
  return generateLeadSeries(lead, params, durationSec, fs, startTimeSec);
}

export function generateTwelveLeadChunk(
  params: EcgParameters,
  startTimeSec: number,
  sampleCount: number,
  samplingRateHz: number
): Record<StandardLeadName, Float32Array> {
  const buffers = {} as Record<StandardLeadName, Float32Array>;
  for (const lead of ALL_LEADS) {
    buffers[lead] = new Float32Array(sampleCount);
  }
  const dt = 1 / samplingRateHz;
  for (let i = 0; i < sampleCount; i++) {
    const sample = sampleAllLeadsAtTime(startTimeSec + i * dt, params);
    for (const lead of ALL_LEADS) {
      buffers[lead][i] = sample[lead];
    }
  }
  return buffers;
}

export function generateExtendedLeadChunk(
  params: EcgParameters,
  startTimeSec: number,
  sampleCount: number,
  samplingRateHz: number
): Record<ExtendedLeadName | 'II', Float32Array> {
  const buffers = {} as Record<ExtendedLeadName | 'II', Float32Array>;
  for (const lead of EXTENDED_LEADS) {
    buffers[lead] = new Float32Array(sampleCount);
  }
  buffers.II = new Float32Array(sampleCount);
  const dt = 1 / samplingRateHz;
  for (let i = 0; i < sampleCount; i++) {
    const sample = sampleExtendedLeadsAtTime(startTimeSec + i * dt, params);
    for (const lead of EXTENDED_LEADS) {
      buffers[lead][i] = sample[lead];
    }
    buffers.II[i] = sample.II;
  }
  return buffers;
}
