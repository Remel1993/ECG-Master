import { EcgParameters } from '../types/ecg';
import { chaoticSpline, hashNoise } from './RhythmVariabilityEngine';
import { gaussian, peakedTWave, skewWave, smoothstep } from './waveKernels';
import { BeatContribution, BeatEvent } from './waveformTypes';

/**
 * PWaveGenerator
 * -----------------------------------------------------------------
 * Synthesizes atrial depolarization & repolarization components:
 * - Physiological skewed P-wave + atrial Ta saucer + V1 biphasic projection
 * - Right/Left atrial enlargement (P Pulmonale / P Mitrale + deep V1 terminal force)
 * - Ectopic atrial foci (ATach, MAT, Wandering Pacemaker, PAC, blocked PAC)
 * - Retrograde junctional / PJC / AVNRT / AVRT P'-waves
 * - Continuous atrial activity: AFib f-waves, typical sawtooth & atypical AFlutter F-waves
 * - AV-dissociated sinus P-waves in complete heart block, VT, and ventricular escape
 * - Pericarditis Spodick PR-segment depression
 */

export function synthesizeBeatAtrialActivity(
  localT: number,
  beat: BeatEvent,
  params: EcgParameters,
  pCenter: number,
  qrsCenter: number,
  noPrecedingSinusP: boolean,
  beatPJitter: number,
  acc: BeatContribution
): void {
  const rId = params.rhythmId;

  if (beat.isDoubleFireSecond) {
    // Second QRS of a 1:2 dual AV nodal response has no second preceding P wave
    return;
  }

  if (
    !noPrecedingSinusP &&
    rId !== 'pacemaker' &&
    rId !== 'pacemaker_pmt' &&
    rId !== 'pacemaker_runaway' &&
    rId !== 'pacemaker_failure_capture' &&
    rId !== 'pacemaker_oversensing'
  ) {
    let pShape = 1.0;
    let pShift = 0;
    if (rId === 'atach' || rId === 'atach_variable' || rId === 'ectopic_atrial_rhythm') {
      pShape = rId === 'ectopic_atrial_rhythm' ? -0.76 : -0.82;
    } else if (params.variantMod === 'ectopic_atrial') {
      pShape = -0.64;
      pShift = -0.008;
    } else if (rId === 'pat_with_block' || rId === 'digitalis_toxicity') {
      pShape = 0.85;
    } else if (rId === 'mat' || rId === 'wandering_pacemaker') {
      const morphIdx = ((beat.index % 3) + 3) % 3;
      pShape = morphIdx === 0 ? 1.15 : morphIdx === 1 ? 0.48 : -0.68;
      pShift = morphIdx === 1 ? 0.008 : morphIdx === 2 ? -0.006 : 0;
    } else if (beat.isPac) {
      const isBlockedPacShape = rId === 'blocked_pac' || rId === 'blocked_atrial_bigeminy';
      pShape = isBlockedPacShape ? -0.72 : -0.58;
      pShift = isBlockedPacShape ? -0.012 : 0;
    }
    if (rId === 'pacemaker_fusion' && beat.pacemakerBeatMode === 'paced') {
      // Pure paced beat outpaces or hides the sinus P wave inside ventricular activation
      return;
    }
    if (rId === 'pacemaker_aai' || rId === 'pacemaker_ddd' || rId === 'pacemaker_crt') {
      acc.spikeVal += 0.68 * gaussian(localT, pCenter - 0.036, 0.0022);
    }

    const pAmp =
      (rId === 'hyperkalemia'
        ? Math.min(params.pWaveMv, 0.028)
        : rId === 'hyperkalemia_moderate'
        ? Math.min(params.pWaveMv, 0.052)
        : params.pWaveMv) * beatPJitter;

    if (rId === 'lae' || rId === 'interatrial_block_partial' || rId === 'lvh_extreme_voltage') {
      const pFirst = 0.86 * pAmp * gaussian(localT, pCenter - 0.025, 0.013);
      const pSecond = 0.94 * pAmp * gaussian(localT, pCenter + 0.025, 0.014);
      acc.pWaveVal += pFirst + pSecond;
      acc.pWaveV1Val +=
        rId === 'interatrial_block_partial'
          ? pAmp *
            (0.45 * gaussian(localT, pCenter - 0.020, 0.014) -
              0.42 * gaussian(localT, pCenter + 0.020, 0.016))
          : pAmp *
            (0.45 * gaussian(localT, pCenter - 0.022, 0.014) -
              0.95 * gaussian(localT, pCenter + 0.022, 0.020));
    } else if (rId === 'bayes_syndrome') {
      const pFirst = 0.96 * pAmp * gaussian(localT, pCenter - 0.026, 0.014);
      const pSecondMag = 0.90 * pAmp * gaussian(localT, pCenter + 0.026, 0.015);
      // Inferior projection (II, III, aVF): biphasic +/- wave >= 120 ms from retrograde LA activation
      acc.pWaveVal += pFirst - pSecondMag;
      // Lead I remains positive/widened; difference applied in continuous atrial projection
      acc.pBayesIExtraMv += 0.58 * pFirst + 0.34 * pSecondMag;
      acc.pWaveV1Val += 0.42 * pFirst - 0.88 * pSecondMag;
    } else if (rId === 'biauricular_enlargement') {
      const raPeak = Math.max(0.26, pAmp * 1.45) * peakedTWave(localT, pCenter - 0.022, 0.015);
      const laNotch = Math.max(0.18, pAmp * 1.05) * gaussian(localT, pCenter + 0.026, 0.015);
      acc.pWaveVal += raPeak + laNotch;
      acc.pWaveV1Val +=
        Math.max(0.18, pAmp * 1.05) * peakedTWave(localT, pCenter - 0.020, 0.013) -
        Math.max(0.13, pAmp * 0.85) * gaussian(localT, pCenter + 0.022, 0.019);
    } else if (rId === 'ebstein_anomaly') {
      // Giant "Himalayan" peaked P-wave (> 0.30-0.45 mV in II/V1) from severe RA enlargement
      const pPeak = Math.max(0.38, Math.min(0.55, pAmp * 1.16));
      acc.pWaveVal += pPeak * peakedTWave(localT, pCenter, 0.020);
      acc.pWaveV1Val += pPeak * 0.72 * peakedTWave(localT, pCenter - 0.004, 0.016);
    } else if (rId === 'rae' || rId === 'copd_emphysema' || rId === 'rvh_extreme') {
      const mult = rId === 'copd_emphysema' ? 1.05 : rId === 'rvh_extreme' ? 1.15 : 1.15;
      const minPeak = rId === 'copd_emphysema' ? 0.22 : rId === 'rvh_extreme' ? 0.32 : 0.26;
      const pPeak = Math.max(minPeak, Math.min(0.42, pAmp * mult));
      acc.pWaveVal += pPeak * peakedTWave(localT, pCenter, 0.017);
      acc.pWaveV1Val += pPeak * 0.64 * peakedTWave(localT, pCenter - 0.005, 0.014);
    } else if (rId === 'atrial_infarction' || rId === 'atrial_infarction_isolated') {
      const pFirst = 0.90 * pAmp * gaussian(localT, pCenter - 0.018, 0.013);
      const pSecond = 0.82 * pAmp * gaussian(localT, pCenter + 0.018, 0.014);
      acc.pWaveVal += pFirst + pSecond;
      acc.pWaveV1Val += 0.55 * pFirst - 0.48 * pSecond;
      const prStart = pCenter + 0.022;
      const prEnd = qrsCenter - 0.020;
      if (prEnd > prStart) {
        const prIn = smoothstep(prStart - 0.008, prStart + 0.010, localT);
        const prOut = 1 - smoothstep(prEnd - 0.010, prEnd + 0.006, localT);
        // Liu criteria: PR elevation in I & V5-V6 with reciprocal PR depression in II, III, V1-V2
        acc.prAtrialInfMv += (rId === 'atrial_infarction_isolated' ? 0.115 : 0.095) * prIn * prOut;
      }
    } else {
      const is50mm = rId === 'calibration_error_50mms';
      const pL = is50mm ? 0.042 : 0.024;
      const pR = is50mm ? 0.036 : 0.020;
      const pWave = pAmp * pShape * skewWave(localT, pCenter + pShift, pL, pR);
      const taWave =
        -0.13 * pAmp * pShape * skewWave(localT, pCenter + pShift + 0.062, 0.026, 0.036);
      acc.pWaveVal += pWave + taWave;

      if (rId === 'high_v1_v2_misplacement') {
        acc.pWaveV1Val += -0.92 * pAmp * skewWave(localT, pCenter + pShift, 0.022, 0.020);
      } else {
        const v1Width = is50mm ? 0.026 : 0.014;
        const v1Shift = is50mm ? 0.026 : 0.015;
        acc.pWaveV1Val +=
          pAmp *
          pShape *
          (0.55 * gaussian(localT, pCenter + pShift - v1Shift, v1Width) -
            0.44 * gaussian(localT, pCenter + pShift + v1Shift, v1Width));
      }
    }

    if (
      rId === 'pericarditis' ||
      rId === 'pericarditis_stage2' ||
      rId === 'myopericarditis' ||
      rId === 'dressler_syndrome'
    ) {
      const prStart = pCenter + 0.026;
      const prEnd = qrsCenter - 0.024;
      if (prEnd > prStart) {
        const prIn = smoothstep(prStart - 0.01, prStart + 0.012, localT);
        const prOut = 1 - smoothstep(prEnd - 0.012, prEnd + 0.006, localT);
        const prDepth =
          rId === 'pericarditis'
            ? -0.105
            : rId === 'dressler_syndrome'
            ? -0.090
            : rId === 'myopericarditis'
            ? -0.072
            : -0.036;
        acc.prSegShiftMv += prDepth * prIn * prOut;
      }
    }
    return;
  }

  if (rId === 'pacemaker_pmt') {
    // Endless-loop pacemaker-mediated tachycardia: retrograde P' sensed before next VP spike
    const retroP = -0.072 * beatPJitter * skewWave(localT, pCenter, 0.019, 0.017);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.55;
  } else if (
    (rId === 'pacemaker' || rId === 'pacemaker_failure_capture' || rId === 'pacemaker_oversensing') &&
    params.pWaveMv > 0.005
  ) {
    acc.pWaveVal += params.pWaveMv * beatPJitter * skewWave(localT, pCenter, 0.024, 0.020);
    acc.pWaveV1Val += acc.pWaveVal * 0.4;
  } else if (beat.isPjc) {
    // Premature junctional complex: retrograde P' (just before or just after QRS)
    const pjcVariant = Math.abs(beat.index) % 2;
    const retroOffset = pjcVariant === 0 ? -0.052 : 0.048;
    const retroP = -0.088 * beatPJitter * skewWave(localT, qrsCenter + retroOffset, 0.018, 0.016);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.42;
  } else if (
    rId === 'junctional_escape' ||
    rId === 'accelerated_junctional' ||
    rId === 'junctional_tachy'
  ) {
    const retroOffset = rId === 'junctional_tachy' ? 0.048 : -0.048;
    const retroP = -0.068 * beatPJitter * skewWave(localT, qrsCenter + retroOffset, 0.020, 0.018);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += retroP * 0.35;
  } else if (rId === 'svt' || rId === 'narrow_regular_tachy' || rId === 'avnrt') {
    const retroP = -0.062 * beatPJitter * skewWave(localT, qrsCenter + 0.048, 0.015, 0.015);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.95;
  } else if (rId === 'avrt') {
    const retroP = -0.125 * beatPJitter * skewWave(localT, qrsCenter + 0.076, 0.014, 0.014);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.78;
  } else if (rId === 'avrt_antidromic') {
    const retroP = -0.115 * beatPJitter * skewWave(localT, qrsCenter + 0.084, 0.015, 0.015);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.78;
  } else if (rId === 'pjrt_coumel') {
    // Coumel's PJRT: slow decremental posteroseptal accessory pathway -> long RP' (> PR),
    // deeply negative retrograde P' in II, III, aVF and V4-V6, upright in V1/aVR
    const retroOffset = Math.max(0.145, Math.min(beat.durationSec * 0.62, beat.durationSec - 0.145));
    const retroP = -0.135 * beatPJitter * skewWave(localT, qrsCenter + retroOffset, 0.019, 0.017);
    acc.pWaveVal += retroP;
    acc.pWaveV1Val += -retroP * 0.65;
  }
}

export interface ContinuousAtrialProjection {
  pWaveLeadI: number;
  pWaveLeadII: number;
  pWavePrecordial: number;
  pWaveV1: number;
}

export function synthesizeContinuousAtrialActivity(
  tSec: number,
  params: EcgParameters,
  acc: BeatContribution,
  currBeat?: BeatEvent
): ContinuousAtrialProjection {
  const rId = params.rhythmId;
  let pWaveLeadI =
    rId === 'bayes_syndrome'
      ? acc.pBayesIExtraMv + acc.prSegShiftMv * 0.65
      : rId === 'pjrt_coumel'
      ? acc.pWaveVal * 0.15
      : acc.pWaveVal * 0.72 + acc.prSegShiftMv * 0.65 + acc.prAtrialInfMv * 0.85;
  let pWaveLeadII =
    rId === 'pjrt_coumel'
      ? acc.pWaveVal * 1.15
      : acc.pWaveVal * 1.0 + acc.prSegShiftMv - acc.prAtrialInfMv * 0.95;
  let pWavePrecordial = acc.pWaveVal;
  let pWaveV1 = acc.pWaveV1Val;

  let afibMix = 0;
  if (
    rId === 'afib' ||
    rId === 'wpw_afib' ||
    rId === 'ashman_phenomenon' ||
    rId === 'frederick_syndrome'
  ) {
    afibMix = 1;
  } else if (rId === 'afib_post_conversion_pause' && currBeat) {
    const pos7 = ((currBeat.index % 7) + 7) % 7;
    if (currBeat.isAfibPhase) {
      afibMix =
        pos7 === 4
          ? 1 - smoothstep(currBeat.startTimeSec + 0.14, currBeat.startTimeSec + 0.45, tSec)
          : 1;
    } else if (pos7 === 6) {
      const bEnd = currBeat.startTimeSec + currBeat.durationSec;
      afibMix = smoothstep(bEnd - 0.06, bEnd - 0.004, tSec);
    }
  }

  if (afibMix > 0) {
    const fBurst = 0.28 + 0.72 * Math.abs(chaoticSpline(tSec, 1.25, 881));
    const fWaveBase =
      fBurst *
      (0.056 * chaoticSpline(tSec, 6.8, 911) +
        0.030 * chaoticSpline(tSec + 0.03, 9.7, 947) +
        0.018 * chaoticSpline(tSec + 0.01, 13.4, 977));
    pWaveLeadI = pWaveLeadI * (1 - afibMix) + fWaveBase * 0.36 * afibMix;
    pWaveLeadII = pWaveLeadII * (1 - afibMix) + fWaveBase * 0.92 * afibMix;
    pWavePrecordial = pWavePrecordial * (1 - afibMix) + fWaveBase * 1.18 * afibMix;
    pWaveV1 = pWaveV1 * (1 - afibMix) + fWaveBase * 1.65 * afibMix;
  } else if (rId === 'aflutter' || rId === 'aflutter_variable') {
    const phaseJitter =
      0.24 * Math.sin(2 * Math.PI * 0.39 * tSec) + 0.16 * chaoticSpline(tSec, 1.1, 409);
    const ampMod = 0.84 + 0.16 * chaoticSpline(tSec, 1.3, 401);
    const theta = 2 * Math.PI * 5.0 * tSec + phaseJitter;
    const fSawSmooth =
      ampMod *
      (-0.118 * Math.sin(theta) -
        0.052 * Math.sin(2 * theta - 0.35) -
        0.021 * Math.sin(3 * theta - 0.70) -
        0.007 * Math.sin(4 * theta - 1.05));
    pWaveLeadI = fSawSmooth * 0.22;
    pWaveLeadII = fSawSmooth * 1.05;
    pWavePrecordial = -fSawSmooth * 0.60;
    pWaveV1 = -fSawSmooth * 1.02;
  } else if (rId === 'aflutter_atypical') {
    const ampMod = 0.82 + 0.18 * chaoticSpline(tSec, 1.2, 419);
    const theta = 2 * Math.PI * 4.35 * tSec + 0.25 * chaoticSpline(tSec, 0.9, 433);
    const fAtyp = ampMod * (0.075 * Math.sin(theta) + 0.026 * Math.sin(2 * theta + 0.4));
    pWaveLeadI = fAtyp * 0.65;
    pWaveLeadII = fAtyp * 0.72;
    pWavePrecordial = fAtyp * 0.9;
    pWaveV1 = fAtyp * 1.25;
  } else if (
    rId === 'avb_3' ||
    rId === 'trifascicular_complete' ||
    rId === 'av_dissociation_isorhythmic' ||
    rId === 'junctional_ectopic_tachy' ||
    rId === 'vt_mono' ||
    rId === 'vt_fascicular_verapamil' ||
    rId === 'fascicular_vt_anterior' ||
    rId === 'vt_outflow_tract' ||
    (rId === 'ventricular_escape' && params.pWaveMv > 0.02)
  ) {
    const period =
      rId === 'vt_mono'
        ? 0.79
        : rId === 'vt_fascicular_verapamil' || rId === 'fascicular_vt_anterior'
        ? 0.82
        : rId === 'junctional_ectopic_tachy'
        ? 0.80
        : rId === 'vt_outflow_tract'
        ? 0.84
        : rId === 'ventricular_escape'
        ? 0.94
        : rId === 'av_dissociation_isorhythmic'
        ? 60 / Math.max(30, params.heartRate - 3.5)
        : 0.769;
    const pScale =
      rId === 'vt_mono' ||
      rId === 'vt_fascicular_verapamil' ||
      rId === 'fascicular_vt_anterior' ||
      rId === 'vt_outflow_tract' ||
      rId === 'junctional_ectopic_tachy'
        ? Math.max(0.08, params.pWaveMv || 0.10)
        : params.pWaveMv;
    const k = Math.floor(tSec / period);
    const pAt = (idx: number) => {
      const localP = tSec - idx * period;
      const pVar = 1 + 0.07 * hashNoise(idx * 19 + 3);
      return pScale * pVar * skewWave(localP, 0.14, 0.025, 0.021);
    };
    const pDissoc = pAt(k - 1) + pAt(k) + pAt(k + 1);
    pWaveLeadI = pDissoc * 0.72;
    pWaveLeadII = pDissoc * 1.0;
    pWavePrecordial = pDissoc;
    pWaveV1 = pDissoc * 0.45;
  }

  return { pWaveLeadI, pWaveLeadII, pWavePrecordial, pWaveV1 };
}
