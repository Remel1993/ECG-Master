import { EcgParameters } from '../types/ecg';
import { gaussian, skewWave, smoothstep } from './waveKernels';
import { BeatContribution } from './waveformTypes';

/**
 * STSegmentEngine
 * -----------------------------------------------------------------
 * Synthesizes J-point & ST-segment morphology across clinical entities:
 * - Pardee convex STEMI domes (anterior, anterolateral, high-lateral SA Flag, inferior, inferolateral, lateral, RV)
 * - Posterior STEMI mirror depression & De Winter upsloping J-depression
 * - Subacute QS residual dome & Prinzmetal vasospastic ST elevation
 * - Subendocardial ischemia / NSTEMI / LMCA aVR elevation
 * - Pericarditis & Early Repolarization concave ST elevation
 * - Brugada Type 1 coved & Type 2 saddleback patterns
 * - Digitalis scooped ST cup, Osborn J-wave, ARVC Epsilon notch
 */

function isCustomStemiVariant(variantMod: EcgParameters['variantMod']): boolean {
  return (
    variantMod === 'stemi_concave' ||
    variantMod === 'stemi_straight' ||
    variantMod === 'stemi_high_j_concave' ||
    variantMod === 'stemi_high_j_straight' ||
    variantMod === 'stemi_high_j_plateau' ||
    variantMod === 'stemi_high_j_convex' ||
    variantMod === 'stemi_minimal'
  );
}

function computeStemiStShape(
  localT: number,
  qrsCenter: number,
  jPoint: number,
  tPeakCenter: number,
  variantMod: EcgParameters['variantMod'],
  defaultBlendStart: number,
  domeCenterOffset: number,
  domeLeftWidth: number,
  domeRightWidth: number
): number {
  if (!isCustomStemiVariant(variantMod)) {
    const inBlend = smoothstep(defaultBlendStart, jPoint + 0.006, localT);
    return inBlend * skewWave(localT, jPoint + domeCenterOffset, domeLeftWidth, domeRightWidth);
  }

  const span = Math.max(0.065, tPeakCenter - jPoint);
  const u = Math.max(0, Math.min(1.15, (localT - jPoint) / span));
  const jRise = smoothstep(qrsCenter + 0.004, jPoint + 0.004, localT);

  if (variantMod === 'stemi_concave') {
    const tailOut = 1 - smoothstep(tPeakCenter - 0.016, tPeakCenter + 0.036, localT);
    const concaveCurve =
      0.68 - 0.28 * Math.sin(Math.PI * Math.min(1, u * 0.95)) + 0.26 * u * u;
    return jRise * tailOut * Math.max(0.24, concaveCurve);
  }

  if (variantMod === 'stemi_high_j_concave') {
    const tailOut = 1 - smoothstep(tPeakCenter - 0.016, tPeakCenter + 0.036, localT);
    const jSurge =
      0.28 *
      smoothstep(qrsCenter + 0.002, jPoint + 0.003, localT) *
      (1 - smoothstep(jPoint + 0.014, jPoint + 0.056, localT));
    const scoop = 0.82 - 0.42 * Math.sin(Math.PI * Math.min(1, u * 0.95)) + 0.22 * u * u;
    return jRise * tailOut * (Math.max(0.26, scoop) + jSurge);
  }

  if (variantMod === 'stemi_high_j_convex') {
    const convexOut = 1 - smoothstep(tPeakCenter - 0.012, tPeakCenter + 0.030, localT);
    const highConvexArch =
      0.86 + 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.92)) - 0.14 * u * u;
    return jRise * convexOut * Math.max(0.35, highConvexArch);
  }

  if (variantMod === 'stemi_high_j_plateau') {
    const plateauOut = 1 - smoothstep(tPeakCenter - 0.018, tPeakCenter + 0.024, localT);
    return jRise * plateauOut * 0.94;
  }

  if (variantMod === 'stemi_straight') {
    const straightOut = 1 - smoothstep(tPeakCenter - 0.022, tPeakCenter + 0.024, localT);
    const flatPlane = 0.64 * (1 - 0.08 * Math.min(1, u));
    return jRise * straightOut * flatPlane;
  }

  if (variantMod === 'stemi_high_j_straight') {
    const straightOut = 1 - smoothstep(tPeakCenter - 0.022, tPeakCenter + 0.024, localT);
    const highTakeoffPlane = 0.96 * (1 - 0.14 * Math.min(1, u));
    return jRise * straightOut * highTakeoffPlane;
  }

  // 'stemi_minimal': borderline 0.8 - 1.3 mm ST elevation with flat/mildly concave takeoff
  const minimalOut = 1 - smoothstep(tPeakCenter - 0.018, tPeakCenter + 0.030, localT);
  const minimalCurve = 0.19 * (1 - 0.08 * Math.sin(Math.PI * Math.min(1, u)));
  return jRise * minimalOut * minimalCurve;
}

function getStemiReciprocalScale(variantMod: EcgParameters['variantMod']): number {
  if (variantMod === 'stemi_minimal') return 0.38;
  if (variantMod === 'stemi_concave') return 0.72;
  if (variantMod === 'stemi_straight') return 0.85;
  if (
    variantMod === 'stemi_high_j_concave' ||
    variantMod === 'stemi_high_j_straight' ||
    variantMod === 'stemi_high_j_plateau' ||
    variantMod === 'stemi_high_j_convex'
  ) {
    return 0.95;
  }
  return 1.0;
}

export function synthesizeBeatStSegment(
  localT: number,
  params: EcgParameters,
  respAmp: number,
  beatTJitter: number,
  qrsCenter: number,
  halfQrs: number,
  jPoint: number,
  tPeakCenter: number,
  acc: BeatContribution
): number {
  const rId = params.rhythmId;

  const isHypokalemia =
    rId === 'hypokalemia' ||
    rId === 'hypokalemia_flat_stt' ||
    rId === 'hypokalemia_flat_st_no_u' ||
    rId === 'hypokalemia_inverted_t' ||
    rId === 'hypokalemia_severe';
  const isHypoK = isHypokalemia || rId === 'hypomagnesemia';
  const isTombstone = rId === 'stemi_tombstone';
  const isStemiAntSeptal =
    rId === 'stemi_anteroseptal' || rId === 'stemi_septal' || rId === 'stemi_high_j_concave';
  const isStemiApical = rId === 'stemi_apical';
  const isAneurysm = rId === 'ventricular_aneurysm';
  const isAneurysmInf = rId === 'ventricular_aneurysm_inferior';
  const isStemiExtAnt = rId === 'stemi_extensive_anterior';
  const isStemiAnt =
    rId === 'stemi_anterior' ||
    rId === 'stemi_anterior_concave' ||
    rId === 'stemi_anterior_straight' ||
    rId === 'stemi_high_j_straight' ||
    rId === 'stemi_high_j_plateau' ||
    rId === 'stemi_high_j_convex' ||
    rId === 'stemi_anterior_minimal' ||
    rId === 'stemi_anterolateral' ||
    isStemiExtAnt ||
    isTombstone;
  const isStemiAntLat = rId === 'stemi_anterolateral' || isStemiExtAnt;
  const isStemiHighLat = rId === 'stemi_high_lateral';
  const isStemiInf =
    rId === 'stemi_inferior' ||
    rId === 'stemi_inferior_concave' ||
    rId === 'stemi_inferior_straight' ||
    rId === 'stemi_inferior_high_j_plateau' ||
    rId === 'stemi_inferior_high_j_convex' ||
    rId === 'stemi_inferior_minimal' ||
    rId === 'rv_infarction' ||
    rId === 'stemi_biventricular' ||
    rId === 'stemi_inferolateral' ||
    rId === 'stemi_inferoposterior';
  const isStemiInfLat = rId === 'stemi_inferolateral';
  const isStemiLat =
    rId === 'stemi_lateral' ||
    rId === 'stemi_circumflex_lateral' ||
    rId === 'stemi_anterolateral' ||
    isStemiExtAnt ||
    rId === 'stemi_posterolateral';
  const isStemiLowLat = rId === 'stemi_low_lateral';
  const isStemiPost =
    rId === 'stemi_posterior' || rId === 'stemi_inferoposterior' || rId === 'stemi_posterolateral';
  const isAslanger = rId === 'aslanger_pattern';
  const isSubacuteQs = rId === 'subacute_stemi_qs';
  const isPrinzmetal = rId === 'prinzmetal_vasospasm';
  const isKounis = rId === 'kounis_syndrome';
  const isReperfusionT = rId === 'reperfusion_t_inversion';
  const isWellens = rId === 'wellens_type_a';
  const isWellensB = rId === 'wellens_type_b';
  const isDeWinter = rId === 'de_winter';
  const isSubendoIschemia =
    rId === 'subendocardial_ischemia' ||
    rId === 'ischemia_circumferential_nstemi' ||
    rId === 'nstemi' ||
    rId === 'lmca_avr_pattern';
  const isNonspecificStT =
    rId === 'nonspecific_st_t' ||
    rId === 'pericarditis_stage2' ||
    rId === 'pericarditis_stage3' ||
    rId === 'nstemi_flat_t' ||
    rId === 'nstemi_t_pseudonormalization' ||
    rId === 'tachycardia_upsloping_st';
  const isPericarditis =
    rId === 'pericarditis' || rId === 'myopericarditis' || rId === 'dressler_syndrome';
  const isHelmet = rId === 'spiked_helmet_sign';
  const isEarlyRepol = rId === 'early_repolarization' || rId === 'athlete_high_voltage';
  const isHaissaguerre = rId === 'haissaguerre_syndrome';
  const isTakotsubo = rId === 'takotsubo';
  const isS1Q3T3 = rId === 's1q3t3';
  const isEpsilon = rId === 'epsilon_waves';
  const isLvh =
    rId === 'lvh_strain' ||
    rId === 'hcm_septal' ||
    rId === 'hcm_apical' ||
    rId === 'lvh_extreme_voltage' ||
    rId === 'pompe_disease';
  const isRvh = rId === 'rvh' || rId === 'rvh_extreme';
  const isBrugada = rId === 'brugada_type1' || rId === 'brugada_phenocopy';
  const isBrugada2 = rId === 'brugada_type2';
  const isHypothermia = rId === 'hypothermia' || rId === 'hypercalcemia_severe';
  const isHypothyroidism = rId === 'hypothyroidism';
  const isDigitalis = rId === 'digitalis_effect' || rId === 'digitalis_toxicity';
  const isJuvenileT = rId === 'juvenile_t_wave';
  const isLowVoltage =
    rId === 'low_voltage_qrs' ||
    rId === 'low_voltage_limb' ||
    rId === 'amyloidosis_low_voltage' ||
    rId === 'copd_emphysema';
  const isOldQuiet = rId === 'old_q_infarct' || rId === 'old_q_inferior' || rId === 'old_q_lateral';
  const isHyperKSinoven =
    rId === 'hyperkalemia_sinoventricular' ||
    (rId === 'hyperkalemia' && params.qrsDurationMs >= 155 && params.qrsDurationMs < 175);
  const isHyperKPreSine =
    rId === 'hyperkalemia_pre_sinusoidal' ||
    (rId === 'hyperkalemia' && params.qrsDurationMs >= 175);

  if (isHypothermia) {
    acc.osbornJMv +=
      (rId === 'hypercalcemia_severe' ? 0.24 : 0.45) * respAmp * gaussian(localT, jPoint - 0.002, 0.014);
  }
  if (isEpsilon) {
    acc.epsilonNotchMv += 0.16 * respAmp * gaussian(localT, jPoint + 0.018, 0.0085);
  }

  // Subtle physiological concave ST take-off seen in normal V2-V3 tracings
  if (
    !isStemiAnt &&
    !isStemiAntSeptal &&
    !isStemiApical &&
    !isAneurysm &&
    !isStemiHighLat &&
    !isStemiInfLat &&
    !isStemiLowLat &&
    !isStemiPost &&
    !isAslanger &&
    !isSubacuteQs &&
    !isPrinzmetal &&
    !isKounis &&
    !isReperfusionT &&
    !isBrugada &&
    !isBrugada2 &&
    !isDeWinter &&
    !isSubendoIschemia &&
    !isNonspecificStT &&
    !isLvh &&
    !isHypoK &&
    !isHypothyroidism &&
    !isWellens &&
    !isWellensB &&
    !isTakotsubo &&
    !isRvh &&
    !isEpsilon &&
    !isS1Q3T3 &&
    !isPericarditis &&
    !isHelmet &&
    !isEarlyRepol &&
    !isHaissaguerre &&
    !isJuvenileT &&
    !isLowVoltage &&
    !isOldQuiet &&
    !isHyperKSinoven &&
    !isHyperKPreSine &&
    rId !== 'high_v1_v2_misplacement' &&
    rId !== 'bifid_notched_t_wave' &&
    params.stDeviationMv >= -0.02 &&
    params.tWaveMv > 0.08
  ) {
    const jIn = smoothstep(jPoint - 0.012, jPoint + 0.022, localT);
    const jOut = 1 - smoothstep(tPeakCenter - 0.025, tPeakCenter + 0.02, localT);
    const takeoffMv = rId === 'normal_male_pattern' ? 0.195 : 0.065;
    acc.normalJTakeoffMv += takeoffMv * respAmp * jIn * jOut;
  }

  if (rId === 'high_v1_v2_misplacement') {
    const jIn = smoothstep(qrsCenter + halfQrs * 0.12, jPoint + 0.005, localT);
    const jOut = 1 - smoothstep(jPoint + 0.014, tPeakCenter - 0.015, localT);
    acc.stDiscordantV1Mv +=
      0.065 * respAmp * jIn * jOut -
      0.22 * beatTJitter * respAmp * skewWave(localT, tPeakCenter - 0.006, 0.042, 0.028);
  }

  let stSeg = 0;
  if (
    !isStemiAnt &&
    !isStemiAntSeptal &&
    !isStemiApical &&
    !isAneurysm &&
    !isStemiHighLat &&
    !isStemiInf &&
    !isStemiLat &&
    !isStemiLowLat &&
    !isStemiPost &&
    !isAslanger &&
    !isSubacuteQs &&
    !isPrinzmetal &&
    !isKounis &&
    !isReperfusionT &&
    !isPericarditis &&
    !isHelmet &&
    !isHaissaguerre &&
    !isBrugada &&
    !isBrugada2 &&
    !isDeWinter &&
    !isDigitalis &&
    Math.abs(params.stDeviationMv) > 0.002
  ) {
    const inBlend = smoothstep(jPoint - 0.016, jPoint + 0.016, localT);
    let outBlend: number;
    if (isHypoK) {
      const fadeStart = Math.min(jPoint + 0.058, tPeakCenter - 0.045);
      const fadeEnd = Math.max(fadeStart + 0.025, tPeakCenter - 0.010);
      outBlend = 1 - smoothstep(fadeStart, fadeEnd, localT);
    } else {
      outBlend = 1 - smoothstep(tPeakCenter - 0.025, tPeakCenter + 0.055, localT);
    }
    stSeg = params.stDeviationMv * inBlend * outBlend;
  }

  if (isDigitalis) {
    const inBlend = smoothstep(jPoint - 0.012, jPoint + 0.018, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.012, tPeakCenter + 0.036, localT);
    const scoop = skewWave(localT, jPoint + 0.068, 0.036, 0.048);
    const termHook = 0.09 * gaussian(localT, tPeakCenter + 0.015, 0.024);
    stSeg = -0.25 * respAmp * (0.45 * inBlend * outBlend + 0.82 * scoop) + termHook * respAmp;
  } else if (isHyperKPreSine || isHyperKSinoven) {
    // Eliminate flat ST segment: ramp continuously from widened S/J-point into the steep ascending limb of the giant peaked T wave
    const rampAmp = isHyperKPreSine ? 0.16 : 0.12;
    const rampIn = smoothstep(qrsCenter + halfQrs * 0.32, jPoint + 0.008, localT);
    const rampOut = 1 - smoothstep(tPeakCenter - 0.018, tPeakCenter + 0.026, localT);
    const jBridge = skewWave(localT, (jPoint + tPeakCenter) * 0.5, 0.036, 0.044);
    stSeg += rampAmp * respAmp * rampIn * rampOut * (0.45 + 0.55 * jBridge);
  }

  const recipVariantScale = getStemiReciprocalScale(params.variantMod);

  if (isStemiAnt) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      isTombstone ? qrsCenter - 0.008 : qrsCenter - 0.002,
      isTombstone ? 0.062 : 0.070,
      isTombstone ? 0.056 : 0.052,
      isTombstone ? 0.092 : 0.082
    );
    acc.stAnteriorMv +=
      (isTombstone ? 0.82 : isStemiExtAnt ? 0.74 : isStemiAntLat ? 0.66 : 0.60) * stemiScale * shape;
    if (isStemiAntLat || isTombstone) {
      acc.stLateralMv += (isTombstone ? 0.22 : isStemiExtAnt ? 0.48 : 0.36) * stemiScale * shape;
      acc.stHighLatV2Mv += (isTombstone ? 0.18 : isStemiExtAnt ? 0.24 : 0.14) * stemiScale * shape;
    }
    acc.stReciprocalMv +=
      -(isTombstone ? 0.28 : isStemiExtAnt ? 0.28 : isStemiAntLat ? 0.24 : 0.22) *
      recipVariantScale *
      stemiScale *
      smoothstep(jPoint - 0.016, jPoint + 0.014, localT) *
      skewWave(localT, jPoint + 0.072, 0.048, 0.056);
  }
  if (isStemiApical) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.32) / 0.32) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.066,
      0.052,
      0.078
    );
    acc.stApicalMv += 0.56 * stemiScale * shape;
    acc.stReciprocalMv +=
      -0.10 *
      recipVariantScale *
      stemiScale *
      smoothstep(jPoint - 0.016, jPoint + 0.014, localT) *
      skewWave(localT, jPoint + 0.070, 0.048, 0.056);
  }
  if (isAneurysm) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.20) / 0.20) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.044, 0.036, 0.042);
    // Persistent coved ST elevation in V1-V4 without acute reciprocal inferior depression
    acc.stAnteriorMv += 0.30 * stemiScale * inBlend * dome;
  }
  if (isAneurysmInf) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.18) / 0.18) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.046, 0.038, 0.044);
    acc.stInferiorMv += 0.28 * stemiScale * inBlend * dome;
  }
  if (isStemiAntSeptal) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.30) / 0.30) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.068,
      0.050,
      0.078
    );
    acc.stSeptalV123Mv += (rId === 'stemi_septal' ? 0.54 : 0.58) * stemiScale * shape;
    acc.stReciprocalMv +=
      -0.12 *
      recipVariantScale *
      stemiScale *
      smoothstep(jPoint - 0.016, jPoint + 0.014, localT) *
      skewWave(localT, jPoint + 0.072, 0.048, 0.056);
  }
  if (isStemiHighLat) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.26) / 0.26) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.062,
      0.056,
      0.066
    );
    acc.stHighLatV2Mv += 0.42 * stemiScale * shape;
  } else if (isStemiInf) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.064,
      0.058,
      0.068
    );
    acc.stInferiorMv += 0.44 * stemiScale * shape;
    if (rId === 'rv_infarction' || rId === 'stemi_biventricular') {
      acc.stRvV1Mv += 0.29 * stemiScale * shape;
    } else if (isStemiInfLat) {
      acc.stPrecordialLatMv += 0.40 * stemiScale * shape;
      acc.stInferiorRecipV12Mv += -0.20 * recipVariantScale * stemiScale * shape;
    } else if (rId !== 'stemi_inferoposterior') {
      acc.stInferiorRecipV12Mv += -0.10 * recipVariantScale * stemiScale * shape;
    }
  } else if (isStemiLowLat) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.064,
      0.056,
      0.066
    );
    acc.stPrecordialLatMv += 0.44 * stemiScale * shape;
    acc.stLateralMv += 0.09 * stemiScale * shape;
    acc.stRvV1Mv += -0.11 * recipVariantScale * stemiScale * shape;
  } else if (isStemiLat && !isStemiAntLat) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.26) / 0.26) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.064,
      0.058,
      0.068
    );
    acc.stLateralMv += 0.44 * stemiScale * shape;
    if (rId === 'stemi_posterolateral' || rId === 'stemi_circumflex_lateral') {
      acc.stPrecordialLatMv += 0.34 * stemiScale * shape;
    }
  } else if (isHelmet) {
    // Spiked Helmet Sign: smooth upward baseline dome starting BEFORE QRS onset (50-90 ms pre-QRS)
    // and merging past the J-point into apparent convex ST elevation (typically II, III, aVF / precordials)
    const helmetScale = Math.max(0.5, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const preDome = 0.25 * skewWave(localT, qrsCenter - 0.042, 0.040, 0.032);
    const postDome = 0.30 * skewWave(localT, jPoint + 0.054, 0.044, 0.068);
    const helmetEnv = (preDome + postDome) * helmetScale;
    acc.stInferiorMv += 1.05 * helmetEnv;
    acc.stApicalMv += 0.45 * helmetEnv;
  } else if (isAslanger) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.24) / 0.24) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.060, 0.052, 0.062);
    // Criterion 1: ST elevation isolated in lead III (not II or aVF)
    acc.stAslangerInfMv += 0.18 * stemiScale * inBlend * dome;
    // Criterion 3: ST elevation in V1 > V2
    acc.stAslangerV1Mv += 0.17 * stemiScale * inBlend * dome;
    // Criterion 2: ST depression in V4-V6 fading before terminal upright positive T wave
    const depIn = smoothstep(jPoint - 0.012, jPoint + 0.014, localT);
    const depOut = 1 - smoothstep(tPeakCenter - 0.055, tPeakCenter - 0.012, localT);
    acc.stStrainLatMv += -0.22 * stemiScale * depIn * depOut;
  } else if (isSubacuteQs) {
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const earlyDome = skewWave(localT, jPoint + 0.036, 0.032, 0.034);
    acc.stAnteriorMv += 0.28 * respAmp * inBlend * earlyDome;
  } else if (isPrinzmetal) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.34) / 0.34) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.066,
      0.058,
      0.068
    );
    acc.stAnteriorMv += 0.36 * stemiScale * shape;
    acc.stInferiorMv += 0.20 * stemiScale * shape;
  } else if (isKounis) {
    const kounisScale = Math.max(0.4, (params.stDeviationMv || 0.26) / 0.26) * respAmp;
    const shape = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.060,
      0.052,
      0.064
    );
    acc.stInferiorMv += 0.40 * kounisScale * shape;
    acc.stInferiorRecipV12Mv += -0.14 * recipVariantScale * kounisScale * shape;
  } else if (isDeWinter) {
    const jDep = -0.27 * respAmp * skewWave(localT, jPoint + 0.012, 0.020, 0.030);
    const tallSymT =
      0.80 * beatTJitter * respAmp * skewWave(localT, tPeakCenter - 0.012, 0.044, 0.044);
    acc.stDeWinterMv += jDep + tallSymT;
    acc.stReciprocalMv += -0.06 * respAmp * skewWave(localT, jPoint + 0.03, 0.03, 0.03);
  } else if (isSubendoIschemia) {
    const inBlend = smoothstep(jPoint - 0.014, jPoint + 0.016, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.02, tPeakCenter + 0.045, localT);
    const depth =
      rId === 'lmca_avr_pattern' || rId === 'ischemia_circumferential_nstemi'
        ? -0.32
        : rId === 'nstemi'
        ? -0.22
        : -0.23;
    acc.stStrainLatMv += depth * respAmp * inBlend * outBlend;
    if (rId === 'lmca_avr_pattern' || rId === 'ischemia_circumferential_nstemi') {
      acc.stReciprocalMv += -0.16 * respAmp * inBlend * outBlend;
    }
  } else if (rId === 'nstemi_flat_t') {
    const inBlend = smoothstep(jPoint - 0.010, jPoint + 0.012, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.024, tPeakCenter + 0.036, localT);
    acc.stStrainLatMv += -0.025 * respAmp * inBlend * outBlend;
  } else if (rId === 'nstemi_t_pseudonormalization') {
    const inBlend = smoothstep(jPoint - 0.010, jPoint + 0.014, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.020, tPeakCenter + 0.040, localT);
    acc.stAnteriorMv += 0.025 * respAmp * inBlend * outBlend;
  } else if (rId === 'tachycardia_upsloping_st') {
    // Fast upsloping J-junction depression recovering rapidly before J+60 ms into upright T wave
    const fastUpJ = -0.135 * respAmp * skewWave(localT, jPoint + 0.011, 0.012, 0.024);
    stSeg += fastUpJ;
  } else if (isHaissaguerre) {
    const inBlend = smoothstep(jPoint - 0.008, jPoint + 0.010, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.030, tPeakCenter + 0.015, localT);
    const slopeSpan = Math.max(0.04, tPeakCenter - jPoint);
    const slopeFrac = Math.max(0, Math.min(1, (localT - jPoint) / slopeSpan));
    const plateauMv = (0.095 - 0.115 * slopeFrac) * respAmp;
    acc.stPericarditisMv += plateauMv * inBlend * outBlend;
  } else if (isPericarditis || isEarlyRepol || params.variantMod === 'myocarditis') {
    const inBlend = smoothstep(jPoint - 0.012, jPoint + 0.018, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.015, tPeakCenter + 0.05, localT);
    const ampPeric =
      rId === 'myopericarditis'
        ? 0.14
        : params.variantMod === 'myocarditis'
        ? 0.105
        : rId === 'athlete_high_voltage'
        ? 0.115
        : isEarlyRepol
        ? 0.085
        : 0.16;
    acc.stPericarditisMv += ampPeric * respAmp * inBlend * outBlend;
  } else if (isBrugada) {
    const isBrugada3 = params.variantMod === 'brugada_type3';
    const jElev = smoothstep(qrsCenter + halfQrs * 0.12, jPoint + 0.004, localT);
    const covedRamp = 1 - smoothstep(jPoint + 0.006, tPeakCenter - 0.012, localT);
    const negT = isBrugada3
      ? 0.20 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.010, 0.036, 0.028)
      : -0.30 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.012, 0.038, 0.030);
    acc.stBrugadaV1Mv += (isBrugada3 ? 0.105 : 0.28) * respAmp * jElev * covedRamp + negT;
  } else if (isBrugada2) {
    const jElev = smoothstep(qrsCenter + halfQrs * 0.12, jPoint + 0.004, localT);
    const saddleHump = 0.16 * respAmp * jElev * gaussian(localT, jPoint + 0.005, 0.016);
    const saddleDip =
      0.13 *
      respAmp *
      smoothstep(jPoint + 0.008, jPoint + 0.032, localT) *
      (1 - smoothstep(tPeakCenter - 0.015, tPeakCenter + 0.018, localT));
    const posT = 0.26 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.01, 0.034, 0.028);
    acc.stBrugadaV1Mv += saddleHump + saddleDip + posT;
  }

  if (isStemiPost) {
    const inBlend = smoothstep(jPoint - 0.012, jPoint + 0.014, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.02, tPeakCenter + 0.04, localT);
    acc.stPosteriorMirrorMv +=
      -0.25 * respAmp * inBlend * outBlend +
      0.32 * respAmp * skewWave(localT, tPeakCenter, 0.036, 0.030);
    const postScale = Math.max(0.45, (params.stDeviationMv || 0.24) / 0.24) * respAmp;
    const postDome = computeStemiStShape(
      localT,
      qrsCenter,
      jPoint,
      tPeakCenter,
      params.variantMod,
      qrsCenter - 0.002,
      0.062,
      0.056,
      0.066
    );
    acc.stPosteriorDirectMv += 0.22 * postScale * postDome;
    acc.qPosteriorMv += -0.18 * respAmp * gaussian(localT, qrsCenter - halfQrs * 0.56, 0.011);
  }

  if (params.variantMod === 'stemi_resolving') {
    const inBlend = smoothstep(jPoint - 0.010, jPoint + 0.014, localT);
    const earlyDome = skewWave(localT, jPoint + 0.040, 0.034, 0.040);
    if (
      rId === 'stemi_inferior' ||
      rId === 'stemi_inferior_concave' ||
      rId === 'stemi_inferior_straight' ||
      rId === 'stemi_inferior_high_j_plateau' ||
      rId === 'stemi_inferior_high_j_convex' ||
      rId === 'stemi_inferior_minimal' ||
      rId === 'stemi_inferolateral' ||
      rId === 'rv_infarction'
    ) {
      acc.stInferiorMv = acc.stInferiorMv * 0.35 + 0.08 * respAmp * inBlend * earlyDome;
    } else {
      acc.stAnteriorMv = acc.stAnteriorMv * 0.35 + 0.12 * respAmp * inBlend * earlyDome;
    }
  }

  return stSeg;
}
