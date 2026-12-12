import { EcgParameters } from '../types/ecg';
import { gaussian, peakedTWave, skewWave, smoothstep } from './waveKernels';
import { BeatContribution } from './waveformTypes';

/**
 * TWaveGenerator
 * -----------------------------------------------------------------
 * Synthesizes ventricular repolarization (T-wave & U-wave):
 * - Asymmetric physiological T-wave (gentle upstroke, steeper downslope)
 * - Hyperkalemic peaked narrow-base tented T-wave
 * - Hyperacute broad T-wave & Prinzmetal vasospasm T-wave
 * - Symmetrical reperfusion / subepicardial ischemic T inversion
 * - Wellens Type A (biphasic +/-) & Type B (deep symmetrical V2-V3) T-waves
 * - LVH strain asymmetric T-inversion, Takotsubo diffuse deep negative T
 * - Hypokalemia / hypomagnesemia blunted T + prominent U-wave
 */

export function synthesizeBeatTWaveAndU(
  localT: number,
  params: EcgParameters,
  respAmp: number,
  beatTJitter: number,
  qtSec: number,
  jPoint: number,
  tPeakCenter: number,
  acc: BeatContribution
): number {
  const rId = params.rhythmId;

  const isHyperK =
    rId === 'hyperkalemia' ||
    rId === 'hyperkalemia_mild' ||
    rId === 'hyperkalemia_moderate' ||
    rId === 'hyperkalemia_sinoventricular' ||
    rId === 'hyperkalemia_pre_sinusoidal' ||
    rId === 'metabolic_acidosis';
  const isHyperMg = rId === 'hypermagnesemia';
  const isHypokalemia = rId === 'hypokalemia';
  const isHypokalemiaFlat = rId === 'hypokalemia_flat_stt';
  const isHypokalemiaFlatNoU = rId === 'hypokalemia_flat_st_no_u';
  const isHypokalemiaInverted = rId === 'hypokalemia_inverted_t';
  const isHypokalemiaSevere = rId === 'hypokalemia_severe';
  const isHypomagnesemia = rId === 'hypomagnesemia';
  const isHypoK =
    isHypokalemia ||
    isHypokalemiaFlat ||
    isHypokalemiaInverted ||
    isHypokalemiaSevere ||
    isHypomagnesemia;
  const isHyperacuteT = rId === 'hyperacute_t';
  const isPrinzmetal = rId === 'prinzmetal_vasospasm';
  const isReperfusionT = rId === 'reperfusion_t_inversion';
  const isCardiacMemory = rId === 'cardiac_memory';
  const isSubacuteQs = rId === 'subacute_stemi_qs';
  const isAneurysm = rId === 'ventricular_aneurysm';
  const isOldQInf = rId === 'old_q_inferior' || rId === 'ventricular_aneurysm_inferior';
  const isNonspecificFlat =
    rId === 'nonspecific_st_t' ||
    rId === 'hypothyroidism' ||
    rId === 'pericarditis_stage2' ||
    rId === 'nstemi_flat_t';
  const isPericarditisStage3 = rId === 'pericarditis_stage3';
  const isMyopericarditis = rId === 'myopericarditis';
  const isLvh =
    rId === 'lvh_strain' ||
    rId === 'hcm_septal' ||
    rId === 'lvh_extreme_voltage' ||
    rId === 'pompe_disease';
  const isWellens = rId === 'wellens_type_a';
  const isWellensB = rId === 'wellens_type_b';
  const isTakotsubo = rId === 'takotsubo';
  const isCerebralT = rId === 'cerebral_t_waves';
  const isAndersenTawil = rId === 'andersen_tawil';
  const isHypocalcemia = rId === 'hypocalcemia' || rId === 'hypocalcemia_severe';
  const isEarlyRepol =
    rId === 'early_repolarization' ||
    rId === 'haissaguerre_syndrome' ||
    rId === 'athlete_high_voltage';
  const isRvh = rId === 'rvh' || rId === 'rvh_extreme';
  const isEpsilon = rId === 'epsilon_waves';
  const isS1Q3T3 = rId === 's1q3t3';
  const isJuvenileT = rId === 'juvenile_t_wave' || rId === 'pediatric_sinus_baseline';

  const isStemiAnt =
    rId === 'stemi_anterior' ||
    rId === 'stemi_anterior_concave' ||
    rId === 'stemi_anterior_straight' ||
    rId === 'stemi_high_j_straight' ||
    rId === 'stemi_high_j_plateau' ||
    rId === 'stemi_high_j_concave' ||
    rId === 'stemi_high_j_convex' ||
    rId === 'stemi_anterior_minimal' ||
    rId === 'stemi_extensive_anterior' ||
    rId === 'stemi_anterolateral' ||
    rId === 'stemi_tombstone' ||
    rId === 'stemi_anteroseptal' ||
    rId === 'stemi_septal' ||
    rId === 'stemi_apical';

  let tWave = 0;

  const isHcmApical = rId === 'hcm_apical' || params.variantMod === 'hcm_apical';
  const isMyocarditis = params.variantMod === 'myocarditis';
  const isStemiResolving = params.variantMod === 'stemi_resolving';
  const isPseudonormT =
    rId === 'nstemi_t_pseudonormalization' || params.variantMod === 'pseudonorm_t';

  if (isPseudonormT) {
    const tWidth = Math.max(0.036, qtSec * 0.145);
    const symT = beatTJitter * respAmp * skewWave(localT, tPeakCenter, tWidth, tWidth * 0.85);
    tWave = Math.max(0.24, Math.abs(params.tWaveMv)) * symT;
    if (rId === 'nstemi_t_pseudonormalization') {
      acc.tWellensV23Mv += Math.max(0.28, Math.abs(params.tWaveMv) * 0.9) * symT;
    }
  } else if (isHcmApical) {
    const yamScale = rId === 'hcm_apical' ? 1.24 : 1.0;
    tWave = -0.30 * yamScale * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.044, 0.040);
    acc.tAnteriorInvMv += -0.82 * yamScale * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.046, 0.044);
    acc.tWellensV23Mv += -0.92 * yamScale * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.046, 0.044);
  } else if (isMyopericarditis) {
    tWave =
      beatTJitter *
      respAmp *
      (0.10 * gaussian(localT, tPeakCenter - 0.022, 0.020) -
        0.24 * skewWave(localT, tPeakCenter + 0.020, 0.034, 0.032));
    acc.tAnteriorInvMv += -0.20 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.018, 0.036, 0.034);
  } else if (isMyocarditis) {
    tWave = -0.09 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.040, 0.032);
    acc.tAnteriorInvMv += -0.15 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.040, 0.034);
  } else if (isPericarditisStage3) {
    tWave =
      Math.min(-0.18, params.tWaveMv) *
      beatTJitter *
      respAmp *
      skewWave(localT, tPeakCenter, 0.044, 0.044);
  } else if (isStemiResolving) {
    tWave = -0.18 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.01, 0.038, 0.038);
    acc.tAnteriorInvMv += -0.42 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.01, 0.038, 0.038);
  } else if (isHyperK) {
    const isPreSine =
      rId === 'hyperkalemia_pre_sinusoidal' ||
      (rId === 'hyperkalemia' && params.qrsDurationMs >= 175);
    const isSinoven =
      rId === 'hyperkalemia_sinoventricular' ||
      (rId === 'hyperkalemia' && params.qrsDurationMs >= 155 && params.qrsDurationMs < 175);
    if (isPreSine) {
      const tPeak = Math.min(1.16, Math.max(0.95, params.tWaveMv * 0.98)) * beatTJitter * respAmp;
      const sharpPeak = 0.72 * peakedTWave(localT, tPeakCenter, 0.032);
      const tentSkirt = 0.28 * skewWave(localT, tPeakCenter + 0.008, 0.056, 0.095);
      const diastolicTrough = -0.34 * params.amplitudeMv * beatTJitter * respAmp * gaussian(localT, tPeakCenter + 0.235, 0.115);
      tWave = tPeak * (sharpPeak + tentSkirt) + diastolicTrough;
    } else if (isSinoven) {
      const tPeak = Math.min(1.12, Math.max(0.88, params.tWaveMv * 1.00)) * beatTJitter * respAmp;
      tWave =
        tPeak *
        (0.78 * peakedTWave(localT, tPeakCenter, 0.029) +
          0.22 * skewWave(localT, tPeakCenter + 0.008, 0.044, 0.062));
    } else {
      const minFloor = rId === 'hyperkalemia' ? 0.75 : rId === 'hyperkalemia_moderate' ? 0.68 : 0.56;
      const tPeak = Math.min(1.25, Math.max(minFloor, params.tWaveMv * 1.12)) * beatTJitter * respAmp;
      tWave = tPeak * peakedTWave(localT, tPeakCenter, rId === 'hyperkalemia' ? 0.027 : 0.029);
    }
  } else if (isHyperMg) {
    const tPeak = Math.min(0.75, Math.max(0.38, params.tWaveMv * 1.05)) * beatTJitter * respAmp;
    tWave = tPeak * peakedTWave(localT, tPeakCenter, 0.033);
  } else if (isHyperacuteT) {
    const baseT = Math.min(0.32, Math.max(0.18, params.tWaveMv * 0.85)) * beatTJitter * respAmp;
    tWave = baseT * skewWave(localT, tPeakCenter - 0.012, 0.052, 0.046);
    const precScale = Math.max(0.65, params.tWaveMv / 0.80) * beatTJitter * respAmp;
    acc.tHyperacutePrecMv += 0.96 * precScale * skewWave(localT, tPeakCenter - 0.018, 0.058, 0.050);
    acc.stAnteriorMv +=
      0.16 *
      respAmp *
      smoothstep(jPoint - 0.010, jPoint + 0.014, localT) *
      skewWave(localT, jPoint + 0.050, 0.048, 0.058);
    acc.stReciprocalMv +=
      -0.08 *
      respAmp *
      smoothstep(jPoint - 0.014, jPoint + 0.016, localT) *
      skewWave(localT, tPeakCenter - 0.01, 0.048, 0.046);
  } else if (isStemiAnt) {
    const isStemiAltShape =
      params.variantMod === 'stemi_concave' ||
      params.variantMod === 'stemi_straight' ||
      params.variantMod === 'stemi_high_j_concave' ||
      params.variantMod === 'stemi_high_j_straight' ||
      params.variantMod === 'stemi_minimal';
    if (isStemiAltShape) {
      const tScale =
        params.variantMod === 'stemi_minimal'
          ? 0.64
          : params.variantMod === 'stemi_straight' || params.variantMod === 'stemi_high_j_straight'
          ? 0.56
          : 0.92;
      const tCenter =
        params.variantMod === 'stemi_straight' || params.variantMod === 'stemi_high_j_straight'
          ? tPeakCenter + 0.008
          : tPeakCenter;
      tWave =
        tScale *
        params.tWaveMv *
        beatTJitter *
        respAmp *
        skewWave(localT, tCenter, 0.036, 0.028);
    } else {
      tWave =
        0.42 *
        params.tWaveMv *
        beatTJitter *
        respAmp *
        skewWave(localT, tPeakCenter - 0.026, 0.058, 0.052);
    }
  } else if (isPrinzmetal) {
    const tPeak = Math.max(0.58, params.tWaveMv) * beatTJitter * respAmp;
    tWave = tPeak * skewWave(localT, tPeakCenter - 0.016, 0.048, 0.044);
  } else if (isCardiacMemory) {
    // Chatterjee cardiac memory: positive T in aVL/I paired with deep negative T in V2-V4 & II/III/aVF
    const wave = beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.044, 0.040);
    tWave = -0.26 * wave;
    acc.tAnteriorInvMv += -0.62 * wave;
    acc.cardiacMemoryTLeadIMv += 0.05 * wave;
  } else if (isReperfusionT) {
    tWave = -0.34 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.038, 0.038);
    acc.tAnteriorInvMv += -0.38 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.036, 0.036);
  } else if (isSubacuteQs) {
    tWave = -0.20 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.016, 0.042, 0.036);
    acc.tAnteriorInvMv += -0.46 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.016, 0.042, 0.036);
  } else if (isAneurysm) {
    tWave = 0.08 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.016, 0.044, 0.034);
    acc.tAnteriorInvMv += -0.22 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.014, 0.040, 0.036);
  } else if (isLvh) {
    const strainMult =
      rId === 'lvh_extreme_voltage' || rId === 'pompe_disease' ? 1.38 : 1.0;
    const tLeft = Math.max(0.038, qtSec * 0.17);
    const tRight = Math.max(0.026, qtSec * 0.11);
    tWave = -0.18 * strainMult * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
    acc.stStrainLatMv +=
      -0.17 *
        strainMult *
        smoothstep(jPoint - 0.015, jPoint + 0.02, localT) *
        (1 - smoothstep(tPeakCenter, tPeakCenter + 0.06, localT)) -
      0.36 * strainMult * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.058, 0.032);
  } else if (isWellens) {
    const tLeft = Math.max(0.036, qtSec * 0.18);
    const tRight = Math.max(0.025, qtSec * 0.115);
    tWave = 0.18 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
    acc.tWellensV23Mv +=
      beatTJitter *
      respAmp *
      (0.24 * gaussian(localT, tPeakCenter - 0.036, 0.022) -
        0.48 * skewWave(localT, tPeakCenter + 0.028, 0.026, 0.030));
  } else if (isWellensB) {
    tWave = 0.14 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.040, 0.028);
    acc.tWellensV23Mv +=
      -0.62 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.044, 0.044);
    acc.tAnteriorInvMv +=
      -0.25 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.044, 0.044);
  } else if (isTakotsubo) {
    tWave = -0.22 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.048, 0.042);
    acc.tAnteriorInvMv +=
      -0.64 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.052, 0.044);
  } else if (isCerebralT) {
    const tLeft = Math.max(0.064, qtSec * 0.24);
    const tRight = Math.max(0.040, qtSec * 0.15);
    tWave = -0.46 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.016, tLeft, tRight);
    acc.tAnteriorInvMv +=
      -0.84 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.016, tLeft * 1.06, tRight * 1.04);
    acc.uWaveVal += 0.11 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.155, 0.040, 0.048);
  } else if (rId === 'bifid_notched_t_wave') {
    const tAmp = params.tWaveMv * beatTJitter * respAmp;
    tWave =
      tAmp *
      (0.88 * skewWave(localT, tPeakCenter - 0.028, 0.030, 0.024) +
        0.80 * skewWave(localT, tPeakCenter + 0.044, 0.028, 0.036));
  } else {
    const tLeft = isHypocalcemia
      ? 0.032
      : isNonspecificFlat
      ? Math.max(0.052, qtSec * 0.15)
      : isHypokalemiaFlat || isHypokalemiaFlatNoU
      ? Math.max(0.046, qtSec * 0.13)
      : isHypokalemiaInverted
      ? Math.max(0.036, qtSec * 0.10)
      : isHypokalemia
      ? Math.max(0.030, qtSec * 0.085)
      : isHypomagnesemia
      ? Math.max(0.038, qtSec * 0.12)
      : isEarlyRepol
      ? Math.max(0.036, qtSec * 0.16)
      : Math.max(0.040, qtSec * 0.21);
    const tRight = isHypocalcemia
      ? 0.022
      : isNonspecificFlat
      ? Math.max(0.038, qtSec * 0.11)
      : isHypokalemiaFlat || isHypokalemiaFlatNoU
      ? Math.max(0.034, qtSec * 0.095)
      : isHypokalemiaInverted
      ? Math.max(0.024, qtSec * 0.068)
      : isHypokalemia
      ? Math.max(0.020, qtSec * 0.052)
      : isHypomagnesemia
      ? Math.max(0.024, qtSec * 0.07)
      : Math.max(0.024, qtSec * 0.11);
    const tAmp = params.tWaveMv * beatTJitter * respAmp;
    tWave = tAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
    if (isOldQInf) {
      acc.t3InvExtraMv += -0.14 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.042, 0.034);
    } else if (rId === 'pregnancy_physiological_ecg') {
      acc.t3InvExtraMv += -0.15 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.040, 0.030);
    } else if (rId === 'obesity_horizontal_axis') {
      acc.t3InvExtraMv += -0.10 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.040, 0.030);
    }
    if (rId === 'isolated_t_inversion_diii_avl') {
      const tShape =
        beatTJitter *
        respAmp *
        skewWave(localT, tPeakCenter, Math.max(0.038, qtSec * 0.20), Math.max(0.026, qtSec * 0.12));
      if (params.axisDegrees > 15) {
        acc.tIsoLeadIMv += 0.24 * tShape;
        acc.tIsoLeadIIMv += -0.02 * tShape;
      } else {
        acc.tIsoLeadIMv += -0.18 * tShape;
        acc.tIsoLeadIIMv += 0.08 * tShape;
      }
    }
  }

  if (isJuvenileT) {
    const tInvLeft = Math.max(0.042, qtSec * 0.22);
    const tInvRight = Math.max(0.022, qtSec * 0.10);
    const asymWave = beatTJitter * respAmp * skewWave(localT, tPeakCenter, tInvLeft, tInvRight);
    acc.tAnteriorInvMv += -0.22 * asymWave;
    acc.tWellensV23Mv += -0.32 * asymWave;
  } else if (isRvh || isEpsilon || isS1Q3T3) {
    const tInvLeft = Math.max(0.040, qtSec * 0.20);
    const tInvRight = Math.max(0.024, qtSec * 0.12);
    const rvhStrainMult = rId === 'rvh_extreme' ? -0.52 : -0.34;
    acc.tAnteriorInvMv +=
      rvhStrainMult *
      beatTJitter *
      respAmp *
      skewWave(localT, tPeakCenter, tInvLeft, tInvRight);
    if (isS1Q3T3) {
      acc.t3InvExtraMv +=
        -0.28 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tInvLeft, tInvRight);
    }
  }

  if (isHypoK || isAndersenTawil) {
    const uCenter =
      tPeakCenter +
      (isHypokalemiaSevere
        ? 0.132
        : isHypokalemiaInverted
        ? 0.136
        : isAndersenTawil
        ? 0.132
        : isHypomagnesemia
        ? 0.124
        : 0.142);
    acc.uWaveVal +=
      (isHypokalemiaSevere
        ? 0.39
        : isAndersenTawil
        ? 0.27
        : isHypokalemiaInverted
        ? 0.24
        : isHypokalemiaFlat
        ? 0.085
        : isHypomagnesemia
        ? 0.13
        : 0.21) *
      beatTJitter *
      respAmp *
      skewWave(localT, uCenter, 0.044, 0.054);
  }

  return tWave;
}
