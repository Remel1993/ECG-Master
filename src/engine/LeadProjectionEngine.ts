import { LeadName } from '../types/ecg';
import { DipoleSample } from './waveformTypes';

/**
 * LeadProjectionEngine
 * -----------------------------------------------------------------
 * Projects cardiac 3D dipole & regional ST/T vectors across all 12 leads:
 * - Exact Einthoven identity (II = I + III)
 * - Exact Goldberger augmented limb leads (aVR, aVL, aVF, sum = 0)
 * - Anatomical horizontal-plane precordial progression (V1 -> V6)
 * - Situs inversus dextrocardia precordial mirror & LA/RA limb reversal
 * - Concordant ventricular tachycardia projection vs LBBB vs RVH
 */

export const PRECORDIAL_INDEX: Partial<Record<LeadName, number>> = {
  V1: 0,
  V2: 1,
  V3: 2,
  V4: 3,
  V5: 4,
  V6: 5,
  V3R: 0,
  V4R: 1,
  V5R: 2,
  V6R: 3,
  V7: 4,
  V8: 5,
  V9: 5,
};

export function projectToLead(lead: LeadName, d: DipoleSample): number {
  const {
    leadI,
    leadII,
    pWaveVal,
    pWaveV1Val,
    prSegShiftMv,
    prAtrialInfMv,
    qrsTotal,
    rVal,
    sVal,
    qVal,
    antR,
    postS,
    stTVal,
    uWaveVal,
    spikeVal,
    precordialBias,
    rbbbV1ExtraMv,
    rbbbLatSExtraMv,
    stAnteriorMv,
    stSeptalV123Mv,
    stLateralMv,
    stHighLatV2Mv,
    stPrecordialLatMv,
    stApicalMv,
    stInferiorRecipV12Mv,
    stAslangerV1Mv,
    stPericarditisMv,
    stBrugadaV1Mv,
    stStrainLatMv,
    stDiscordantV1Mv,
    stPosteriorMirrorMv,
    stPosteriorDirectMv,
    qPosteriorMv,
    stDeWinterMv,
    stRvV1Mv,
    tAnteriorInvMv,
    tWellensV23Mv,
    tHyperacutePrecMv,
    osbornJMv,
    normalJTakeoffMv,
    rvhLatSMv,
    epsilonNotchMv,
    precordialNoise,
    precordialRotationBias,
    isChaoticOrFlat,
    isConcordantVentricular,
    isLbbbPrecordial,
    isPosteriorMirror,
    isRvh,
    isOldQ,
    isOldQLateral,
    isPoorRProg,
    isCopd,
    isDextrocardia,
    isKatzWachtel,
    isEarlyPrecTrans,
    isPrecordialV2V4Swap,
    isPrecordialV1V2Swap,
    isClockwiseRot,
  } = d;

  // Frontal limb leads (exact Einthoven & Goldberger laws)
  switch (lead) {
    case 'I':
      return leadI;
    case 'II':
      return leadII;
    case 'III':
      return leadII - leadI;
    case 'aVR':
      return -(leadI + leadII) / 2;
    case 'aVL':
      return leadI - leadII / 2;
    case 'aVF':
      return leadII - leadI / 2;
    default:
      break;
  }

  type StandardPrecordialLead = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6';
  const pNoise = precordialNoise[PRECORDIAL_INDEX[lead] ?? 0];

  // Right-sided chest leads (V3R - V6R)
  if (lead === 'V3R' || lead === 'V4R' || lead === 'V5R' || lead === 'V6R') {
    if (isDextrocardia) {
      // In true dextrocardia, right-sided leads mirror normal left precordial R progression
      const dexMap: Record<'V3R' | 'V4R' | 'V5R' | 'V6R', StandardPrecordialLead> = {
        V3R: 'V3',
        V4R: 'V4',
        V5R: 'V5',
        V6R: 'V6',
      };
      return projectToLead(dexMap[lead], { ...d, isDextrocardia: false });
    }

    if (isChaoticOrFlat) {
      const rightChaoticScale = lead === 'V3R' ? -0.62 : lead === 'V4R' ? -0.52 : lead === 'V5R' ? -0.42 : -0.34;
      return rightChaoticScale * leadII + precordialBias * 0.65 + pNoise * 0.45;
    }

    if (isConcordantVentricular) {
      const vcScale = lead === 'V3R' ? 0.56 : lead === 'V4R' ? 0.46 : lead === 'V5R' ? 0.36 : 0.28;
      return vcScale * qrsTotal + vcScale * 0.92 * stTVal + precordialBias * 0.65 + pNoise;
    }

    const rScale = lead === 'V3R' ? 0.17 : lead === 'V4R' ? 0.13 : lead === 'V5R' ? 0.10 : 0.08;
    const sScale = lead === 'V3R' ? 0.78 : lead === 'V4R' ? 0.64 : lead === 'V5R' ? 0.50 : 0.40;
    const rbbbRightScale = lead === 'V3R' ? 0.62 : lead === 'V4R' ? 0.40 : lead === 'V5R' ? 0.24 : 0.15;
    const rvStGain = lead === 'V3R' ? 0.92 : lead === 'V4R' ? 1.18 : lead === 'V5R' ? 0.92 : 0.72;
    const pScale = lead === 'V3R' ? 0.28 : lead === 'V4R' ? -0.05 : lead === 'V5R' ? -0.14 : -0.18;
    const tScale = lead === 'V3R' ? 0.08 : lead === 'V4R' ? 0.04 : -0.04;
    const rvhBoost = isRvh ? (lead === 'V3R' ? 1.45 : lead === 'V4R' ? 1.35 : 1.15) : 1.0;

    return (
      pWaveV1Val * pScale -
      0.18 * prSegShiftMv -
      0.55 * prAtrialInfMv +
      (rbbbV1ExtraMv !== 0
        ? rbbbV1ExtraMv * rbbbRightScale + 0.10 * postS
        : rScale * rvhBoost * antR + sScale * postS) +
      (stDiscordantV1Mv !== 0
        ? stDiscordantV1Mv * rbbbRightScale
        : stBrugadaV1Mv !== 0
        ? stBrugadaV1Mv * (lead === 'V3R' ? 0.42 : 0.22)
        : stPosteriorMirrorMv !== 0
        ? stPosteriorMirrorMv * 0.25
        : tAnteriorInvMv !== 0
        ? tAnteriorInvMv * 0.35
        : tScale * stTVal) +
      epsilonNotchMv * rbbbRightScale +
      0.22 * uWaveVal +
      0.58 * spikeVal +
      precordialBias * 0.72 +
      stRvV1Mv * rvStGain +
      stAslangerV1Mv * 0.60 +
      stPericarditisMv * 0.45 +
      osbornJMv * 0.18 -
      stStrainLatMv * 0.20 +
      pNoise
    );
  }

  // Posterior chest leads (V7 - V9)
  if (lead === 'V7' || lead === 'V8' || lead === 'V9') {
    if (isChaoticOrFlat) {
      const kI = lead === 'V7' ? 0.70 : lead === 'V8' ? 0.56 : 0.44;
      const kII = lead === 'V7' ? 0.22 : lead === 'V8' ? 0.26 : 0.28;
      return kI * leadI + kII * leadII + pNoise * 0.45;
    }

    if (isConcordantVentricular) {
      const vcScale = lead === 'V7' ? 0.70 : lead === 'V8' ? 0.58 : 0.46;
      return vcScale * qrsTotal + vcScale * 0.92 * stTVal - precordialBias * 0.40 + pNoise;
    }

    const pAmp = lead === 'V7' ? 0.62 : lead === 'V8' ? 0.48 : 0.36;
    const rAmp = lead === 'V7' ? 0.74 : lead === 'V8' ? 0.58 : 0.45;
    const sAmp = lead === 'V7' ? 0.16 : lead === 'V8' ? 0.12 : 0.09;
    const postGain = lead === 'V7' ? 0.96 : lead === 'V8' ? 1.12 : 1.02;
    const latGain = lead === 'V7' ? 0.74 : lead === 'V8' ? 0.46 : 0.26;
    const qBase = (isOldQLateral ? 1.15 : 0.75) * qVal + qPosteriorMv * postGain;

    return (
      pAmp * pWaveVal +
      0.70 * prSegShiftMv +
      0.72 * prAtrialInfMv +
      qBase +
      (rvhLatSMv !== 0 ? 0.44 * rVal : isCopd ? 0.42 * rVal : rAmp * rVal) +
      sAmp * sVal +
      rvhLatSMv * (lead === 'V7' ? 0.75 : 0.48) +
      rbbbLatSExtraMv * (lead === 'V7' ? 0.68 : 0.45) +
      (lead === 'V7' ? 0.66 : lead === 'V8' ? 0.54 : 0.42) * stTVal +
      0.45 * uWaveVal +
      0.62 * spikeVal -
      precordialBias * 0.35 +
      stPosteriorDirectMv * postGain +
      stPrecordialLatMv * latGain +
      stLateralMv * latGain +
      stApicalMv * (lead === 'V7' ? 0.52 : 0.25) +
      stPericarditisMv * (lead === 'V7' ? 0.72 : lead === 'V8' ? 0.58 : 0.46) +
      stStrainLatMv * latGain +
      osbornJMv * (lead === 'V7' ? 0.62 : 0.45) +
      pNoise
    );
  }

  let targetLead: StandardPrecordialLead = lead;
  if (isDextrocardia) {
    const mirrorMap: Record<StandardPrecordialLead, StandardPrecordialLead> = {
      V1: 'V5',
      V2: 'V4',
      V3: 'V3',
      V4: 'V2',
      V5: 'V1',
      V6: 'V1',
    };
    targetLead = mirrorMap[lead];
  } else if (isPrecordialV2V4Swap) {
    if (lead === 'V2') targetLead = 'V4';
    else if (lead === 'V4') targetLead = 'V2';
  } else if (isPrecordialV1V2Swap) {
    if (lead === 'V1') targetLead = 'V2';
    else if (lead === 'V2') targetLead = 'V1';
  }

  if (isChaoticOrFlat) {
    switch (targetLead) {
      case 'V1':
        return -0.7 * leadII + precordialBias + pNoise * 0.45;
      case 'V2':
        return -0.5 * leadII + 0.35 * leadI + precordialBias * 0.7 + pNoise * 0.45;
      case 'V3':
        return 0.45 * leadI + 0.55 * leadII + precordialBias * 0.3 + pNoise * 0.45;
      case 'V4':
        return 0.75 * leadI + 0.50 * leadII + pNoise * 0.45;
      case 'V5':
        return 0.90 * leadI + 0.35 * leadII + pNoise * 0.45;
      case 'V6':
        return 0.85 * leadI + 0.20 * leadII + pNoise * 0.45;
    }
  }

  if (isConcordantVentricular) {
    switch (targetLead) {
      case 'V1':
        return 0.65 * qrsTotal + 0.65 * stTVal + precordialBias + precordialNoise[0];
      case 'V2':
        return 0.82 * qrsTotal + 0.80 * stTVal + precordialBias * 0.7 + precordialNoise[1];
      case 'V3':
        return 0.96 * qrsTotal + 0.92 * stTVal + precordialBias * 0.35 + precordialNoise[2];
      case 'V4':
        return 1.05 * qrsTotal + 0.98 * stTVal - precordialBias * 0.15 + precordialNoise[3];
      case 'V5':
        return 0.95 * qrsTotal + 0.88 * stTVal - precordialBias * 0.45 + precordialNoise[4];
      case 'V6':
        return 0.82 * qrsTotal + 0.78 * stTVal - precordialBias * 0.6 + precordialNoise[5];
    }
  }

  switch (targetLead) {
    case 'V1':
      return (
        pWaveV1Val -
        0.15 * prSegShiftMv -
        0.70 * prAtrialInfMv +
        (rbbbV1ExtraMv !== 0
          ? rbbbV1ExtraMv
          : isRvh
          ? 0.28 * antR + 0.86 * postS
          : isEarlyPrecTrans
          ? 0.42 * antR + 0.58 * postS
          : 0.20 * antR + 0.86 * postS) +
        (stDiscordantV1Mv !== 0
          ? stDiscordantV1Mv
          : stBrugadaV1Mv !== 0
          ? stBrugadaV1Mv
          : stPosteriorMirrorMv !== 0
          ? stPosteriorMirrorMv * 0.85
          : tAnteriorInvMv !== 0
          ? tAnteriorInvMv * 0.95
          : 0.12 * stTVal) +
        epsilonNotchMv +
        0.35 * uWaveVal +
        0.70 * spikeVal +
        precordialBias +
        stAnteriorMv * 0.52 +
        stSeptalV123Mv * 0.95 +
        stApicalMv * 0.06 +
        stHighLatV2Mv * 0.10 +
        stInferiorRecipV12Mv * 0.75 +
        stAslangerV1Mv +
        stRvV1Mv +
        tHyperacutePrecMv * 0.12 +
        osbornJMv * 0.2 -
        stStrainLatMv * 0.35 +
        pNoise
      );
    case 'V2':
      return (
        0.48 * pWaveVal +
        0.45 * prSegShiftMv -
        0.35 * prAtrialInfMv +
        (rbbbV1ExtraMv !== 0
          ? rbbbV1ExtraMv * 0.68 + 0.22 * rVal
          : isKatzWachtel
          ? 0.46 * antR + 0.92 * postS
          : isRvh
          ? 0.24 * antR + 2.2 * postS
          : isEarlyPrecTrans
          ? 1.15 * antR + 0.34 * postS
          : isClockwiseRot
          ? 0.30 * antR + 1.05 * postS
          : 0.42 * antR + 0.98 * postS) +
        normalJTakeoffMv * 1.15 +
        (stDiscordantV1Mv !== 0
          ? stDiscordantV1Mv * 0.88
          : stBrugadaV1Mv !== 0
          ? stBrugadaV1Mv * 0.92
          : stPosteriorMirrorMv !== 0
          ? stPosteriorMirrorMv
          : tWellensV23Mv !== 0
          ? tWellensV23Mv
          : stDeWinterMv !== 0
          ? stDeWinterMv * 0.95
          : tAnteriorInvMv !== 0
          ? tAnteriorInvMv * 0.90
          : 0.96 * stTVal) +
        epsilonNotchMv * 0.72 +
        1.05 * uWaveVal +
        0.85 * spikeVal +
        precordialBias * 0.65 +
        stAnteriorMv * 1.16 +
        stSeptalV123Mv * 1.18 +
        stApicalMv * 0.26 +
        stHighLatV2Mv * 0.68 +
        stInferiorRecipV12Mv -
        stAslangerV1Mv * 0.25 -
        stRvV1Mv * 0.10 +
        tHyperacutePrecMv * 0.28 +
        osbornJMv * 0.45 +
        stPericarditisMv * 0.85 -
        stStrainLatMv * 0.25 +
        pNoise
      );
    case 'V3':
      return (
        0.60 * pWaveVal +
        0.75 * prSegShiftMv +
        (isLbbbPrecordial
          ? 0.20 * antR + 0.82 * postS
          : isKatzWachtel
          ? 0.58 * antR + 0.80 * postS
          : isPosteriorMirror
          ? 0.36 * antR + 0.70 * postS
          : isOldQ
          ? 0.20 * antR + 1.55 * qVal + 0.65 * rVal + 1.15 * sVal
          : isPoorRProg || isCopd
          ? 0.16 * rVal + 2.55 * sVal
          : isClockwiseRot
          ? 0.36 * rVal + 2.60 * sVal
          : isEarlyPrecTrans
          ? 1.24 * rVal + 0.28 * sVal
          : (0.72 + precordialRotationBias * 0.9) * rVal +
            (2.55 - precordialRotationBias * 1.4) * sVal) +
        normalJTakeoffMv * 1.0 +
        (stDiscordantV1Mv > 0
          ? stDiscordantV1Mv * 0.62 + 0.15 * stTVal
          : stPosteriorMirrorMv !== 0
          ? stPosteriorMirrorMv * 0.78
          : tWellensV23Mv !== 0
          ? tWellensV23Mv * 0.92
          : stDeWinterMv !== 0
          ? stDeWinterMv * 1.05
          : tAnteriorInvMv !== 0
          ? tAnteriorInvMv * 0.75
          : 1.08 * stTVal) +
        epsilonNotchMv * 0.38 +
        1.15 * uWaveVal +
        0.90 * spikeVal +
        precordialBias * 0.20 +
        stAnteriorMv * 1.12 +
        stSeptalV123Mv * 0.88 +
        stApicalMv * 0.78 +
        stHighLatV2Mv * 0.16 +
        tHyperacutePrecMv * 0.95 +
        osbornJMv * 0.75 +
        stPericarditisMv * 0.95 +
        stStrainLatMv * 0.25 +
        pNoise
      );
    case 'V4':
      return (
        0.72 * pWaveVal +
        0.90 * prSegShiftMv +
        (isLbbbPrecordial
          ? 0.48 * rVal + 0.62 * postS
          : isKatzWachtel
          ? 0.62 * antR + 0.62 * postS
          : isPoorRProg || isCopd
          ? 0.24 * qVal + 0.36 * rVal + 1.72 * sVal
          : isClockwiseRot
          ? 0.24 * qVal + 0.56 * rVal + 2.15 * sVal
          : (isOldQ ? 0.95 : isOldQLateral ? 0.25 : 0.48) * qVal +
            (1.14 + precordialRotationBias * 0.45) * rVal +
            (1.05 - precordialRotationBias * 0.9) * sVal) +
        normalJTakeoffMv * 0.55 +
        (isLbbbPrecordial
          ? 0.35 * stTVal + 0.24 * stDiscordantV1Mv
          : stDeWinterMv !== 0
          ? stDeWinterMv * 0.85
          : 1.04 * stTVal) +
        1.0 * uWaveVal +
        0.90 * spikeVal -
        precordialBias * 0.25 +
        stAnteriorMv * 0.85 +
        stSeptalV123Mv * 0.14 +
        stApicalMv * 1.10 +
        stPrecordialLatMv * 0.34 +
        tHyperacutePrecMv * 1.05 +
        tAnteriorInvMv * 0.52 +
        osbornJMv * 1.0 +
        stPericarditisMv * 1.05 +
        stStrainLatMv * 0.68 +
        pNoise
      );
    case 'V5':
      return (
        0.82 * pWaveVal +
        0.95 * prSegShiftMv +
        0.88 * prAtrialInfMv +
        (isOldQLateral ? 1.55 * qVal : 0.95 * qVal) +
        (rvhLatSMv !== 0
          ? 0.62 * rVal
          : isCopd
          ? 0.56 * rVal
          : isPoorRProg
          ? 0.92 * rVal
          : isClockwiseRot
          ? 0.96 * rVal
          : 1.10 * rVal) +
        (isCopd ? 1.25 * sVal : isClockwiseRot ? 0.92 * sVal : 0.42 * sVal) +
        rvhLatSMv * 0.95 +
        rbbbLatSExtraMv * 0.92 +
        0.92 * stTVal +
        0.75 * uWaveVal +
        0.85 * spikeVal -
        precordialBias * 0.40 +
        stAnteriorMv * 0.30 +
        stApicalMv * 1.04 +
        stLateralMv * 0.95 +
        stHighLatV2Mv * 0.14 +
        stPrecordialLatMv * 0.98 +
        tHyperacutePrecMv * 0.54 +
        tAnteriorInvMv * 0.34 +
        osbornJMv * 0.95 +
        stPericarditisMv * 1.0 +
        stStrainLatMv * 1.0 +
        pNoise
      );
    case 'V6':
      return (
        0.78 * pWaveVal +
        0.90 * prSegShiftMv +
        0.95 * prAtrialInfMv +
        (isOldQLateral ? 1.48 * qVal : 0.90 * qVal) +
        (rvhLatSMv !== 0 ? 0.52 * rVal : isCopd ? 0.48 * rVal : 0.92 * rVal) +
        (isCopd ? 0.95 * sVal : 0.20 * sVal) +
        rvhLatSMv * 1.02 +
        rbbbLatSExtraMv * 0.88 +
        0.82 * stTVal +
        0.60 * uWaveVal +
        0.75 * spikeVal -
        precordialBias * 0.45 +
        stApicalMv * 0.88 +
        stLateralMv * 1.0 +
        stHighLatV2Mv * 0.14 +
        stPrecordialLatMv * 1.05 +
        tHyperacutePrecMv * 0.24 +
        tAnteriorInvMv * 0.28 +
        osbornJMv * 0.80 +
        stPericarditisMv * 0.95 +
        stStrainLatMv * 1.05 +
        pNoise
      );
  }
}
