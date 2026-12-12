import { EcgParameters, RhythmId } from '../types/ecg';
import { hashNoise } from './RhythmVariabilityEngine';
import { BeatEvent } from './waveformTypes';

export type { BeatEvent } from './waveformTypes';

/**
 * RhythmEngine
 * -----------------------------------------------------------------
 * Pacemaker, conduction, and arrhythmia event scheduling engine:
 * - Sinus rhythm, arrhythmias, pauses, SA exit blocks, and sick sinus syndrome
 * - Non-mechanical aperiodic ectopic spacing (PAC, PJC, unifocal/polymorphic PVC, NSVT)
 * - Dynamic Wenckebach (3:2 / 4:3 / 5:4) & Mobitz II / 2:1 / High-grade / Complete AVB
 * - Pacemaker AAI / VVI / DDD / CRT / failure to capture / undersensing / oversensing
 * - Analytical QRS R-peak timestamp solver synchronized 1:1 with canvas sweep & audio
 */

function epochInt(epoch: number, salt: number, mod: number): number {
  const raw = Math.abs(Math.floor((hashNoise(epoch * 37 + salt) * 0.5 + 0.5) * 997));
  return raw % mod;
}

function getWenckebachCycle(beatIdx: number, organic: boolean): { cyclePos: number; cycleLen: number } {
  if (!organic) {
    return { cyclePos: ((beatIdx % 4) + 4) % 4, cycleLen: 4 };
  }
  // 12-beat super-cycle mixing 4:3 (4 beats) -> 5:4 (5 beats) -> 3:2 (3 beats) for real group beating
  const superPos = ((beatIdx % 12) + 12) % 12;
  if (superPos < 4) return { cyclePos: superPos, cycleLen: 4 };
  if (superPos < 9) return { cyclePos: superPos - 4, cycleLen: 5 };
  return { cyclePos: superPos - 9, cycleLen: 3 };
}

export function buildBeatDescriptor(
  beatIdx: number,
  currStart: number,
  params: EcgParameters
): BeatEvent {
  const rId = params.rhythmId;
  const hr = Math.max(15, params.heartRate);
  const baseRr = 60 / hr;

  const rNoise1 = hashNoise(beatIdx * 17 + 3);
  const rNoise2 = hashNoise(beatIdx * 31 + 11);

  const respMod =
    params.variantMod === 'nonresp_sinus_arrhythmia'
      ? 0.14 * Math.sin(beatIdx * 1.9 + 0.5) + 0.09 * rNoise2
      : rId === 'sinus_arrhythmia'
      ? 0.16 * Math.sin(2 * Math.PI * 0.22 * currStart)
      : params.variability * 0.08 * Math.sin(2 * Math.PI * 0.25 * currStart);

  const irregFactor =
    rId === 'wpw_afib'
      ? Math.max(0.45, Math.min(0.75, params.rrRegularity || 0.56))
      : rId === 'afib' || rId === 'ashman_phenomenon'
      ? Math.max(0.34, Math.min(0.65, params.rrRegularity || 0.44))
      : rId === 'vt_poly' || rId === 'torsades' || rId === 'cpvt'
      ? Math.max(0.14, params.rrRegularity || 0.20)
      : rId === 'frederick_syndrome'
      ? 0
      : params.rrRegularity;

  const jitter =
    rId === 'wpw_afib'
      ? rNoise1 * irregFactor * 0.62 + 0.14 * rNoise2 + respMod
      : rNoise1 * irregFactor * 0.45 + respMod;
  let rr = baseRr * (1 + jitter);

  const hasCustomEctopic = params.ectopicType !== 'none' && params.ectopicRate > 0;
  const organicMode = params.variability > 0 || params.rrRegularity > 0;

  // 5-beat epoch for non-mechanical isolated PAC / PJC / PVC / polymorphic PVC / R-on-T / blocked PAC
  const epoch5 = Math.floor(beatIdx / 5);
  const pos5 = ((beatIdx % 5) + 5) % 5;
  const slot5 = 1 + epochInt(epoch5, 9, 3); // 1, 2, or 3
  const coupling5 =
    rId === 'pvc_r_on_t'
      ? 0.43 + 0.04 * (0.5 + 0.5 * hashNoise(epoch5 * 53 + 7))
      : 0.59 + 0.13 * (0.5 + 0.5 * hashNoise(epoch5 * 53 + 7));

  // 6-beat epoch for pauses & SA blocks
  const epoch6 = Math.floor(beatIdx / 6);
  const pos6 = ((beatIdx % 6) + 6) % 6;
  const pauseSlot6 = 1 + epochInt(epoch6, 21, 4); // 1..4

  // 10-beat epoch for NSVT bursts (variable 3-5 beat runs)
  const epoch10 = Math.floor(beatIdx / 10);
  const pos10 = ((beatIdx % 10) + 10) % 10;
  const nsvtStart = 2 + epochInt(epoch10, 41, 2); // 2 or 3
  const nsvtLen = 3 + epochInt(epoch10, 67, 3); // 3, 4, or 5 beats

  const pos7 = ((beatIdx % 7) + 7) % 7;
  const pos4 = ((beatIdx % 4) + 4) % 4;
  const pos8 = ((beatIdx % 8) + 8) % 8;
  const isBigeminyPvc = rId === 'ventricular_bigeminy' && ((beatIdx % 2) + 2) % 2 === 1;
  const isBigeminySinus = rId === 'ventricular_bigeminy' && ((beatIdx % 2) + 2) % 2 === 0;
  const isTrigeminyPvc = rId === 'ventricular_trigeminy' && ((beatIdx % 3) + 3) % 3 === 2;
  const isTrigeminyPre = rId === 'ventricular_trigeminy' && ((beatIdx % 3) + 3) % 3 === 1;
  const isVentQuadrigeminyPre = rId === 'ventricular_quadrigeminy' && pos4 === 2;
  const isVentQuadrigeminyPvc = rId === 'ventricular_quadrigeminy' && pos4 === 3;
  const isParasystolePvc = rId === 'ventricular_parasystole' && (pos8 === 1 || pos8 === 4);
  const isParasystoleFusion = rId === 'ventricular_parasystole' && pos8 === 7;
  const isAfibPostConvAfibPhase = rId === 'afib_post_conversion_pause' && pos7 <= 4;
  const isRateDependentLbbbBeat = rId === 'rate_dependent_lbbb' && pos8 >= 4;
  const isCoupletPre = rId === 'ventricular_couplet' && ((beatIdx % 6) + 6) % 6 === 1;
  const isCoupletFirst = rId === 'ventricular_couplet' && ((beatIdx % 6) + 6) % 6 === 2;
  const isCoupletSecond = rId === 'ventricular_couplet' && ((beatIdx % 6) + 6) % 6 === 3;
  const isTripletMod = params.variantMod === 'ventricular_triplet';
  const isTripletPre = isTripletMod && pos7 === 1;
  const isTripletPvc1 = isTripletMod && pos7 === 2;
  const isTripletPvc2 = isTripletMod && pos7 === 3;
  const isTripletPvc3 = isTripletMod && pos7 === 4;
  const isAtrialBigeminyMod =
    rId === 'atrial_bigeminy' || params.variantMod === 'atrial_bigeminy';
  const isAtrialBigeminySinus = isAtrialBigeminyMod && ((beatIdx % 2) + 2) % 2 === 0;
  const isAtrialBigeminyPac = isAtrialBigeminyMod && ((beatIdx % 2) + 2) % 2 === 1;
  const isAtrialTrigeminyMod =
    rId === 'atrial_trigeminy' || params.variantMod === 'atrial_trigeminy';
  const isAtrialTrigeminyPre = isAtrialTrigeminyMod && ((beatIdx % 3) + 3) % 3 === 1;
  const isAtrialTrigeminyPac = isAtrialTrigeminyMod && ((beatIdx % 3) + 3) % 3 === 2;
  const isAtrialQuadrigeminyPre = rId === 'atrial_quadrigeminy' && pos4 === 2;
  const isAtrialQuadrigeminyPac = rId === 'atrial_quadrigeminy' && pos4 === 3;
  const isBlockedAtrialBigeminySinus =
    rId === 'blocked_atrial_bigeminy' && ((beatIdx % 2) + 2) % 2 === 0;
  const isBlockedAtrialBigeminyPac =
    rId === 'blocked_atrial_bigeminy' && ((beatIdx % 2) + 2) % 2 === 1;
  const isNsvtBurst = rId === 'nsvt' && pos10 >= nsvtStart && pos10 < nsvtStart + nsvtLen;

  const isIsoPvcRhythm =
    rId === 'pvc' ||
    rId === 'pvc_polymorphic' ||
    rId === 'pvc_r_on_t' ||
    rId === 'andersen_tawil' ||
    rId === 'chagas_cardiomyopathy';
  const isIsoPacRhythm = rId === 'pac' || rId === 'blocked_pac' || rId === 'pac_aberrant_rbbb';
  const isIsoPjcRhythm = rId === 'pjc';
  const isAshmanAberrant = rId === 'ashman_phenomenon' && pos6 === 3;
  const isDoubleFireSecond = rId === 'dual_av_nodal_double_fire' && ((beatIdx % 2) + 2) % 2 === 1;
  const isPhase3Aberrant = rId === 'phase3_aberrancy' && (pos6 === 2 || pos6 === 3);
  const isPhase4Aberrant = rId === 'phase4_aberrancy' && pos6 === 3;
  const isWpwPreexcited = rId === 'wpw_intermittent' && ((beatIdx % 2) + 2) % 2 === 0;
  const isInterpolatedPre = rId === 'interpolated_pvc' && pos6 === 1;
  const isInterpolatedPvc = rId === 'interpolated_pvc' && pos6 === 2;

  const isScheduledIsoPvc = isIsoPvcRhythm && pos5 === slot5;
  const isPreIsoPvc = isIsoPvcRhythm && pos5 === slot5 - 1;
  const isScheduledIsoPac = isIsoPacRhythm && !isAtrialBigeminyMod && !isAtrialTrigeminyMod && pos5 === slot5;
  const isPreIsoPac = isIsoPacRhythm && !isAtrialBigeminyMod && !isAtrialTrigeminyMod && pos5 === slot5 - 1;
  const isPacAberrantRbbb = rId === 'pac_aberrant_rbbb' && isScheduledIsoPac;
  const isScheduledIsoPjc = isIsoPjcRhythm && pos5 === slot5;
  const isPreIsoPjc = isIsoPjcRhythm && pos5 === slot5 - 1;

  // User-injected ectopics on any sinus/base rhythm via slider
  const injectedEctopicSlot = 1 + epochInt(epoch5, 97, 3);
  const triggerInjected =
    hasCustomEctopic &&
    !isIsoPvcRhythm &&
    !isIsoPacRhythm &&
    !isIsoPjcRhythm &&
    !isTripletMod &&
    !isAtrialBigeminyMod &&
    !isAtrialTrigeminyMod &&
    rId !== 'atrial_quadrigeminy' &&
    rId !== 'ventricular_quadrigeminy' &&
    rId !== 'ventricular_parasystole' &&
    rId !== 'blocked_atrial_bigeminy' &&
    Math.abs(hashNoise(epoch5 * 83 + 13)) < Math.min(0.95, params.ectopicRate * 1.9);
  const isInjectedBeat = triggerInjected && pos5 === injectedEctopicSlot;
  const isPreInjected = triggerInjected && pos5 === injectedEctopicSlot - 1;

  const isPreEctopicShort =
    isBigeminySinus ||
    isTrigeminyPre ||
    isVentQuadrigeminyPre ||
    isCoupletPre ||
    isTripletPre ||
    isAtrialBigeminySinus ||
    isAtrialTrigeminyPre ||
    isAtrialQuadrigeminyPre ||
    isBlockedAtrialBigeminySinus ||
    isPreIsoPvc ||
    isPreIsoPac ||
    isPreIsoPjc ||
    isPreInjected;

  const isEctopicPvc =
    isBigeminyPvc ||
    isTrigeminyPvc ||
    isVentQuadrigeminyPvc ||
    isParasystolePvc ||
    isCoupletFirst ||
    isCoupletSecond ||
    isTripletPvc1 ||
    isTripletPvc2 ||
    isTripletPvc3 ||
    isNsvtBurst ||
    isScheduledIsoPvc ||
    isInterpolatedPvc ||
    (isInjectedBeat && params.ectopicType === 'pvc');

  const isEctopicPac =
    isAtrialBigeminyPac ||
    isAtrialTrigeminyPac ||
    isAtrialQuadrigeminyPac ||
    isBlockedAtrialBigeminyPac ||
    isScheduledIsoPac ||
    (isInjectedBeat && params.ectopicType === 'pac');

  const isEctopicPjc = isScheduledIsoPjc;

  if (isPreEctopicShort) {
    // Preceding sinus beat shortened -> coupled ectopic beat genuinely fires early
    rr =
      rId === 'blocked_pac'
        ? baseRr * (0.52 + 0.06 * Math.abs(hashNoise(epoch5 * 19)))
        : isBlockedAtrialBigeminySinus
        ? baseRr * 0.56
        : isBigeminySinus ||
          isTrigeminyPre ||
          isVentQuadrigeminyPre ||
          isAtrialBigeminySinus ||
          isAtrialTrigeminyPre ||
          isAtrialQuadrigeminyPre
        ? baseRr * (0.70 + (organicMode ? 0.04 * rNoise2 : 0))
        : isCoupletPre || isTripletPre
        ? baseRr * 0.65
        : baseRr * coupling5;
  } else if (isBlockedAtrialBigeminyPac) {
    rr = baseRr * 1.44;
  } else if (isBigeminyPvc || isTrigeminyPvc || isVentQuadrigeminyPvc || isCoupletSecond || isTripletPvc3) {
    // Full compensatory pause after ventricular ectopy
    rr = baseRr * (1.28 + (organicMode ? 0.05 * rNoise2 : 0));
  } else if (isCoupletFirst || isTripletPvc1 || isTripletPvc2) {
    rr = baseRr * 0.54;
  } else if (isAtrialBigeminyPac || isAtrialTrigeminyPac || isAtrialQuadrigeminyPac) {
    rr = baseRr * (1.18 + (organicMode ? 0.04 * rNoise2 : 0));
  } else if (rId === 'ventricular_parasystole') {
    if (pos8 === 0) rr = baseRr * 0.62;
    else if (pos8 === 1) rr = baseRr * 1.38;
    else if (pos8 === 3) rr = baseRr * 0.78;
    else if (pos8 === 4) rr = baseRr * 1.22;
    else if (pos8 === 6) rr = baseRr * 0.94;
    else if (pos8 === 7) rr = baseRr * 1.06;
    else rr = baseRr;
  } else if (rId === 'afib_post_conversion_pause') {
    if (pos7 === 0) rr = Math.max(0.32, baseRr * 0.56);
    else if (pos7 === 1) rr = baseRr * 0.84;
    else if (pos7 === 2) rr = Math.max(0.32, baseRr * 0.48);
    else if (pos7 === 3) rr = baseRr * 0.74;
    else if (pos7 === 4) rr = baseRr * 2.28;
    else rr = baseRr;
  } else if (rId === 'rate_dependent_lbbb') {
    rr = isRateDependentLbbbBeat ? Math.max(0.34, baseRr * 0.72) : baseRr * 1.16;
  } else if (isNsvtBurst) {
    rr = Math.max(0.30, baseRr * (0.42 + 0.05 * rNoise1));
  } else if (rId === 'nsvt' && pos10 === nsvtStart + nsvtLen) {
    rr = baseRr * 1.38;
  } else if (isScheduledIsoPvc || (isInjectedBeat && params.ectopicType === 'pvc')) {
    // Compensatory pause: R_pre-PVC + R_post-PVC = 2.0 * baseRr
    rr = baseRr * (2.0 - coupling5);
  } else if (isScheduledIsoPac || (isInjectedBeat && params.ectopicType === 'pac')) {
    // Non-compensatory pause after PAC (resets SA node)
    rr = rId === 'blocked_pac' ? baseRr * 1.54 : baseRr * (1.16 + 0.08 * Math.abs(rNoise2));
  } else if (isScheduledIsoPjc) {
    // Non-compensatory/reset pause after premature junctional complex
    rr = baseRr * (1.18 + 0.09 * Math.abs(rNoise2));
  } else if (isInterpolatedPre) {
    rr = baseRr * 0.49;
  } else if (isInterpolatedPvc) {
    // Interpolated PVC fits strictly between two sinus beats (0.49 + 0.51 = 1.00 * baseRr)
    rr = baseRr * 0.51;
  } else if (rId === 'sinus_pause' && pos6 === pauseSlot6) {
    rr = baseRr * (2.18 + 0.42 * Math.abs(hashNoise(epoch6 * 17)));
  } else if ((rId === 'sinoatrial_block' || rId === 'sinoatrial_block_type2') && pos6 === pauseSlot6) {
    // Exact 2x exit block pause
    rr = baseRr * 2.0;
  } else if (rId === 'dual_av_nodal_double_fire') {
    // Paired 1 P : 2 QRS response (fast pathway beat -> slow pathway beat -> longer pause before next sinus P)
    rr = isDoubleFireSecond ? Math.max(0.56, baseRr * 0.62) : Math.max(0.36, baseRr * 0.38);
  } else if (rId === 'phase3_aberrancy') {
    if (pos6 === 1 || pos6 === 2) rr = Math.max(0.32, baseRr * 0.68);
    else rr = baseRr * 1.12;
  } else if (rId === 'phase4_aberrancy' && pos6 === 2) {
    rr = baseRr * 1.56;
  } else if (rId === 'pacemaker_oversensing' && pos5 === slot5) {
    rr = baseRr * (1.92 + 0.25 * Math.abs(rNoise2));
  } else if (rId === 'sick_sinus' || rId === 'sick_sinus_tachy_brady') {
    const sCycle = ((beatIdx % 7) + 7) % 7;
    if (sCycle <= 2) rr = Math.max(0.36, baseRr * (rId === 'sick_sinus_tachy_brady' ? 0.46 : 0.50) + baseRr * 0.06 * rNoise1);
    else if (sCycle === 3) rr = baseRr * ((rId === 'sick_sinus_tachy_brady' ? 2.22 : 2.08) + 0.22 * Math.abs(rNoise2));
    else rr = baseRr * ((rId === 'sick_sinus_tachy_brady' ? 1.24 : 1.16) + 0.08 * rNoise1);
  } else if (rId === 'frederick_syndrome') {
    rr = baseRr;
  } else if (rId === 'agonal_rhythm') {
    rr = baseRr * (1 + rNoise1 * 0.28);
  } else if (rId === 'pea') {
    rr = baseRr * (1 + rNoise1 * 0.14);
  } else if (rId === 'aflutter') {
    rr = baseRr;
  } else if (rId === 'aflutter_variable') {
    // Variable 2:1 / 4:1 / 3:1 AV conduction synchronized to 300 bpm (0.20s) F-waves
    const ratios = [2, 4, 3, 2, 3, 4];
    const ratio = ratios[((beatIdx % ratios.length) + ratios.length) % ratios.length];
    rr = ratio * 0.20 * (95 / hr);
  } else if (rId === 'aflutter_atypical') {
    rr = baseRr * (beatIdx % 3 === 1 ? 0.84 : 1.12);
  } else if (rId === 'ashman_phenomenon') {
    if (pos6 === 1) {
      rr = baseRr * (1.48 + 0.08 * Math.abs(rNoise2));
    } else if (pos6 === 2) {
      rr = Math.max(0.32, baseRr * (0.54 + 0.04 * Math.abs(rNoise1)));
    } else if (pos6 === 3) {
      rr = baseRr * (1.06 + 0.18 * rNoise2);
    }
  }

  rr = Math.max(rId === 'wpw_afib' ? 0.20 : 0.22, Math.min(3.8, rr));

  let isDroppedQrs = false;
  let prMs = params.prIntervalMs;

  if (rId === 'avb_2_mobitz1') {
    const { cyclePos, cycleLen } = getWenckebachCycle(beatIdx, organicMode);
    const deltasByLen: Record<number, number[]> = {
      3: [0, 72, 72],
      4: [0, 65, 100, 100],
      5: [0, 56, 92, 114, 114],
    };
    const deltas = deltasByLen[cycleLen] ?? [0, 65, 100, 100];
    prMs = params.prIntervalMs + (deltas[cyclePos] ?? 0);
    if (cyclePos === cycleLen - 1) {
      isDroppedQrs = true;
    }
  } else if (rId === 'avb_2_2to1' || rId === 'pat_with_block' || rId === 'digitalis_toxicity') {
    if (((beatIdx % 2) + 2) % 2 === 1) {
      isDroppedQrs = true;
    }
  } else if (rId === 'avb_2_mobitz2') {
    const m2Slot = organicMode ? 1 + epochInt(epoch5, 33, 3) : 2;
    const m2Pos = organicMode ? pos5 : ((beatIdx % 3) + 3) % 3;
    if (m2Pos === m2Slot) {
      isDroppedQrs = true;
    }
  } else if (rId === 'atach_variable') {
    if (((beatIdx % 3) + 3) % 3 === 2) {
      isDroppedQrs = true;
    }
  } else if (rId === 'avb_2_advanced') {
    if (((beatIdx % 3) + 3) % 3 !== 0) {
      isDroppedQrs = true;
    }
  } else if (rId === 'mat' || rId === 'wandering_pacemaker') {
    prMs = Math.max(105, Math.min(220, params.prIntervalMs + Math.round(rNoise2 * 42)));
  } else if ((rId === 'blocked_pac' && isScheduledIsoPac) || isBlockedAtrialBigeminyPac) {
    isDroppedQrs = true;
  } else if (rId === 'interpolated_pvc' && pos6 === 3) {
    // Concealed retrograde AV conduction slightly prolongs post-interpolated PR
    prMs = Math.min(280, params.prIntervalMs + 36);
  } else if (rId === 'wpw_intermittent') {
    prMs = isWpwPreexcited ? Math.min(114, params.prIntervalMs) : Math.max(156, params.prIntervalMs + 48);
  } else if (isParasystoleFusion) {
    prMs = Math.max(105, params.prIntervalMs - 40);
  }

  let pacemakerBeatMode: BeatEvent['pacemakerBeatMode'];
  if (rId === 'pacemaker_fusion') {
    const pos4 = ((beatIdx % 4) + 4) % 4;
    if (pos4 === 0) {
      pacemakerBeatMode = 'intrinsic';
      rr = baseRr * 0.94;
    } else if (pos4 === 1) {
      pacemakerBeatMode = 'pseudofusion';
      rr = baseRr * 1.0;
    } else if (pos4 === 2) {
      pacemakerBeatMode = 'fusion';
      prMs = Math.max(105, params.prIntervalMs - 24);
      rr = baseRr * 1.03;
    } else {
      pacemakerBeatMode = 'paced';
      prMs = Math.max(95, params.prIntervalMs - 45);
      rr = baseRr * 1.03;
    }
  }

  if (rId === 'pacemaker_failure_capture' && ((beatIdx % 3) + 3) % 3 === 2) {
    isDroppedQrs = true;
  }
  if (rId === 'pacemaker_oversensing' && pos5 === slot5) {
    isDroppedQrs = true;
  }

  const isPacedMode =
    rId === 'pacemaker' ||
    rId === 'pacemaker_aai' ||
    rId === 'pacemaker_ddd' ||
    rId === 'pacemaker_crt' ||
    rId === 'pacemaker_pmt' ||
    rId === 'pacemaker_runaway' ||
    rId === 'pacemaker_failure_capture' ||
    (rId === 'pacemaker_fusion' && pacemakerBeatMode !== 'intrinsic') ||
    (rId === 'pacemaker_oversensing' && pos5 !== slot5);

  const isPostEctopic =
    (!isEctopicPvc &&
      !isEctopicPac &&
      !isEctopicPjc &&
      ((isIsoPvcRhythm && pos5 === slot5 + 1) ||
        (rId === 'interpolated_pvc' && pos6 === 3) ||
        (rId === 'ventricular_bigeminy' && ((beatIdx % 2) + 2) % 2 === 0) ||
        (rId === 'ventricular_trigeminy' && ((beatIdx % 3) + 3) % 3 === 0) ||
        (rId === 'ventricular_quadrigeminy' && pos4 === 0) ||
        (rId === 'ventricular_parasystole' && (pos8 === 2 || pos8 === 5)) ||
        (rId === 'ventricular_couplet' && ((beatIdx % 6) + 6) % 6 === 4))) ||
    false;

  const ectopicFocusIndex = isEctopicPvc
    ? rId === 'pvc_polymorphic' || rId === 'andersen_tawil'
      ? Math.abs(epoch5) % 3
      : 0
    : undefined;

  return {
    index: beatIdx,
    startTimeSec: currStart,
    durationSec: rr,
    isDroppedQrs,
    isPvc: isEctopicPvc,
    isPac: isEctopicPac,
    isPjc: isEctopicPjc,
    isAshmanAberrant,
    isDoubleFireSecond,
    isPhase3Aberrant,
    isPhase4Aberrant,
    isPacAberrantRbbb,
    isWpwPreexcited,
    isRateDependentLbbb: isRateDependentLbbbBeat,
    isFusionParasystole: isParasystoleFusion,
    isAfibPhase: isAfibPostConvAfibPhase,
    isPostEctopic,
    ectopicFocusIndex,
    prMs,
    pacemakerSpike: isPacedMode,
    pacemakerBeatMode,
  };
}

let lastWindowCache: {
  params: EcgParameters;
  prev: BeatEvent | null;
  curr: BeatEvent;
  next: BeatEvent;
} | null = null;

export function getBeatWindowAtTime(
  tSec: number,
  params: EcgParameters
): {
  prev: BeatEvent | null;
  curr: BeatEvent;
  next: BeatEvent;
} {
  if (lastWindowCache && lastWindowCache.params === params) {
    if (tSec >= lastWindowCache.curr.startTimeSec && tSec < lastWindowCache.next.startTimeSec) {
      return { prev: lastWindowCache.prev, curr: lastWindowCache.curr, next: lastWindowCache.next };
    }
    if (
      tSec >= lastWindowCache.next.startTimeSec &&
      tSec < lastWindowCache.next.startTimeSec + lastWindowCache.next.durationSec
    ) {
      const nextAfter = buildBeatDescriptor(
        lastWindowCache.next.index + 1,
        lastWindowCache.next.startTimeSec + lastWindowCache.next.durationSec,
        params
      );
      lastWindowCache = {
        params,
        prev: lastWindowCache.curr,
        curr: lastWindowCache.next,
        next: nextAfter,
      };
      return { prev: lastWindowCache.prev, curr: lastWindowCache.curr, next: lastWindowCache.next };
    }
  }

  const hr = Math.max(15, params.heartRate);
  const baseRr = 60 / hr;

  const chunkSec = 60;
  const chunkIdx = Math.floor(Math.max(0, tSec) / chunkSec);
  const anchorTime = chunkIdx * chunkSec;

  let currStart = anchorTime;
  let beatIdx = Math.floor(anchorTime / baseRr);
  let prevBeat: BeatEvent | null = null;
  let safety = 0;

  while (safety < 500) {
    const beat = buildBeatDescriptor(beatIdx, currStart, params);
    const nextStart = currStart + beat.durationSec;
    if (nextStart > tSec || safety === 499) {
      const nextBeat = buildBeatDescriptor(beatIdx + 1, nextStart, params);
      lastWindowCache = { params, prev: prevBeat, curr: beat, next: nextBeat };
      return { prev: prevBeat, curr: beat, next: nextBeat };
    }
    prevBeat = beat;
    currStart = nextStart;
    beatIdx++;
    safety++;
  }

  const fallback = buildBeatDescriptor(beatIdx, tSec, params);
  const nextBeat = buildBeatDescriptor(beatIdx + 1, tSec + fallback.durationSec, params);
  lastWindowCache = { params, prev: prevBeat, curr: fallback, next: nextBeat };
  return {
    prev: prevBeat,
    curr: fallback,
    next: nextBeat,
  };
}

export function getBeatAtTime(
  tSec: number,
  params: EcgParameters
): {
  beat: BeatEvent;
  prevBeatStart: number;
  atrialPhaseTime: number;
} {
  const { curr } = getBeatWindowAtTime(tSec, params);
  return {
    beat: curr,
    prevBeatStart: curr.startTimeSec,
    atrialPhaseTime: tSec,
  };
}

export function hasNoPrecedingSinusP(
  rId: RhythmId,
  isPvc: boolean,
  isPjc = false,
  isAfibPhase = false
): boolean {
  return (
    isAfibPhase ||
    rId === 'afib' ||
    rId === 'wpw_afib' ||
    rId === 'ashman_phenomenon' ||
    rId === 'frederick_syndrome' ||
    rId === 'aflutter' ||
    rId === 'aflutter_variable' ||
    rId === 'aflutter_atypical' ||
    rId === 'avb_3' ||
    rId === 'trifascicular_complete' ||
    rId === 'av_dissociation_isorhythmic' ||
    rId === 'svt' ||
    rId === 'avnrt' ||
    rId === 'avrt' ||
    rId === 'pjrt_coumel' ||
    rId === 'avrt_antidromic' ||
    rId === 'narrow_regular_tachy' ||
    rId === 'vt_mono' ||
    rId === 'vt_fascicular_verapamil' ||
    rId === 'fascicular_vt_anterior' ||
    rId === 'vt_outflow_tract' ||
    rId === 'bidirectional_vt' ||
    rId === 'cpvt' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    rId === 'ventricular_escape' ||
    rId === 'riva' ||
    rId === 'agonal_rhythm' ||
    rId === 'junctional_escape' ||
    rId === 'accelerated_junctional' ||
    rId === 'junctional_tachy' ||
    rId === 'junctional_ectopic_tachy' ||
    rId === 'pacemaker_runaway' ||
    rId === 'vt_poly' ||
    rId === 'torsades' ||
    rId === 'hyperkalemia_sinoventricular' ||
    rId === 'hyperkalemia_pre_sinusoidal' ||
    rId === 'hyperkalemia_sine_wave' ||
    isPvc ||
    isPjc
  );
}

export function computeBeatQrsCenterOffsetSec(beat: BeatEvent, params: EcgParameters): number {
  const rId = params.rhythmId;
  if (rId === 'vt_poly' || rId === 'torsades') {
    const hShift = hashNoise(beat.index * 91 + 29);
    return beat.durationSec * (0.34 + 0.06 * hShift);
  }
  const noPrecedingSinusP =
    hasNoPrecedingSinusP(rId, beat.isPvc, Boolean(beat.isPjc), Boolean(beat.isAfibPhase)) ||
    Boolean(beat.isDoubleFireSecond);
  const pOnset = 0.045;
  const prSec = Math.min(beat.prMs / 1000, Math.max(0.085, beat.durationSec * 0.48));
  return noPrecedingSinusP ? Math.min(0.11, beat.durationSec * 0.28) : pOnset + prSec + 0.024;
}

export function getBeatQrsPeakTimeSec(beat: BeatEvent, params: EcgParameters): number | null {
  const rId = params.rhythmId;
  if (
    rId === 'asystole' ||
    rId === 'vfib' ||
    params.heartRate <= 0 ||
    beat.isDroppedQrs ||
    beat.index < 0
  ) {
    return null;
  }
  return beat.startTimeSec + computeBeatQrsCenterOffsetSec(beat, params);
}

export function getQrsPeakTimesInRange(
  startSec: number,
  endSec: number,
  params: EcgParameters
): number[] {
  const rId = params.rhythmId;
  if (endSec <= startSec || rId === 'asystole' || rId === 'vfib' || params.heartRate <= 0) {
    return [];
  }

  const anchorT = Math.max(0, startSec - 0.6);
  const win = getBeatWindowAtTime(anchorT, params);
  const peaks: number[] = [];

  let beat: BeatEvent = win.prev ?? win.curr;
  let safety = 0;
  while (beat.startTimeSec <= endSec + 0.25 && safety < 256) {
    const peakT = getBeatQrsPeakTimeSec(beat, params);
    if (peakT !== null && peakT > startSec && peakT <= endSec) {
      peaks.push(peakT);
    }
    beat = buildBeatDescriptor(beat.index + 1, beat.startTimeSec + beat.durationSec, params);
    safety++;
  }

  if (rId === 'pacemaker_failure_sense') {
    const pacePeriod = 1.034;
    const paceOffset = 0.28;
    const kMin = Math.max(0, Math.floor((startSec - 0.2 - paceOffset) / pacePeriod));
    const kMax = Math.ceil((endSec + 0.1 - paceOffset) / pacePeriod);
    for (let idx = kMin; idx <= kMax; idx++) {
      const tSpike = idx * pacePeriod + paceOffset;
      if (tSpike < 0) continue;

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
        const pacePeak = tSpike + 0.072;
        if (pacePeak > startSec && pacePeak <= endSec) {
          peaks.push(pacePeak);
        }
      }
    }
    peaks.sort((a, b) => a - b);
  }

  return peaks;
}

export function getRhythmDisplayLabel(id: RhythmId): string {
  const labels: Record<RhythmId, string> = {
    // A. Sinusales
    nsr: 'Ritmo Sinusal Normal',
    sinus_brady: 'Bradicardia Sinusal',
    sinus_tachy: 'Taquicardia Sinusal',
    sinus_arrhythmia: 'Arritmia Sinusal Respiratoria',
    sinus_pause: 'Pausa / Paro Sinusal',
    sinoatrial_block: 'Bloqueo Sinoauricular (Salida)',
    sick_sinus: 'Síndrome del Nodo Sinusal Enfermo',
    wandering_pacemaker: 'Marcapasos Auricular Migratorio',
    inappropriate_sinus_tachy: 'Taquicardia Sinusal Inapropiada (TSI)',
    ectopic_atrial_rhythm: 'Ritmo Auricular Ectópico (Foco Auricular Bajo)',
    // B. Supraventriculares
    pac: 'Extrasístoles Auriculares (EA)',
    blocked_pac: 'Extrasístole Auricular Bloqueada',
    atach: 'Taquicardia Auricular Focal',
    atach_variable: 'Taquicardia Auricular con Conducción Variable',
    pat_with_block: 'Taquicardia Auricular Paroxística con Bloqueo 2:1',
    mat: 'Taquicardia Auricular Multifocal',
    aflutter: 'Flutter Auricular Típico',
    aflutter_variable: 'Flutter Auricular con Conducción AV Variable',
    aflutter_atypical: 'Flutter Auricular Atípico',
    afib: 'Fibrilación Auricular',
    ashman_phenomenon: 'Fenómeno de Ashman (FA con Aberrancia de BRD)',
    wpw_afib: 'Fibrilación Auricular Preexcitada (WPW)',
    avnrt: 'Taquicardia por Reentrada Nodal AV (TRNAV)',
    avrt: 'Taquicardia por Reentrada AV Ortodrómica (TRAV)',
    pjrt_coumel: 'Taquicardia Reciprocante Permanente de la Unión (Coumel / PJRT)',
    avrt_antidromic: 'Taquicardia por Reentrada AV Antidrómica (TRAV Preexcitada)',
    svt: 'Taquicardia Supraventricular Paroxística',
    narrow_regular_tachy: 'Taquicardia Regular de QRS Estrecho',
    junctional_escape: 'Ritmo de Escape de la Unión',
    accelerated_junctional: 'Ritmo de la Unión Acelerado',
    junctional_tachy: 'Taquicardia de la Unión',
    pjc: 'Extrasístoles de la Unión AV (Complejo Nodal Prematuro)',
    // C. Ventriculares
    pvc: 'Extrasístoles Ventriculares (EV)',
    pvc_polymorphic: 'Extrasístoles Ventriculares Polimórficas (Multifocales)',
    pvc_r_on_t: 'Fenómeno R-sobre-T (Extrasístole Ventricular Precoz)',
    interpolated_pvc: 'Extrasístole Ventricular Interpolada',
    ventricular_bigeminy: 'Bigeminismo Ventricular',
    ventricular_trigeminy: 'Trigeminismo Ventricular',
    ventricular_couplet: 'Parejas Ventriculares (Dupleta)',
    vt_mono: 'Taquicardia Ventricular Monomórfica',
    vt_fascicular_verapamil: 'TV Fascicular Idiopática (Belhassen Sensible a Verapamilo)',
    vt_outflow_tract: 'Taquicardia Ventricular del Tracto de Salida del VD (TSVD)',
    nsvt: 'Taquicardia Ventricular No Sostenida (TVNS)',
    vt_poly: 'Taquicardia Ventricular Polimórfica',
    bidirectional_vt: 'Taquicardia Ventricular Bidireccional',
    torsades: 'Torsades de Pointes',
    vfib: 'Fibrilación Ventricular',
    idioventricular: 'Ritmo Idioventricular',
    ventricular_escape: 'Ritmo de Escape Ventricular',
    riva: 'Ritmo Idioventricular Acelerado (RIVA)',
    wide_tachy: 'Taquicardia de QRS Ancho',
    // D. Bloqueos AV
    avb_1: 'Bloqueo AV de Primer Grado',
    avb_2_mobitz1: 'Bloqueo AV 2.º Grado Mobitz I (Wenckebach)',
    avb_2_mobitz2: 'Bloqueo AV 2.º Grado Mobitz II',
    avb_2_2to1: 'Bloqueo AV 2.º Grado Tipo 2:1',
    avb_2_advanced: 'Bloqueo AV de Segundo Grado Avanzado',
    avb_3: 'Bloqueo AV Completo (3.º Grado)',
    av_dissociation_isorhythmic: 'Disociación AV Isorrítmica',
    // E. Bloqueos de Rama y Conducción
    rbbb: 'Bloqueo de Rama Derecha (BRDHH)',
    incomplete_rbbb: 'Bloqueo Incompleto de Rama Derecha (BIRD)',
    lbbb: 'Bloqueo de Rama Izquierda (BRIHH)',
    lafb: 'Hemibloqueo Anterior Izquierdo (HBAI)',
    lpfb: 'Hemibloqueo Posterior Izquierdo (HBPI)',
    bifascicular_block: 'Bloqueo Bifascicular (BRD + HBAI)',
    trifascicular_block: 'Bloqueo Trifascicular',
    ivcd: 'Retraso Inespecífico de Conducción Intraventricular',
    wpw: 'Patrón / Síndrome de Wolff-Parkinson-White',
    interatrial_block_partial: 'Bloqueo Interauricular Parcial (1.er Grado · Bachmann)',
    mahaim_preexcitation: 'Preexcitación por Vía Atriofascicular (Fibras de Mahaim)',
    // F. Síndromes Coronarios e Isquemia
    subendocardial_ischemia: 'Isquemia Subendocárdica Difusa',
    lmca_avr_pattern: 'Patrón de Tronco Común Izquierdo (ST↑ aVR)',
    stemi_anteroseptal: 'IAMCEST Anteroseptal (Elevación ST V1–V3)',
    stemi_septal: 'IAMCEST Septal Aislado (Elevación ST V1–V2)',
    stemi_anterior: 'IAMCEST Anterior (Elevación ST V1–V4)',
    stemi_anterior_concave: 'SCACEST Anterior ST Cóncavo (V2–V4)',
    stemi_anterior_straight: 'SCACEST Anterior ST Recto / Plano (V2–V4)',
    stemi_high_j_straight: 'SCACEST Anterior Punto J Muy Ascendido y Recto (V1–V4)',
    stemi_high_j_plateau: 'SCACEST Anterior Punto J Muy Ascendido y Meseta (V1–V4)',
    stemi_high_j_concave: 'SCACEST Anteroseptal Punto J Muy Ascendido y Cóncavo (V1–V3)',
    stemi_high_j_convex: 'SCACEST Anterior Punto J Muy Ascendido y Convexo (V1–V4)',
    stemi_anterior_minimal: 'SCACEST Anterior Elevación Mínima del ST (~1 mm · V2–V4)',
    stemi_extensive_anterior: 'IAMCEST Anterior Extenso (V1–V6, I, aVL + Recíproco Inferior)',
    stemi_tombstone: 'IAMCEST en Lápida ("Tombstoning" Anterior)',
    stemi_anterolateral: 'IAMCEST Anterolateral Extenso (V1–V6, I, aVL)',
    stemi_high_lateral: 'IAMCEST Lateral Alto (I, aVL, V2)',
    stemi_inferior: 'IAMCEST Inferior (Elevación ST II, III, aVF)',
    stemi_inferior_concave: 'SCACEST Inferior ST Cóncavo (II, III, aVF)',
    stemi_inferior_straight: 'SCACEST Inferior ST Recto / Plano (II, III, aVF)',
    stemi_inferior_high_j_plateau: 'SCACEST Inferior Punto J Muy Ascendido y Meseta (II, III, aVF)',
    stemi_inferior_high_j_convex: 'SCACEST Inferior Punto J Muy Ascendido y Convexo (II, III, aVF)',
    stemi_inferior_minimal: 'SCACEST Inferior Elevación Mínima del ST (~1 mm · III/aVF)',
    stemi_inferolateral: 'IAMCEST Inferolateral (II, III, aVF, V5–V6)',
    stemi_lateral: 'IAMCEST Lateral (Elevación ST I, aVL, V5–V6)',
    stemi_low_lateral: 'IAMCEST Lateral Bajo Aislado (V5–V6)',
    stemi_apical: 'IAMCEST Apical / Anterior Distal (V3–V6)',
    stemi_posterior: 'Infarto Posterior (Espejo en V1–V3)',
    stemi_inferoposterior: 'IAMCEST Inferoposterior (II, III, aVF + Espejo V1–V3)',
    stemi_posterolateral: 'IAMCEST Posterolateral (I, aVL, V5–V6 + Espejo V1–V3)',
    atrial_infarction: 'Infarto Auricular Agudo (Criterios de Liu)',
    aslanger_pattern: 'Patrón de Aslanger (IAM Inferior + Multivaso)',
    rv_infarction: 'Infarto del Ventrículo Derecho',
    sgarbossa_lbbb: 'IAM sobre BRIHH (Criterios de Sgarbossa)',
    nstemi: 'SCASEST / Infarto sin Elevación del ST',
    nonspecific_st_t: 'Alteración Inespecífica ST-T (Ondas T Aplanadas)',
    subacute_stemi_qs: 'IAM Subagudo Evolucionado (QS + ST + T Invertida)',
    old_q_infarct: 'Infarto Previo Anterior (Ondas QS V1–V4)',
    old_q_inferior: 'Infarto Antiguo de Cara Inferior (Ondas Q II, III, aVF)',
    old_q_lateral: 'Infarto Antiguo Lateral (Ondas Q I, aVL, V5–V6)',
    ventricular_aneurysm: 'Aneurisma Ventricular Izquierdo Post-IAM',
    wellens_type_a: 'Patrón de Wellens Tipo A',
    wellens_type_b: 'Patrón de Wellens Tipo B',
    de_winter: 'Patrón de De Winter (Oclusión DA Proximal)',
    hyperacute_t: 'Ondas T Hiperagudas (Fase Hiperaguda)',
    prinzmetal_vasospasm: 'Angina Vasospástica de Prinzmetal',
    reperfusion_t_inversion: 'Isquemia Subepicárdica / Reperfusión (T Invertida)',
    // G. Síndromes y Patrones Especiales
    pericarditis: 'Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR)',
    pericarditis_stage2: 'Pericarditis Aguda Estadio II (ST Isoeléctrico + Aplanamiento T)',
    pericarditis_stage3: 'Pericarditis Aguda Estadio III (Inversión Difusa de Onda T)',
    pericarditis_stage4: 'Pericarditis Aguda Estadio IV (Resolución / Normalización T)',
    myopericarditis: 'Miopericarditis Aguda (Lesión Pericárdica + Compromiso Miocárdico)',
    spiked_helmet_sign: 'Signo del Casco Prusiano ("Spiked Helmet Sign")',
    brugada_type1: 'Patrón de Brugada Tipo 1',
    brugada_type2: 'Patrón de Brugada Tipo 2 (Silla de Montar)',
    long_qt: 'Síndrome de QT Largo',
    short_qt: 'Síndrome de QT Corto',
    early_repolarization: 'Repolarización Precoz Benigna',
    takotsubo: 'Miocardiopatía de Takotsubo',
    s1q3t3: 'Patrón S1Q3T3 (Sobrecarga Aguda del VD)',
    isolated_q3: 'Onda Q Aislada en DIII (Variante Posicional)',
    poor_r_progression: 'Pobre Progresión de Onda R (V1–V4)',
    electrical_alternans: 'Alternancia Eléctrica (Derrame / Taponamiento)',
    low_voltage_qrs: 'Bajo Voltaje QRS Difuso',
    low_voltage_limb: 'Bajo Voltaje Aislado en Miembros (< 5 mm)',
    amyloidosis_low_voltage: 'Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto)',
    copd_emphysema: 'EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria)',
    juvenile_t_wave: 'Patrón Juvenil Persistente de Onda T (V1–V3)',
    epsilon_waves: 'Ondas Épsilon (Displasia Arritmogénica del VD)',
    dextrocardia: 'Dextrocardia Verdadera (Situs Inversus)',
    lvh_strain: 'Hipertrofia Ventricular Izquierda con Sobrecarga',
    rvh: 'Hipertrofia Ventricular Derecha',
    lae: 'Crecimiento Auricular Izquierdo (P Mitral)',
    rae: 'Crecimiento Auricular Derecho (P Pulmonar)',
    lgl_syndrome: 'Síndrome de Lown-Ganong-Levine (LGL)',
    bayes_syndrome: 'Síndrome de Bayés (Bloqueo Interauricular Avanzado)',
    haissaguerre_syndrome: 'Síndrome de Haïssaguerre (Repolarización Precoz Maligna)',
    kounis_syndrome: 'Síndrome de Kounis (Infarto / Vasoespasmo Alérgico)',
    andersen_tawil: 'Síndrome de Andersen-Tawil (LQT7)',
    cerebral_t_waves: 'Síndrome Neurocardíaco (Ondas T Cerebrales)',
    // H. Electrolitos, Metabólicas y Fármacos
    hyperkalemia_mild: 'Hiperpotasemia Leve (Ondas T Picudas de Base Estrecha)',
    hyperkalemia_moderate: 'Hiperpotasemia Moderada (P Aplanada + PR Largo + QRS Limítrofe)',
    hyperkalemia: 'Hiperpotasemia Severa',
    hyperkalemia_sinoventricular: 'Hiperpotasemia Grave Sinoventricular (Sin P · QRS Ancho + T Picuda)',
    hyperkalemia_pre_sinusoidal: 'Hiperpotasemia Pre-Sinusoidal (Patrón Sinusoide Agudo)',
    hyperkalemia_sine_wave: 'Hiperpotasemia Extrema (Patrón Sinusoidal)',
    hypokalemia: 'Hipopotasemia (Onda U Prominente)',
    hypokalemia_flat_stt: 'Hipopotasemia (Línea Plana ST-T / Onda T Borrada)',
    hypokalemia_inverted_t: 'Hipopotasemia (Onda T Invertida + Onda U Prominente)',
    hypercalcemia: 'Hipercalcemia (Acortamiento QT)',
    hypocalcemia: 'Hipocalcemia (Prolongación ST/QT)',
    hypocalcemia_severe: 'Hipocalcemia Grave (QTc > 520 ms + Segmento ST Plano Prolongado)',
    hypomagnesemia: 'Hipomagnesemia',
    hypermagnesemia: 'Hipermagnesemia (Bloqueo AV + Ensanchamiento QRS)',
    hypothermia: 'Hipotermia (Onda J de Osborn)',
    hypothyroidism: 'Hipotiroidismo / Mixedema (Bradicardia + Bajo Voltaje + T Plana)',
    digitalis_effect: 'Efecto Digitálico (Cubeta Digitálica)',
    digitalis_toxicity: 'Intoxicación Digitálica (TA con Bloqueo 2:1 + Cubeta)',
    tca_toxicity: 'Toxicidad por Antidepresivos Tricíclicos (ATC)',
    ccb_bb_toxicity: 'Intoxicación por Betabloqueadores / Calcioantagonistas',
    metabolic_acidosis: 'Acidosis Metabólica Severa (Taquicardia + T Picuda)',
    // I. Paro y Marcapasos
    pacemaker: 'Marcapasos Ventricular (Modo VVI)',
    pacemaker_aai: 'Marcapasos Auricular (Modo AAI)',
    pacemaker_ddd: 'Marcapasos Bicameral Secuencial (Modo DDD)',
    pacemaker_crt: 'Marcapasos Biventricular / Resincronizador (TRC)',
    pacemaker_fusion: 'Latidos de Fusión y Pseudofusión de Marcapasos',
    pacemaker_failure_capture: 'Fallo de Captura de Marcapasos',
    pacemaker_failure_sense: 'Fallo de Sensado de Marcapasos (Infrasensado)',
    pacemaker_oversensing: 'Disfunción de Marcapasos (Sobresensado)',
    asystole: 'Asistolia',
    pea: 'Actividad Eléctrica Sin Pulso (AESP)',
    agonal_rhythm: 'Ritmo Agónico (Escape Terminal)',
    // J. Artefactos y Simulaciones
    artifact_motion: 'Artefacto por Movimiento / Temblor Muscular',
    artifact_ac_60hz: 'Interferencia Eléctrica de Red (60 Hz)',
    lead_reversal_la_ra: 'Inversión de Electrodos (Brazo Izq. / Brazo Der.)',
    lead_reversal_la_ll: 'Inversión de Electrodos (Brazo Izquierdo / Pierna Izquierda: LA ↔ LL)',
    lead_reversal_rl_flatline: 'Intercambio de Electrodo Neutro con Brazo Derecho (RA ↔ RL · Línea Plana en II)',
    artifact_loose_lead: 'Artefacto por Electrodo Suelto / Mal Contacto',
    // K. Ritmos y Patrones Adicionales
    atrial_infarction_isolated: 'Infarto Auricular Aislado (Signos de Liu)',
    brugada_phenocopy: 'Fenocopia de Brugada (Patrón Tipo 1 Reversible Extrínseco)',
    cabrera_chapman_lbbb: 'Signo de Cabrera y Chapman sobre BRIHH',
    cardiac_memory: 'Memoria Cardíaca (T Invertidas Profundas de Chatterjee)',
    chagas_cardiomyopathy: 'Miocardiopatía Chagásica Crónica',
    cpvt: 'Taquicardia Ventricular Polimórfica Catecolaminérgica (TVPC)',
    dressler_syndrome: 'Síndrome de Dressler (Pericarditis Tardía Post-Infarto)',
    dual_av_nodal_double_fire: 'Doble Respuesta Ventricular por Doble Vía Nodal AV',
    ebstein_anomaly: 'Anomalía de Ebstein (Ondas P del Himalaya + BRDHH Atípico)',
    fascicular_vt_anterior: 'Taquicardia Ventricular Fascicular Anterior Izquierda',
    frederick_syndrome: 'Síndrome de Frederick (FA + Bloqueo AV Completo)',
    hcm_septal: 'Miocardiopatía Hipertrófica Septal Asimétrica',
    hypercalcemia_severe: 'Hipercalcemia Severa (QT Corto + Onda J de Osborn)',
    hypokalemia_severe: 'Hipopotasemia Severa (Onda U Gigante y Descenso ST)',
    ischemia_circumferential_nstemi: 'SCASEST con Isquemia Subendocárdica Circunferencial Difusa',
    junctional_ectopic_tachy: 'Taquicardia Ectópica de la Unión (JET)',
    katz_wachtel: 'Signo de Katz-Wachtel (Hipertrofia Biventricular)',
    lbbb_incomplete: 'Bloqueo Incompleto de Rama Izquierda (BIRIHH)',
    pacemaker_pmt: 'Taquicardia Mediada por Marcapasos (PMT)',
    pacemaker_runaway: 'Marcapasos Desbocado ("Runaway Pacemaker")',
    phase3_aberrancy: 'Aberrancia de Conducción Fase 3 (Taquicardia-Dependiente)',
    phase4_aberrancy: 'Aberrancia de Conducción Fase 4 (Bradicardia-Dependiente)',
    sick_sinus_tachy_brady: 'Síndrome Bradicardia-Taquicardia (Nodo Sinusal Enfermo)',
    sinoatrial_block_type2: 'Bloqueo Sinoauricular de 2.º Grado Tipo II',
    sodium_channel_blocker_toxicity: 'Toxicidad por Bloqueadores de Canales de Sodio',
    stemi_biventricular: 'IAMCEST Biventricular (Inferior + Ventrículo Derecho)',
    stemi_circumflex_lateral: 'IAMCEST Lateral Aislado por Oclusión de Circunfleja',
    trifascicular_complete: 'Bloqueo Trifascicular Completo',
    ventricular_aneurysm_inferior: 'Aneurisma Ventricular Inferior Post-Infarto',
    wpw_intermittent: 'Preexcitación de Wolff-Parkinson-White Intermitente',
    // L. Ritmos y Patrones de Alto Voltaje Extremo
    hcm_apical: 'Miocardiopatía Hipertrófica Apical (Síndrome de Yamaguchi)',
    lvh_extreme_voltage: 'Estenosis Aórtica Severa / HVI de Voltaje Extremo (Sokolow ≥ 65 mm)',
    pompe_disease: 'Enfermedad de Pompe / Glucogenosis Cardíaca (QRS Gigantes + PR Corto)',
    athlete_high_voltage: 'Corazón de Atleta de Élite (Alto Voltaje Fisiológico + Repolarización Precoz)',
    rvh_extreme: 'Hipertensión Pulmonar Severa / HVD Extrema (R Gigante V1 + P Pulmonale)',
    // M. Variantes Cotidianas y Matices Clínicos Diarios
    hypokalemia_flat_st_no_u: 'Hipopotasemia (ST Plano Sin Onda U)',
    normal_male_pattern: 'Patrón Masculino Benigno en V2–V3 (Elevación Fisiológica del Punto J)',
    high_v1_v2_misplacement: 'Mala Colocación Alta de V1–V2 (2.º EIC · rSr\' y T Negativa)',
    pac_aberrant_rbbb: 'Extrasístole Auricular con Conducción Aberrante (Morfología BRDHH)',
    sinus_tachy_p_on_t: 'Taquicardia Sinusal con Fusión P-sobre-T (P-on-T)',
    atrial_bigeminy: 'Bigeminismo Auricular',
    atrial_trigeminy: 'Trigeminismo Auricular',
    isolated_t_inversion_diii_avl: 'Inversión Aislada de Onda T en DIII / aVL (Variante Posicional)',
    bifid_notched_t_wave: 'Onda T Bífida / Mellada (Fusión Parcial T–U Fisiológica)',
    early_precordial_transition: 'Transición Precordial Precoz (Rotación Antihoraria Fisiológica)',
    physiological_short_pr: 'PR Corto Aislado Fisiológico (Sin Onda Delta ni Taquicardias)',
    // N. SCASEST Aplanados y Trampas Cotidianas Adicionales
    nstemi_flat_t: 'SCASEST con Onda T Aplanada / ST Recto Sutil',
    nstemi_t_pseudonormalization: 'SCASEST con Pseudonormalización Aguda de Onda T',
    tachycardia_upsloping_st: 'Descenso del ST Ascendente Rápido por Taquicardia (J-Depression)',
    blocked_atrial_bigeminy: 'Bigeminismo Auricular Bloqueado (Pseudo-Bradicardia Sinusal)',
    avb1_extreme_p_on_t: 'Bloqueo AV de 1.º Grado Extremo con P Sobre T (PR > 320 ms)',
    precordial_v2_v4_swap: 'Intercambio de Electrodos Precordiales (V2 ↔ V4)',
    // O. Ritmos y Hallazgos Cotidianos Adicionales
    beta_blocker_therapeutic: 'Bradicardia Sinusal por Efecto Betabloqueante Terapéutico',
    pediatric_sinus_baseline: 'ECG Pediátrico / Adolescente Basal (Arritmia Sinusal + Eje Derecho + T Juvenil)',
    pregnancy_physiological_ecg: 'Cambios Fisiológicos del Embarazo en el ECG (Eje Horizontal + Q/T en DIII)',
    obesity_horizontal_axis: 'Obesidad / Elevación Diafragmática (Eje Horizontal + Voltaje Atenuado)',
    atrial_quadrigeminy: 'Cuadrigeminismo Auricular (3 Sinusales : 1 EA)',
    afib_post_conversion_pause: 'Fibrilación Auricular con Pausa Post-Conversión a Ritmo Sinusal',
    ventricular_quadrigeminy: 'Cuadrigeminismo Ventricular (3 Sinusales : 1 EV)',
    ventricular_parasystole: 'Parasistolia Ventricular (Acoplamiento Variable + Latidos de Fusión)',
    bifascicular_rbbb_lpfb: 'Bloqueo Bifascicular Posterior (BRDHH + Hemibloqueo Posterior Izquierdo)',
    rate_dependent_lbbb: 'Bloqueo de Rama Izquierda Frecuencia-Dependiente (Taquicardia-Dependiente)',
    lvh_voltage_only: 'Hipertrofia Ventricular Izquierda por Criterio de Voltaje Sin Sobrecarga',
    biauricular_enlargement: 'Crecimiento Biauricular (P Alta + Mellada Ancha / Bifásica V1)',
    s1s2s3_pattern: 'Patrón S1S2S3 (Ondas S Profundas en I, II y III)',
    clockwise_rotation_isolated: 'Rotación Horaria Aislada en Precordiales (Transición Tardía V5–V6)',
    drug_induced_mild_lqt: 'Prolongación Farmacológica Moderada del QTc (Fármacos Cotidianos)',
    artifact_baseline_wander: 'Artefacto por Oscilación de Línea de Base (Respiración / Gel Seco)',
    precordial_v1_v2_swap: 'Intercambio de Electrodos Precordiales (V1 ↔ V2)',
    mason_likar_limb_shift: 'Desviación de Eje por Electrodos en Torso (Posición Mason-Likar)',
    calibration_error_50mms: 'Error de Calibración: Velocidad 50 mm/s (Pseudo-Bradicardia y QRS Ancho)',
    calibration_error_gain_half: 'Error de Calibración: Ganancia Mitad (5 mm/mV · Pseudo-Bajo Voltaje)',
    calibration_error_gain_double: 'Error de Calibración: Doble Ganancia (20 mm/mV · Pseudo-Hipertrofia)',
  };
  return labels[id] ?? id;
}

export function getDisplayedHeartRate(
  params: Pick<EcgParameters, 'rhythmId' | 'heartRate'>
): number | null {
  if (params.rhythmId === 'asystole' || params.rhythmId === 'vfib' || params.heartRate <= 0) {
    return null;
  }
  switch (params.rhythmId) {
    case 'avb_2_2to1':
    case 'pat_with_block':
    case 'digitalis_toxicity':
    case 'blocked_atrial_bigeminy':
      return Math.max(1, Math.round(params.heartRate * 0.5));
    case 'avb_2_advanced':
      return Math.max(1, Math.round(params.heartRate / 3));
    case 'avb_2_mobitz2':
    case 'atach_variable':
    case 'pacemaker_failure_capture':
      return Math.max(1, Math.round(params.heartRate * (2 / 3)));
    case 'avb_2_mobitz1':
    case 'blocked_pac':
    case 'pacemaker_oversensing':
      return Math.max(1, Math.round(params.heartRate * 0.75));
    default:
      return Math.round(params.heartRate);
  }
}
