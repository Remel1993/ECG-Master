import { EcgParameters } from '../types/ecg';
import { hashNoise } from './RhythmVariabilityEngine';
import { crispQrsDeflection, gaussian, skewWave } from './waveKernels';
import { BeatContribution, BeatEvent } from './waveformTypes';

/**
 * QRSGenerator
 * -----------------------------------------------------------------
 * Synthesizes ventricular depolarization (Q, R, S, Delta, rSR', QS, Spikes):
 * - Ventricular polymorphic / Torsades twisting spindles
 * - Monomorphic, bidirectional, polymorphic PVC (multifocal), ventricular escape, RIVA, idioventricular
 * - Bundle branch blocks (RBBB, IRBBB, Bifascicular, Trifascicular, LBBB, Sgarbossa)
 * - CRT biventricular vs RV pacing capture complexes
 * - IVCD, WPW delta pre-excitation, Old Q / Subacute QS, RVH, LVH, Brugada r', S1Q3T3, PEA
 */

export interface QrsSynthesisResult {
  handledFullBeat: boolean;
}

export function synthesizeBeatQrs(
  localT: number,
  beat: BeatEvent,
  params: EcgParameters,
  qrsCenter: number,
  qrsWidthSec: number,
  halfQrs: number,
  ampScale: number,
  beatTJitter: number,
  beatTShift: number,
  acc: BeatContribution
): QrsSynthesisResult {
  const rId = params.rhythmId;

  if (
    beat.pacemakerSpike &&
    !beat.isPvc &&
    (rId === 'pacemaker' ||
      rId === 'pacemaker_ddd' ||
      rId === 'pacemaker_crt' ||
      rId === 'pacemaker_pmt' ||
      rId === 'pacemaker_runaway' ||
      rId === 'pacemaker_fusion' ||
      rId === 'pacemaker_failure_capture' ||
      rId === 'pacemaker_oversensing')
  ) {
    const spikeOffset =
      rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'pseudofusion'
        ? halfQrs * 0.42
        : rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'fusion'
        ? halfQrs * 0.82
        : halfQrs * 0.96;
    acc.spikeVal += 0.78 * gaussian(localT, qrsCenter - spikeOffset, 0.0022);
  }

  if (beat.isDroppedQrs) {
    return { handledFullBeat: true };
  }

  // Polymorphic VT / Torsades de Pointes: waxing-waning spindles + irregular chaotic twisting
  if (rId === 'vt_poly' || rId === 'torsades') {
    acc.isVentricularBeat = true;
    const hMorph = hashNoise(beat.index * 59 + 17);
    const hShift = hashNoise(beat.index * 91 + 29);
    const midBeat = beat.durationSec * (0.34 + 0.06 * hShift);
    const w = Math.max(0.021, Math.min(0.036, qrsWidthSec * 0.21)) * (1 + 0.16 * hMorph);

    let polarity = 1;
    let envelope = 1;
    let axisTwist = 0;

    if (rId === 'torsades') {
      const twistPhase =
        2 * Math.PI * 0.21 * beat.startTimeSec +
        0.45 * Math.sin(2 * Math.PI * 0.09 * beat.startTimeSec);
      const cosTwist = Math.cos(twistPhase);
      const sinTwist = Math.sin(twistPhase);
      polarity = cosTwist;
      envelope =
        (0.28 + 0.72 * Math.sqrt(0.05 + 0.95 * sinTwist * sinTwist)) *
        ampScale *
        (0.88 + 0.20 * hMorph);
      axisTwist = sinTwist;
    } else {
      const h1 = hashNoise(beat.index * 41 + 7);
      const h2 = hashNoise(beat.index * 73 + 13);
      polarity = h1 >= 0 ? 0.45 + 0.55 * Math.abs(h1) : -(0.45 + 0.55 * Math.abs(h1));
      envelope = (0.62 + 0.38 * h2) * ampScale;
      axisTwist = h2;
    }

    const rMain =
      1.18 *
      envelope *
      polarity *
      crispQrsDeflection(localT, midBeat, w * 0.85, w * 1.15);
    const shoulder =
      0.46 *
      envelope *
      polarity *
      gaussian(localT, midBeat + w * (1.15 + 0.28 * hShift), w * 0.88);
    const qPre = -0.28 * envelope * polarity * gaussian(localT, midBeat - w * 1.05, w * 0.58);
    const discT =
      -0.36 *
      envelope *
      polarity *
      skewWave(localT, midBeat + beat.durationSec * 0.44 + beatTShift, 0.040, 0.032);

    acc.qVal += qPre;
    acc.rVal += rMain + shoulder;
    acc.antR += 0.55 * (rMain + shoulder);
    acc.postS += -0.65 * (rMain + shoulder);
    acc.stTVal += discT;
    acc.precordialBias += 0.38 * axisTwist * (rMain + shoulder);
    return { handledFullBeat: true };
  }

  // Monomorphic VT, Bidirectional VT, PVC (Unifocal & Polymorphic), Idioventricular, Ventricular Escape, RIVA, Agonal, AVB3 wide escape
  if (
    beat.isPvc ||
    rId === 'vt_mono' ||
    rId === 'bidirectional_vt' ||
    rId === 'cpvt' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    rId === 'ventricular_escape' ||
    rId === 'riva' ||
    rId === 'agonal_rhythm' ||
    ((rId === 'avb_3' || rId === 'frederick_syndrome') && params.qrsDurationMs >= 120)
  ) {
    acc.isVentricularBeat = true;
    const focusIdx = beat.ectopicFocusIndex ?? 0;
    const focusWidthBoost = beat.isPvc && rId === 'pvc_polymorphic' ? [1.0, 1.16, 0.92][focusIdx] : 1.0;
    const w = Math.max(0.036, qrsWidthSec * 0.34 * focusWidthBoost);
    const slurShift =
      beat.isPvc && rId === 'pvc_polymorphic'
        ? [-0.14, 0.16, 0.04][focusIdx]
        : 0.09 * hashNoise(beat.index * 71 + 3);

    const biDir =
      rId === 'bidirectional_vt' || rId === 'cpvt'
        ? beat.index % 2 === 0
          ? 1
          : -1
        : beat.isPvc && rId === 'pvc_polymorphic'
        ? [1, -1.08, 0.82][focusIdx]
        : 1;

    acc.ventricularBeatPolarity = biDir;

    const rPrimary =
      1.02 * biDir * ampScale * crispQrsDeflection(localT, qrsCenter - w * 0.16, w * 0.52, w * 0.72);
    const rSlur =
      (beat.isPvc && rId === 'pvc_polymorphic' && focusIdx === 2 ? 0.85 : 0.66) *
      biDir *
      ampScale *
      skewWave(localT, qrsCenter + w * (0.64 + slurShift), w * 0.58, w * 0.76);
    const qLead =
      (rId === 'ventricular_escape' ? -0.32 : -0.22) *
      biDir *
      ampScale *
      gaussian(localT, qrsCenter - w * 0.86, w * 0.45);
    const rTotal = rPrimary + rSlur;

    acc.qVal += qLead;
    acc.rVal += rTotal;
    acc.antR += 0.42 * rTotal;
    acc.postS += -0.58 * rTotal;

    const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.24, beat.durationSec * 0.78));
    const tCenter = qrsCenter + qtSec * 0.58 + beatTShift;
    const tLeft = Math.max(0.048, qtSec * 0.22);
    const tRight = Math.max(0.036, qtSec * 0.15);
    const discPolarity = rId === 'avb_3' ? 0.30 : -0.46 * biDir;
    acc.stTVal += discPolarity * ampScale * beatTJitter * skewWave(localT, tCenter, tLeft, tRight);
    return { handledFullBeat: true };
  }

  // Antidromic AVRT (maximally preexcited wide QRS via accessory pathway + retrograde P' in PWaveGenerator)
  if (rId === 'avrt_antidromic') {
    const w = Math.max(0.142, qrsWidthSec);
    const hw = w * 0.5;
    const deltaUp = 0.62 * skewWave(localT, qrsCenter - hw * 0.36, hw * 0.44, hw * 0.26) * ampScale;
    const mainR =
      1.18 *
      crispQrsDeflection(localT, qrsCenter + hw * 0.10, Math.max(0.015, hw * 0.25), Math.max(0.018, hw * 0.30)) *
      ampScale;
    const termS = -0.26 * crispQrsDeflection(localT, qrsCenter + hw * 0.44, 0.013, 0.016) * ampScale;
    acc.rVal += deltaUp + mainR;
    acc.sVal += termS;
    acc.antR += 0.34 * (deltaUp + mainR);
    acc.postS += -0.88 * skewWave(localT, qrsCenter + hw * 0.05, hw * 0.26, hw * 0.32) * ampScale;

    const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.22, beat.durationSec * 0.80));
    const tCenter = qrsCenter + qtSec * 0.60 + beatTShift;
    acc.stTVal += -0.44 * ampScale * beatTJitter * skewWave(localT, tCenter, 0.052, 0.036);
    acc.stDiscordantV1Mv += 0.48 * ampScale * beatTJitter * skewWave(localT, tCenter - 0.01, 0.052, 0.036);
    return { handledFullBeat: true };
  }

  // Idiopathic LV Posterior/Anterior Fascicular VT: RBBB + LAFB/LPFB pattern + AV dissociation
  if (rId === 'vt_fascicular_verapamil' || rId === 'fascicular_vt_anterior') {
    const w = Math.max(0.128, qrsWidthSec);
    acc.qVal += -0.18 * crispQrsDeflection(localT, qrsCenter - w * 0.30, 0.012, 0.013) * ampScale;
    acc.rVal += 0.94 * crispQrsDeflection(localT, qrsCenter - w * 0.04, 0.019, 0.023) * ampScale;
    const slurredS = -0.52 * skewWave(localT, qrsCenter + w * 0.30, 0.017, 0.025) * ampScale;
    acc.sVal += slurredS * 0.55;
    acc.rbbbLatSExtraMv += slurredS;
    const initR = 0.28 * crispQrsDeflection(localT, qrsCenter - w * 0.28, 0.011, 0.012) * ampScale;
    const midDip = -0.32 * crispQrsDeflection(localT, qrsCenter - w * 0.03, 0.012, 0.013) * ampScale;
    const tallRPrime = 0.88 * skewWave(localT, qrsCenter + w * 0.28, 0.015, 0.023) * ampScale;
    acc.antR += 0.32 * crispQrsDeflection(localT, qrsCenter - w * 0.18, 0.012, 0.014) * ampScale;
    acc.postS += -0.44 * crispQrsDeflection(localT, qrsCenter + w * 0.04, 0.014, 0.016) * ampScale;
    acc.rbbbV1ExtraMv += initR + midDip + tallRPrime;

    const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.22, beat.durationSec * 0.80));
    const tCenter = qrsCenter + qtSec * 0.60 + beatTShift;
    acc.stTVal += -0.26 * ampScale * beatTJitter * skewWave(localT, tCenter, 0.048, 0.034);
    acc.stDiscordantV1Mv += -0.42 * beatTJitter * skewWave(localT, tCenter - 0.01, 0.048, 0.034);
    return { handledFullBeat: true };
  }

  // Right Bundle Branch Block, Incomplete RBBB (<120ms), Bifascicular, Trifascicular, Ebstein, Chagas, Ashman, Phase 3 & Aberrant PAC RBBB
  if (
    beat.isAshmanAberrant ||
    beat.isPhase3Aberrant ||
    beat.isPacAberrantRbbb ||
    rId === 'rbbb' ||
    rId === 'incomplete_rbbb' ||
    rId === 'bifascicular_block' ||
    rId === 'bifascicular_rbbb_lpfb' ||
    rId === 'trifascicular_block' ||
    rId === 'trifascicular_complete' ||
    rId === 'ebstein_anomaly' ||
    rId === 'chagas_cardiomyopathy'
  ) {
    const w =
      rId === 'incomplete_rbbb'
        ? Math.min(0.114, Math.max(0.095, qrsWidthSec))
        : Math.max(0.124, qrsWidthSec);
    const qScale = rId === 'rbbb' || rId === 'incomplete_rbbb' ? -0.07 : -0.14;
    acc.qVal += qScale * crispQrsDeflection(localT, qrsCenter - w * 0.24, 0.0085, 0.0095) * ampScale;
    acc.rVal += 0.96 * crispQrsDeflection(localT, qrsCenter - w * 0.08, 0.011, 0.013) * ampScale;
    const slurredS =
      (rId === 'incomplete_rbbb' ? -0.28 : -0.46) *
      skewWave(localT, qrsCenter + w * 0.26, 0.014, 0.022) *
      ampScale;
    acc.sVal += slurredS * 0.45;
    acc.rbbbLatSExtraMv += slurredS;

    const rPrimeScale = rId === 'incomplete_rbbb' ? 0.56 : 0.88;
    const initR = 0.28 * crispQrsDeflection(localT, qrsCenter - w * 0.24, 0.009, 0.010) * ampScale;
    const midDip = -0.32 * crispQrsDeflection(localT, qrsCenter - w * 0.03, 0.010, 0.011) * ampScale;
    const tallRPrime =
      rPrimeScale * skewWave(localT, qrsCenter + w * 0.24, 0.012, 0.019) * ampScale;
    acc.antR += 0.30 * crispQrsDeflection(localT, qrsCenter - w * 0.18, 0.010, 0.012) * ampScale;
    acc.postS += -0.45 * crispQrsDeflection(localT, qrsCenter + w * 0.02, 0.012, 0.014) * ampScale;
    acc.rbbbV1ExtraMv += initR + midDip + tallRPrime;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter - halfQrs * 0.45 + qtSec * 0.66 + beatTShift;
    acc.stTVal += params.tWaveMv * beatTJitter * skewWave(localT, tCenter, 0.056, 0.036);
    acc.stDiscordantV1Mv +=
      (rId === 'incomplete_rbbb' ? -0.24 : -0.44) *
      beatTJitter *
      skewWave(localT, tCenter - 0.01, 0.052, 0.034);
    return { handledFullBeat: true };
  }

  // Pacemaker / Parasystole Fusion hybrid beat synthesis
  if (
    (rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'fusion') ||
    beat.isFusionParasystole
  ) {
    const w = 0.118;
    const hw = w * 0.5;
    acc.qVal += -0.08 * gaussian(localT, qrsCenter - hw * 0.46, 0.011) * ampScale;
    acc.rVal +=
      (0.72 * crispQrsDeflection(localT, qrsCenter - hw * 0.12, 0.014, 0.018) +
        0.42 * skewWave(localT, qrsCenter + hw * 0.18, 0.016, 0.020)) *
      ampScale;
    acc.sVal += -0.34 * skewWave(localT, qrsCenter + hw * 0.36, 0.014, 0.020) * ampScale;
    acc.antR += 0.42 * crispQrsDeflection(localT, qrsCenter - hw * 0.25, 0.012, 0.015) * ampScale;
    acc.postS += -0.82 * skewWave(localT, qrsCenter + hw * 0.05, 0.016, 0.022) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.60 + beatTShift;
    acc.stTVal += 0.06 * beatTJitter * skewWave(localT, tCenter, 0.052, 0.036);
    acc.stDiscordantV1Mv += 0.28 * beatTJitter * skewWave(localT, tCenter - 0.01, 0.052, 0.036);
    return { handledFullBeat: true };
  }

  // Left Bundle Branch Block, Incomplete LBBB, Cabrera/Chapman LBBB, Sgarbossa AMI in LBBB, Rate-dependent LBBB, Phase 4 aberrancy, RVOT VT, Mahaim, & RV Pacemaker
  if (
    beat.isPhase4Aberrant ||
    beat.isRateDependentLbbb ||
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
    (rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'paced') ||
    rId === 'pacemaker_failure_capture' ||
    rId === 'pacemaker_oversensing'
  ) {
    const w =
      rId === 'lbbb_incomplete'
        ? Math.min(0.118, Math.max(0.106, qrsWidthSec))
        : Math.max(rId === 'mahaim_preexcitation' ? 0.122 : 0.138, qrsWidthSec);
    const notch1 = 0.80 * skewWave(localT, qrsCenter - w * 0.15, w * 0.14, w * 0.18);
    const notch2 = 0.82 * skewWave(localT, qrsCenter + w * 0.16, w * 0.16, w * 0.20);
    const chapmanDip =
      rId === 'cabrera_chapman_lbbb'
        ? -0.26 * gaussian(localT, qrsCenter - w * 0.22, w * 0.08)
        : 0;
    acc.rVal += (notch1 + notch2 + chapmanDip) * ampScale;
    if (rId === 'pacemaker_fusion' || beat.isPhase4Aberrant || beat.isRateDependentLbbb) {
      // Ensure V3 projects deep negative paced/aberrant S without requiring global isLbbbPrecordial flag
      acc.sVal += -0.68 * skewWave(localT, qrsCenter - w * 0.06, w * 0.14, w * 0.20) * ampScale;
    }
    acc.antR += 0.10 * (notch1 + notch2) * ampScale;
    const cabreraNotch =
      rId === 'cabrera_chapman_lbbb'
        ? 0.28 * gaussian(localT, qrsCenter + w * 0.18, w * 0.09)
        : 0;
    acc.postS +=
      (-1.12 * skewWave(localT, qrsCenter - w * 0.08, w * 0.15, w * 0.22) + cabreraNotch) *
      ampScale;
    acc.precordialBias += -0.24 * gaussian(localT, qrsCenter, w * 0.21) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.58 + beatTShift;
    if (rId === 'sgarbossa_lbbb') {
      const jLbbb = qrsCenter + w * 0.44;
      const inSgarb = (localT >= qrsCenter + w * 0.14 ? Math.min(1, (localT - (qrsCenter + w * 0.14)) / Math.max(0.01, jLbbb + 0.016 - (qrsCenter + w * 0.14))) : 0);
      const sCurve = inSgarb * inSgarb * (3 - 2 * inSgarb);
      const dome = skewWave(localT, jLbbb + 0.062, 0.056, 0.068);
      acc.stLateralMv += 0.28 * sCurve * dome;
      acc.stAnteriorMv += 0.38 * sCurve * dome;
      acc.stTVal += 0.24 * beatTJitter * skewWave(localT, tCenter, 0.058, 0.038);
      acc.stDiscordantV1Mv += 0.62 * beatTJitter * skewWave(localT, tCenter - 0.015, 0.062, 0.040);
    } else {
      acc.stTVal +=
        -0.28 * beatTJitter * skewWave(localT, tCenter, 0.064, 0.040) +
        params.stDeviationMv * gaussian(localT, qrsCenter + 0.095, 0.048);
      acc.stDiscordantV1Mv += 0.58 * beatTJitter * skewWave(localT, tCenter - 0.015, 0.066, 0.042);
    }
    return { handledFullBeat: true };
  }

  // Biventricular Resynchronization Pacemaker (CRT)
  if (rId === 'pacemaker_crt') {
    const w = Math.max(0.105, Math.min(0.125, qrsWidthSec));
    acc.qVal += -0.45 * crispQrsDeflection(localT, qrsCenter - w * 0.14, 0.012, 0.014) * ampScale;
    acc.rVal += 0.42 * crispQrsDeflection(localT, qrsCenter + w * 0.14, 0.013, 0.016) * ampScale;
    acc.sVal += -0.25 * gaussian(localT, qrsCenter + w * 0.30, 0.012) * ampScale;
    acc.antR += 2.35 * crispQrsDeflection(localT, qrsCenter - w * 0.06, 0.013, 0.016) * ampScale;
    acc.postS += -0.28 * crispQrsDeflection(localT, qrsCenter + w * 0.20, 0.012, 0.014) * ampScale;
    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.60 + beatTShift;
    acc.stTVal += 0.18 * beatTJitter * skewWave(localT, tCenter, 0.050, 0.034);
    acc.stDiscordantV1Mv += -0.22 * beatTJitter * skewWave(localT, tCenter, 0.048, 0.032);
    return { handledFullBeat: true };
  }

  // Nonspecific Intraventricular Conduction Delay (IVCD) & Electromechanical Dissociation (PEA)
  if (rId === 'ivcd' || rId === 'pea') {
    const isPea = rId === 'pea';
    const w = Math.max(isPea ? 0.118 : 0.125, qrsWidthSec);
    const peaScale = isPea ? 0.68 : 1.0;
    acc.qVal += -0.14 * peaScale * gaussian(localT, qrsCenter - w * 0.26, w * 0.14) * ampScale;
    acc.rVal +=
      (0.78 * crispQrsDeflection(localT, qrsCenter - w * 0.06, w * 0.13, w * 0.17) +
        0.48 * skewWave(localT, qrsCenter + w * 0.17, w * 0.15, w * 0.19)) *
      ampScale *
      peaScale;
    acc.sVal += -0.34 * peaScale * skewWave(localT, qrsCenter + w * 0.30, w * 0.12, w * 0.18) * ampScale;
    acc.antR += 0.65 * peaScale * gaussian(localT, qrsCenter - w * 0.18, w * 0.15) * ampScale;
    acc.postS += -0.82 * peaScale * skewWave(localT, qrsCenter + w * 0.10, w * 0.14, w * 0.19) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.64 + beatTShift;
    acc.stTVal += params.tWaveMv * beatTJitter * (isPea ? 0.55 : 1.0) * skewWave(localT, tCenter, 0.052, 0.036);
    return { handledFullBeat: true };
  }

  // Standard / Supraventricular / WPW / Ischemia / Syndromes / Electrolytes QRS
  const qCenter = qrsCenter - halfQrs * 0.50;
  const sCenter = qrsCenter + halfQrs * 0.46;
  const rRise = Math.max(0.0095, halfQrs * 0.22);
  const rFall = Math.max(0.0110, halfQrs * 0.27);
  const sRise = Math.max(0.0095, halfQrs * 0.22);
  const sFall = Math.max(0.0115, halfQrs * 0.29);

  const isHyperKSinoven =
    rId === 'hyperkalemia_sinoventricular' || (rId === 'hyperkalemia' && params.qrsDurationMs >= 155 && params.qrsDurationMs < 175);
  const isHyperKPreSine =
    rId === 'hyperkalemia_pre_sinusoidal' || (rId === 'hyperkalemia' && params.qrsDurationMs >= 175);
  const isHyperK =
    rId === 'hyperkalemia' ||
    rId === 'hyperkalemia_moderate' ||
    rId === 'hyperkalemia_sinoventricular' ||
    rId === 'hyperkalemia_pre_sinusoidal' ||
    rId === 'hypermagnesemia';
  const isTca = rId === 'tca_toxicity' || rId === 'sodium_channel_blocker_toxicity';
  const isWpw = rId === 'wpw' || rId === 'wpw_afib' || (rId === 'wpw_intermittent' && Boolean(beat.isWpwPreexcited));
  const isOldQ =
    rId === 'old_q_infarct' ||
    rId === 'subacute_stemi_qs' ||
    rId === 'ventricular_aneurysm' ||
    rId === 'dressler_syndrome' ||
    rId === 'amyloidosis_low_voltage';
  const isOldQInf = rId === 'old_q_inferior' || rId === 'ventricular_aneurysm_inferior';
  const isOldQLat = rId === 'old_q_lateral';
  const isIsolatedQ3 = rId === 'isolated_q3';
  const isPoorRProg = rId === 'poor_r_progression';
  const isCopd = rId === 'copd_emphysema';
  const isTombstone = rId === 'stemi_tombstone';
  const isStemiAntSeptal =
    rId === 'stemi_anteroseptal' || rId === 'stemi_septal' || rId === 'stemi_high_j_concave';
  const isStemiAnt =
    rId === 'stemi_anterior' ||
    rId === 'stemi_anterior_concave' ||
    rId === 'stemi_anterior_straight' ||
    rId === 'stemi_high_j_straight' ||
    rId === 'stemi_high_j_plateau' ||
    rId === 'stemi_high_j_convex' ||
    rId === 'stemi_anterior_minimal' ||
    rId === 'stemi_extensive_anterior' ||
    rId === 'stemi_anterolateral' ||
    rId === 'stemi_apical' ||
    isTombstone;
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
  const isStemiLat =
    rId === 'stemi_lateral' ||
    rId === 'stemi_circumflex_lateral' ||
    rId === 'stemi_anterolateral' ||
    rId === 'stemi_extensive_anterior' ||
    rId === 'stemi_posterolateral' ||
    rId === 'stemi_low_lateral';
  const isStemiPost =
    rId === 'stemi_posterior' ||
    rId === 'stemi_inferoposterior' ||
    rId === 'stemi_posterolateral';
  const isEarlyRepol = rId === 'early_repolarization' || rId === 'athlete_high_voltage';
  const isHaissaguerre = rId === 'haissaguerre_syndrome';
  const isS1Q3T3 = rId === 's1q3t3';
  const isEpsilon = rId === 'epsilon_waves';
  const isLvh =
    rId === 'lvh_strain' ||
    rId === 'lvh_voltage_only' ||
    rId === 'hcm_septal' ||
    rId === 'hcm_apical' ||
    rId === 'lvh_extreme_voltage' ||
    rId === 'pompe_disease' ||
    rId === 'athlete_high_voltage';
  const isClockwiseRot = rId === 'clockwise_rotation_isolated';
  const isS1S2S3 = rId === 's1s2s3_pattern';
  const isKatzWachtel = rId === 'katz_wachtel';
  const isHcmSeptal = rId === 'hcm_septal' && params.variantMod !== 'hcm_apical';
  const isRvh = rId === 'rvh' || rId === 'rvh_extreme';
  const isLafB = rId === 'lafb';
  const isBrugada = rId === 'brugada_type1' || rId === 'brugada_type2' || rId === 'brugada_phenocopy';

  if (isHyperKPreSine) {
    // Pre-sinusoidal acute sine-like hyperkalemia: very wide slurred-yet-pointed QRS plunging into a deep broad S trough that sweeps straight into a towering sharp T wave
    acc.qVal += -0.05 * gaussian(localT, qrsCenter - halfQrs * 0.58, halfQrs * 0.30) * ampScale;
    acc.rVal +=
      1.08 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.16, halfQrs * 0.42, halfQrs * 0.36) * ampScale;
    acc.sVal +=
      -0.62 * skewWave(localT, qrsCenter + halfQrs * 0.46, halfQrs * 0.30, halfQrs * 0.54) * ampScale;
    acc.antR += 0.56 * gaussian(localT, qrsCenter - halfQrs * 0.34, halfQrs * 0.34) * ampScale;
    acc.postS +=
      -0.98 * skewWave(localT, qrsCenter + halfQrs * 0.24, halfQrs * 0.30, halfQrs * 0.52) * ampScale;
  } else if (isHyperKSinoven) {
    // Sinoventricular severe hyperkalemia: markedly widened QRS with broad S sweeping directly into tall peaked T
    acc.qVal += -0.05 * gaussian(localT, qrsCenter - halfQrs * 0.54, halfQrs * 0.29) * ampScale;
    acc.rVal +=
      1.04 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.12, halfQrs * 0.36, halfQrs * 0.36) * ampScale;
    acc.sVal +=
      -0.44 * skewWave(localT, qrsCenter + halfQrs * 0.46, halfQrs * 0.28, halfQrs * 0.50) * ampScale;
    acc.antR += 0.62 * gaussian(localT, qrsCenter - halfQrs * 0.32, halfQrs * 0.32) * ampScale;
    acc.postS +=
      -1.06 * skewWave(localT, qrsCenter + halfQrs * 0.20, halfQrs * 0.30, halfQrs * 0.50) * ampScale;
  } else if (isHyperK) {
    const modFactor = rId === 'hyperkalemia' ? 1.0 : 0.72;
    acc.qVal += -0.06 * gaussian(localT, qCenter, halfQrs * 0.28) * ampScale;
    acc.rVal +=
      0.96 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.06, halfQrs * 0.28, halfQrs * 0.34) * ampScale;
    acc.sVal +=
      -0.36 * modFactor * skewWave(localT, sCenter + halfQrs * 0.08, halfQrs * 0.26, halfQrs * 0.44) * ampScale;
    acc.antR += 0.72 * gaussian(localT, qrsCenter - halfQrs * 0.30, halfQrs * 0.27) * ampScale;
    acc.postS +=
      -0.98 * modFactor * skewWave(localT, qrsCenter + halfQrs * 0.14, halfQrs * 0.26, halfQrs * 0.42) * ampScale;
  } else if (isTca) {
    acc.qVal += -0.10 * gaussian(localT, qCenter, halfQrs * 0.26) * ampScale;
    acc.rVal +=
      0.88 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.12, halfQrs * 0.26, halfQrs * 0.32) * ampScale;
    const tcaTerminalS =
      (rId === 'sodium_channel_blocker_toxicity' ? -0.78 : -0.56) *
      skewWave(localT, sCenter + halfQrs * 0.16, halfQrs * 0.26, halfQrs * 0.42) *
      ampScale;
    acc.sVal += tcaTerminalS * 0.7;
    acc.rbbbLatSExtraMv += tcaTerminalS;
    if (rId === 'sodium_channel_blocker_toxicity') {
      // Prominent terminal R in aVR = -(I + II)/2 via strong terminal negative deflection in I and II
      acc.q3ExtraMv += tcaTerminalS * 0.45;
    }
    acc.antR += 0.56 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.2, rRise, rFall) * ampScale;
    acc.postS += -0.82 * skewWave(localT, qrsCenter + halfQrs * 0.14, halfQrs * 0.25, halfQrs * 0.38) * ampScale;
  } else if (rId === 'wpw_afib') {
    const preexDeg = 0.58 + 0.62 * (0.5 + 0.5 * hashNoise(beat.index * 37 + 19));
    const w = Math.max(0.105, qrsWidthSec);
    const hw = w * 0.5;
    const deltaWave =
      0.76 *
      preexDeg *
      skewWave(localT, qrsCenter - hw * 0.34, hw * 0.42, hw * 0.24) *
      ampScale;
    const mainR =
      1.34 *
      preexDeg *
      crispQrsDeflection(localT, qrsCenter + hw * 0.08, Math.max(0.014, hw * 0.26), Math.max(0.016, hw * 0.30)) *
      ampScale;
    const termS =
      -0.34 *
      preexDeg *
      crispQrsDeflection(localT, qrsCenter + hw * 0.44, Math.max(0.013, hw * 0.24), Math.max(0.015, hw * 0.28)) *
      ampScale;

    acc.rVal += deltaWave + mainR;
    acc.sVal += termS;
    acc.antR += 0.22 * (deltaWave + mainR);
    acc.postS += -1.52 * preexDeg * skewWave(localT, qrsCenter - hw * 0.04, hw * 0.34, hw * 0.32) * ampScale;

    const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.20, beat.durationSec * 0.84));
    const tCenter = qrsCenter + qtSec * 0.56 + beatTShift;
    const tLeft = Math.max(0.034, qtSec * 0.20);
    const tRight = Math.max(0.028, qtSec * 0.14);
    acc.stTVal += -0.52 * preexDeg * ampScale * beatTJitter * skewWave(localT, tCenter, tLeft, tRight);
    acc.stDiscordantV1Mv += 0.58 * preexDeg * ampScale * beatTJitter * skewWave(localT, tCenter - 0.008, tLeft, tRight);
    return { handledFullBeat: true };
  } else if (isWpw) {
    const deltaCenter = qrsCenter - halfQrs * 0.44;
    const deltaWave = 0.48 * skewWave(localT, deltaCenter, halfQrs * 0.42, halfQrs * 0.24) * ampScale;
    acc.rVal +=
      deltaWave +
      1.08 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.08, rRise, rFall) * ampScale;
    acc.q3R1ExtraMv += 0.18 * deltaWave;
    acc.q3ExtraMv += -0.12 * deltaWave;
    acc.sVal += -0.20 * crispQrsDeflection(localT, sCenter + halfQrs * 0.08, sRise, sFall) * ampScale;
    acc.antR +=
      0.42 * deltaWave +
      0.92 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.22, rRise, rFall) * ampScale;
    acc.postS +=
      -0.84 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.14, sRise, sFall) * ampScale;
  } else if (isOldQ) {
    acc.qVal += -0.32 * skewWave(localT, qCenter - 0.005, 0.016, 0.015) * ampScale;
    acc.rVal += 0.88 * crispQrsDeflection(localT, qrsCenter + 0.006, rRise, rFall) * ampScale;
    acc.sVal += -0.18 * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
    acc.antR += 0.04 * crispQrsDeflection(localT, qrsCenter, rRise, rFall) * ampScale;
    acc.postS += -0.82 * skewWave(localT, qrsCenter - 0.004, 0.018, 0.018) * ampScale;
  } else {
    const qScale = isLafB
      ? -0.15
      : isStemiInf
      ? -0.22
      : isStemiLat
      ? -0.18
      : isOldQLat
      ? -0.28
      : -0.10;
    const isHcmApical = rId === 'hcm_apical' || params.variantMod === 'hcm_apical';
    const isLvhExtreme = rId === 'lvh_extreme_voltage';
    const isPompe = rId === 'pompe_disease';
    const isAthleteHighV = rId === 'athlete_high_voltage';
    const isLvhVoltageOnly = rId === 'lvh_voltage_only';
    const isDcm = params.variantMod === 'dcm';
    const lvhBoost = isKatzWachtel
      ? 1.04
      : isPompe
      ? 1.62
      : isLvhExtreme
      ? 1.52
      : isHcmApical
      ? 1.46
      : isAthleteHighV
      ? 1.34
      : isLvhVoltageOnly
      ? 1.32
      : isLvh
      ? 1.28
      : isDcm
      ? 0.78
      : 1.0;
    acc.qVal +=
      qScale *
      crispQrsDeflection(
        localT,
        isOldQLat ? qCenter - 0.004 : qCenter,
        Math.max(isOldQLat ? 0.014 : 0.0085, halfQrs * (isOldQLat ? 0.34 : 0.20)),
        Math.max(isOldQLat ? 0.014 : 0.009, halfQrs * (isOldQLat ? 0.34 : 0.22))
      ) *
      ampScale;
    acc.rVal +=
      (isTombstone ? 0.56 : 1.15 * lvhBoost) *
      crispQrsDeflection(localT, qrsCenter, rRise, rFall) *
      ampScale;
    const sScale = isKatzWachtel
      ? -0.26
      : isTombstone
      ? -0.10
      : isStemiAnt
      ? -0.22
      : isCopd
      ? -0.34
      : -0.26;
    acc.sVal += sScale * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;

    if (isStemiPost) {
      const antRMult = rId === 'stemi_inferoposterior' ? 1.65 : 2.15;
      acc.antR += antRMult * skewWave(localT, qrsCenter - halfQrs * 0.12, 0.016, 0.018) * ampScale;
      acc.postS += -0.18 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.16, sRise, sFall) * ampScale;
    } else if (isRvh) {
      const isRvhExtreme = rId === 'rvh_extreme';
      acc.antR +=
        (isRvhExtreme ? 5.20 : 3.60) *
        crispQrsDeflection(localT, qrsCenter - halfQrs * 0.16, rRise, rFall) *
        ampScale;
      acc.postS +=
        (isRvhExtreme ? -0.12 : -0.16) *
        crispQrsDeflection(localT, qrsCenter + halfQrs * 0.18, sRise, sFall) *
        ampScale;
      acc.rvhLatSMv +=
        (isRvhExtreme ? -1.12 : -0.78) * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
    } else if (isBrugada) {
      acc.antR += 0.65 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.34, rRise, rFall) * ampScale;
      acc.postS += -0.34 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.02, sRise, sFall) * ampScale;
      acc.precordialBias += 0.38 * gaussian(localT, qrsCenter + halfQrs * 0.45, 0.015) * ampScale;
    } else {
      const antScale = isTombstone
        ? 0.22
        : isStemiAntSeptal
        ? 0.08
        : isStemiAnt
        ? 0.32
        : isPoorRProg || isCopd
        ? 0.20
        : isClockwiseRot
        ? 0.62
        : isDcm
        ? 0.36
        : isKatzWachtel
        ? 4.90
        : isPompe || isLvhExtreme
        ? 0.68
        : 0.88;
      acc.antR +=
        antScale *
        crispQrsDeflection(
          localT,
          qrsCenter - halfQrs * 0.34,
          Math.max(0.0085, halfQrs * 0.19),
          Math.max(0.0095, halfQrs * 0.22)
        ) *
        ampScale;
      acc.postS +=
        -(isTombstone
          ? 0.14
          : isStemiAntSeptal
          ? 0.62
          : isStemiAnt
          ? 0.46
          : isEpsilon
          ? 0.82
          : isKatzWachtel
          ? 3.25
          : isPompe
          ? 1.56
          : isLvhExtreme
          ? 1.48
          : isHcmApical
          ? 1.42
          : isAthleteHighV
          ? 1.25
          : isLvhVoltageOnly
          ? 1.32
          : isLvh
          ? 1.28
          : isPoorRProg || isCopd || isClockwiseRot
          ? 1.18
          : 1.06) *
        crispQrsDeflection(
          localT,
          qrsCenter + halfQrs * 0.06,
          Math.max(0.0095, halfQrs * 0.22),
          Math.max(0.0115, halfQrs * (isEpsilon ? 0.42 : 0.28))
        ) *
        ampScale;
    }

    if (isEarlyRepol) {
      acc.rVal += 0.24 * gaussian(localT, sCenter + halfQrs * 0.16, 0.011) * ampScale;
      acc.precordialBias += -0.14 * gaussian(localT, sCenter + halfQrs * 0.16, 0.011) * ampScale;
    } else if (isHaissaguerre) {
      acc.rVal += 0.34 * gaussian(localT, sCenter + halfQrs * 0.14, 0.010) * ampScale;
      acc.precordialBias += -0.16 * gaussian(localT, sCenter + halfQrs * 0.14, 0.010) * ampScale;
    }
    if (isS1Q3T3) {
      acc.s1IExtraMv += -0.52 * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
      acc.q3R1ExtraMv += 0.26 * gaussian(localT, qCenter, 0.011) * ampScale;
      acc.q3ExtraMv += -0.05 * gaussian(localT, qCenter, 0.011) * ampScale;
    }
    if (isS1S2S3) {
      acc.s1IExtraMv += -0.44 * crispQrsDeflection(localT, sCenter + 0.004, sRise, sFall) * ampScale;
      acc.q3ExtraMv += -0.84 * crispQrsDeflection(localT, sCenter + 0.004, sRise, sFall) * ampScale;
    }
    if (isIsolatedQ3) {
      acc.q3R1ExtraMv += 0.36 * skewWave(localT, qCenter, 0.012, 0.012) * ampScale;
      acc.q3ExtraMv += 0.03 * skewWave(localT, qCenter, 0.012, 0.012) * ampScale;
    }
    if (rId === 'pregnancy_physiological_ecg') {
      acc.q3R1ExtraMv += 0.20 * skewWave(localT, qCenter, 0.010, 0.011) * ampScale;
    }
    if (rId === 'mason_likar_limb_shift') {
      // Mason-Likar torso limb placement mildly attenuates R amplitude in Lead I / aVL
      acc.q3R1ExtraMv += -0.07 * crispQrsDeflection(localT, qrsCenter, rRise, rFall) * ampScale;
    }
    if (isOldQInf) {
      acc.q3R1ExtraMv += 0.07 * skewWave(localT, qCenter - 0.004, 0.014, 0.014) * ampScale;
      acc.qInferiorMv += -0.34 * skewWave(localT, qCenter - 0.004, 0.016, 0.015) * ampScale;
    }
    if (isOldQLat) {
      acc.qLateralMv += -0.32 * skewWave(localT, qCenter - 0.004, 0.016, 0.015) * ampScale;
      acc.q3ExtraMv += 0.05 * skewWave(localT, qCenter - 0.004, 0.014, 0.014) * ampScale;
    }
    if (isHcmSeptal) {
      // Deep narrow septal "dagger" Q waves in I, aVL, V5-V6 and inferior leads
      acc.qLateralMv += -0.38 * crispQrsDeflection(localT, qCenter - 0.002, 0.007, 0.007) * ampScale;
      acc.qInferiorMv += -0.24 * crispQrsDeflection(localT, qCenter - 0.002, 0.007, 0.007) * ampScale;
    }
    if (rId === 'high_v1_v2_misplacement') {
      // High 2nd-ICS placement produces narrow triphasic rSr' in V1-V2 without lateral terminal S slur
      const initR = 0.24 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.44, 0.0085, 0.0095) * ampScale;
      const midS = -0.34 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.04, 0.0095, 0.0105) * ampScale;
      const termRPrime = 0.44 * skewWave(localT, qrsCenter + halfQrs * 0.44, 0.010, 0.014) * ampScale;
      acc.rbbbV1ExtraMv += initR + midS + termRPrime;
    }
  }

  return { handledFullBeat: false };
}
