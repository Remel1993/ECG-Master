import { ALL_LEADS, EcgParameters, LeadName, NoisePreset, RhythmId } from '../types/ecg';

/**
 * ECG MASTER High-Fidelity Clinical Electrophysiology Engine
 * -----------------------------------------------------------------
 * Synthesizes realistic, smooth 12-lead ECG morphology with:
 * - C^infinity physiological Gaussian/skewed wave kernels (no linear tent spikes)
 * - Multi-beat temporal superposition (no beat-boundary T-wave clipping)
 * - Smooth harmonic atrial flutter F-waves & non-periodic chaotic AFib/VFib
 * - Realistic polymorphic ventricular & Torsades de Pointes axis rotation
 * - Broad slurred discordant ventricular complexes (VT, PVC, LBBB, RBBB)
 * - True convex coved STEMI ST-elevation & smooth hyperkalemic peaked T-waves
 * - Exact Einthoven (II = I + III) and Goldberger (aVR, aVL, aVF) identities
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

export function applyNoisePreset(params: EcgParameters, preset: NoisePreset): EcgParameters {
  const isArtifactRhythm =
    params.rhythmId === 'artifact_motion' ||
    params.rhythmId === 'artifact_ac_60hz' ||
    params.rhythmId === 'artifact_loose_lead';

  if (preset === 'clean') {
    if (isArtifactRhythm) return params;
    return {
      ...params,
      noiseLevel: 0,
      baselineWander: 0,
    };
  }

  if (preset === 'intense') {
    return {
      ...params,
      noiseLevel: Math.max(params.noiseLevel, 0.085),
      baselineWander: Math.max(params.baselineWander, 0.13),
    };
  }

  return {
    ...params,
    noiseLevel: Math.max(params.noiseLevel, DEFAULT_ECG_PARAMS.noiseLevel),
    baselineWander: Math.max(params.baselineWander, DEFAULT_ECG_PARAMS.baselineWander),
  };
}

export interface CoherenceAssessment {
  isPhysiological: boolean;
  warnings: string[];
  qtcBazettMs: number;
  qtcFridericiaMs: number;
  rrIntervalMs: number;
}

export function hashNoise(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return (x / 0xffffffff) * 2 - 1;
}

function gaussian(x: number, center: number, width: number): number {
  if (width <= 0.0001) return 0;
  const z = (x - center) / width;
  if (Math.abs(z) > 5.0) return 0;
  return Math.exp(-0.5 * z * z);
}

/**
 * Asymmetric skewed Gaussian wave for realistic P and T repolarization morphology.
 * Continuous C^1 derivative across center (zero cusp).
 */
function skewWave(x: number, center: number, leftSigma: number, rightSigma: number): number {
  const sigma = x < center ? leftSigma : rightSigma;
  if (sigma <= 0.0001) return 0;
  const z = (x - center) / sigma;
  if (Math.abs(z) > 5.2) return 0;
  return Math.exp(-0.5 * z * z);
}

/**
 * Smooth physiological QRS spike (Gaussian + tight core, zero linear tent corners).
 * Mimics 0.05-150 Hz clinical recorder bandwidth with crisp yet rounded natural apices.
 */
function smoothQrsSpike(x: number, center: number, halfWidth: number): number {
  if (halfWidth <= 0.0001) return 0;
  const z = (x - center) / halfWidth;
  if (Math.abs(z) > 4.2) return 0;
  const z2 = z * z;
  return 0.62 * Math.exp(-0.5 * z2) + 0.38 * Math.exp(-1.55 * z2);
}

/**
 * Asymmetric crisp clinical QRS deflection (steeper activation upstroke, natural recovery limb,
 * sharp yet recorder-bandwidth-limited apex — matches real 0.05-150 Hz 12-lead ECG recordings).
 * C^1 continuous across center (zero cusp/jump discontinuity).
 */
function crispQrsDeflection(
  x: number,
  center: number,
  riseWidth: number,
  fallWidth: number
): number {
  const w = x < center ? riseWidth : fallWidth;
  if (w <= 0.0001) return 0;
  const z = (x - center) / w;
  if (Math.abs(z) > 4.5) return 0;
  const z2 = z * z;
  return 0.54 * Math.exp(-0.55 * z2) + 0.46 * Math.exp(-1.75 * z2);
}

/**
 * Smooth peaked symmetrical wave for hyperkalemia ("tenting" with smooth rounded apex).
 */
function peakedTWave(x: number, center: number, halfWidth: number): number {
  if (halfWidth <= 0.0001) return 0;
  const z = (x - center) / halfWidth;
  if (Math.abs(z) > 5.0) return 0;
  const lorentz = 1 / Math.pow(1 + 0.55 * z * z, 1.85);
  const gauss = Math.exp(-0.5 * z * z);
  return 0.65 * lorentz + 0.35 * gauss;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Band-limited C^1 chaotic spline wave for Ventricular Fibrillation.
 * Produces irregular non-periodic undulations of varying width and amplitude.
 */
function chaoticSpline(tSec: number, rateHz: number, seedOffset: number): number {
  const scaled = tSec * rateHz;
  const i1 = Math.floor(scaled);
  const u = scaled - i1;

  const valAt = (idx: number): number => {
    const h1 = hashNoise(idx * 97 + seedOffset);
    const h2 = hashNoise(idx * 53 + seedOffset + 19);
    return 0.65 * h1 + 0.35 * h2;
  };

  const p0 = valAt(i1 - 1);
  const p1 = valAt(i1);
  const p2 = valAt(i1 + 1);
  const p3 = valAt(i1 + 2);

  // Catmull-Rom cubic interpolation (C^1 continuous everywhere)
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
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
      warnings.push('Frecuencia cardíaca > 250 lpm: experimentación matemática extrema fuera de conducción AV fisiológica estándar.');
    }
    if (params.prIntervalMs < 90 && params.pWaveMv > 0.02) {
      warnings.push('Intervalo PR < 90 ms: tiempo de conducción AV no fisiológico (salvo preexcitación severa).');
    }
    if (params.prIntervalMs + params.qrsDurationMs > rrMs * 0.85 && params.heartRate > 40 && params.pWaveMv > 0.02) {
      warnings.push('PR + QRS excede el 85% del ciclo R-R: superposición eléctrica no fisiológica entre sístole y onda P siguiente.');
    }
    if (params.qtIntervalMs >= rrMs && params.heartRate > 35) {
      warnings.push('Intervalo QT ≥ ciclo R-R: repolarización solapada (fenómeno R-sobre-T extremo).');
    }
    if (qtcBazettMs > 520) {
      warnings.push(`QTc (Bazett) muy prolongado (${qtcBazettMs} ms): alto riesgo teórico de Torsades de Pointes.`);
    }
    if (params.qrsDurationMs < 50) {
      warnings.push('Duración QRS < 50 ms: despolarización ventricular más estrecha que el rango fisiológico humano (60–100 ms).');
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

export interface BeatEvent {
  index: number;
  startTimeSec: number;
  durationSec: number;
  isDroppedQrs: boolean;
  isPvc: boolean;
  isPac: boolean;
  prMs: number;
  pacemakerSpike: boolean;
}

function buildBeatDescriptor(
  beatIdx: number,
  currStart: number,
  params: EcgParameters
): BeatEvent {
  const hr = Math.max(15, params.heartRate);
  const baseRr = 60 / hr;

  const rNoise1 = hashNoise(beatIdx * 17 + 3);
  const rNoise2 = hashNoise(beatIdx * 31 + 11);

  const respMod =
    params.rhythmId === 'sinus_arrhythmia'
      ? 0.16 * Math.sin(2 * Math.PI * 0.22 * currStart)
      : params.variability * 0.08 * Math.sin(2 * Math.PI * 0.25 * currStart);

  const irregFactor =
    params.rhythmId === 'afib' || params.rhythmId === 'wpw_afib'
      ? Math.max(0.34, Math.min(0.65, params.rrRegularity || 0.44))
      : params.rhythmId === 'vt_poly' || params.rhythmId === 'torsades'
      ? Math.max(0.14, params.rrRegularity || 0.20)
      : params.rrRegularity;

  const jitter = rNoise1 * irregFactor * 0.45 + respMod;
  let rr = baseRr * (1 + jitter);

  const hasEctopic = params.ectopicType !== 'none' && params.ectopicRate > 0;
  const isBigeminyPvc = params.rhythmId === 'ventricular_bigeminy' && beatIdx % 2 === 1;
  const isBigeminySinus = params.rhythmId === 'ventricular_bigeminy' && beatIdx % 2 === 0;
  const isTrigeminyPvc = params.rhythmId === 'ventricular_trigeminy' && beatIdx % 3 === 2;
  const isTrigeminyPre = params.rhythmId === 'ventricular_trigeminy' && beatIdx % 3 === 1;
  const isCoupletFirst = params.rhythmId === 'ventricular_couplet' && beatIdx % 6 === 2;
  const isCoupletSecond = params.rhythmId === 'ventricular_couplet' && beatIdx % 6 === 3;
  const isCoupletPre = params.rhythmId === 'ventricular_couplet' && beatIdx % 6 === 1;
  const isNsvtBurst = params.rhythmId === 'nsvt' && beatIdx % 9 >= 2 && beatIdx % 9 <= 5;
  const isPacPattern = (params.rhythmId === 'pac' || params.rhythmId === 'blocked_pac') && beatIdx % 4 === 2;
  const isPostPacPause = (params.rhythmId === 'pac' || params.rhythmId === 'blocked_pac') && beatIdx % 4 === 3;

  const isEctopicBeat =
    isBigeminyPvc ||
    isTrigeminyPvc ||
    isCoupletFirst ||
    isCoupletSecond ||
    isNsvtBurst ||
    isPacPattern ||
    (params.rhythmId === 'pvc' && beatIdx % 4 === 2) ||
    (hasEctopic && Math.abs(rNoise2) < params.ectopicRate);

  if (isBigeminySinus || isTrigeminyPre || isCoupletPre) {
    // Normal sinus beat followed closely by coupled PVC (short coupling interval)
    rr = baseRr * 0.72;
  } else if (isBigeminyPvc || isTrigeminyPvc || isCoupletSecond) {
    // Compensatory pause after PVC / couplet
    rr = baseRr * 1.28;
  } else if (isCoupletFirst) {
    rr = baseRr * 0.62;
  } else if (isNsvtBurst) {
    rr = Math.max(0.32, baseRr * 0.44);
  } else if (params.rhythmId === 'nsvt' && beatIdx % 9 === 6) {
    rr = baseRr * 1.35;
  } else if (isPacPattern) {
    rr = params.rhythmId === 'blocked_pac' ? baseRr * 0.56 : baseRr * 0.68;
  } else if (isPostPacPause) {
    // Non-compensatory pause typical of PAC (resets SA node)
    rr = params.rhythmId === 'blocked_pac' ? baseRr * 1.52 : baseRr * 1.15;
  } else if (params.rhythmId === 'sinus_pause' && beatIdx % 5 === 2) {
    // Non-multiple sinus pause
    rr = baseRr * 2.35;
  } else if (params.rhythmId === 'sinoatrial_block' && beatIdx % 5 === 2) {
    // Exact 2x exit block pause
    rr = baseRr * 2.0;
  } else if (params.rhythmId === 'pacemaker_oversensing' && beatIdx % 4 === 2) {
    // Oversensing inhibits scheduled pacing spike, creating a prolonged pause without spike
    rr = baseRr * 2.05;
  } else if (params.rhythmId === 'sick_sinus') {
    const sCycle = ((beatIdx % 7) + 7) % 7;
    if (sCycle <= 2) rr = Math.max(0.36, baseRr * 0.52);
    else if (sCycle === 3) rr = baseRr * 2.15;
    else rr = baseRr * 1.18;
  } else if (params.rhythmId === 'agonal_rhythm') {
    rr = baseRr * (1 + rNoise1 * 0.28);
  } else if (isEctopicBeat) {
    rr = baseRr * 0.68;
  } else if (
    (params.rhythmId === 'pvc' && beatIdx % 4 === 3) ||
    (hasEctopic && Math.abs(hashNoise((beatIdx - 1) * 31 + 11)) < params.ectopicRate)
  ) {
    rr = baseRr * 1.32;
  }

  if (params.rhythmId === 'aflutter') {
    rr = baseRr;
  } else if (params.rhythmId === 'aflutter_atypical') {
    rr = baseRr * (beatIdx % 3 === 1 ? 0.84 : 1.12);
  }

  rr = Math.max(0.22, Math.min(3.8, rr));

  let isDroppedQrs = false;
  let prMs = params.prIntervalMs;

  if (params.rhythmId === 'avb_2_mobitz1') {
    const cyclePos = ((beatIdx % 4) + 4) % 4;
    const wenckebachDelta = [0, 65, 100, 100][cyclePos] ?? 0;
    prMs = params.prIntervalMs + wenckebachDelta;
    if (cyclePos === 3) {
      isDroppedQrs = true;
    }
  } else if (params.rhythmId === 'avb_2_2to1') {
    if (((beatIdx % 2) + 2) % 2 === 1) {
      isDroppedQrs = true;
    }
  } else if (params.rhythmId === 'avb_2_mobitz2' || params.rhythmId === 'atach_variable') {
    if (((beatIdx % 3) + 3) % 3 === 2) {
      isDroppedQrs = true;
    }
  } else if (params.rhythmId === 'avb_2_advanced') {
    // High-grade 3:1 AV block (two consecutive non-conducted P waves per conducted QRS)
    if (((beatIdx % 3) + 3) % 3 !== 0) {
      isDroppedQrs = true;
    }
  } else if (params.rhythmId === 'mat' || params.rhythmId === 'wandering_pacemaker') {
    // Variable PR interval across multifocal atrial pacemakers
    prMs = Math.max(105, Math.min(220, params.prIntervalMs + Math.round(rNoise2 * 42)));
  } else if (params.rhythmId === 'blocked_pac' && isPacPattern) {
    isDroppedQrs = true;
  }

  if (params.rhythmId === 'pacemaker_failure_capture' && ((beatIdx % 3) + 3) % 3 === 2) {
    // Intermittent failure to capture: pacing spike fires on schedule without resulting QRS
    isDroppedQrs = true;
  }
  if (params.rhythmId === 'pacemaker_oversensing' && beatIdx % 4 === 2) {
    // Oversensing inhibits output spike and drops paced complex
    isDroppedQrs = true;
  }

  const isPvc =
    isBigeminyPvc ||
    isTrigeminyPvc ||
    isCoupletFirst ||
    isCoupletSecond ||
    isNsvtBurst ||
    (params.rhythmId === 'pvc' && beatIdx % 4 === 2) ||
    (params.ectopicType === 'pvc' && isEctopicBeat);
  const isPac = isPacPattern || (params.ectopicType === 'pac' && isEctopicBeat);

  const isPacedMode =
    params.rhythmId === 'pacemaker' ||
    params.rhythmId === 'pacemaker_aai' ||
    params.rhythmId === 'pacemaker_ddd' ||
    params.rhythmId === 'pacemaker_crt' ||
    params.rhythmId === 'pacemaker_failure_capture' ||
    (params.rhythmId === 'pacemaker_oversensing' && beatIdx % 4 !== 2);

  return {
    index: beatIdx,
    startTimeSec: currStart,
    durationSec: rr,
    isDroppedQrs,
    isPvc,
    isPac,
    prMs,
    pacemakerSpike: isPacedMode,
  };
}

let lastWindowCache: {
  params: EcgParameters;
  prev: BeatEvent | null;
  curr: BeatEvent;
  next: BeatEvent;
} | null = null;

function getBeatWindowAtTime(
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
    // Fast forward 1 beat when stepping monotonically forward in generateLeadSeries / Canvas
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

export function getBeatAtTime(tSec: number, params: EcgParameters): {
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

interface DipoleSample {
  leadI: number;
  leadII: number;
  pWaveVal: number;
  pWaveV1Val: number;
  prSegShiftMv: number;
  qrsTotal: number;
  rVal: number;
  sVal: number;
  qVal: number;
  antR: number;
  postS: number;
  stTVal: number;
  uWaveVal: number;
  spikeVal: number;
  precordialBias: number;
  rbbbV1ExtraMv: number;
  rbbbLatSExtraMv: number;
  stAnteriorMv: number;
  stInferiorMv: number;
  stLateralMv: number;
  stPericarditisMv: number;
  stBrugadaV1Mv: number;
  stStrainLatMv: number;
  stDiscordantV1Mv: number;
  stPosteriorMirrorMv: number;
  stDeWinterMv: number;
  stRvV1Mv: number;
  tAnteriorInvMv: number;
  tWellensV23Mv: number;
  osbornJMv: number;
  normalJTakeoffMv: number;
  rvhLatSMv: number;
  epsilonNotchMv: number;
  wanderNoise: number;
  precordialNoise: [number, number, number, number, number, number];
  isChaoticOrFlat: boolean;
  isConcordantVentricular: boolean;
  isLbbbPrecordial: boolean;
  isPosteriorMirror: boolean;
  isRvh: boolean;
  isOldQ: boolean;
  isDextrocardia: boolean;
}

interface BeatContribution {
  pWaveVal: number;
  pWaveV1Val: number;
  prSegShiftMv: number;
  qVal: number;
  rVal: number;
  sVal: number;
  antR: number;
  postS: number;
  stTVal: number;
  uWaveVal: number;
  spikeVal: number;
  precordialBias: number;
  rbbbV1ExtraMv: number;
  rbbbLatSExtraMv: number;
  stAnteriorMv: number;
  stInferiorMv: number;
  stLateralMv: number;
  stPericarditisMv: number;
  stBrugadaV1Mv: number;
  stStrainLatMv: number;
  stDiscordantV1Mv: number;
  stReciprocalMv: number;
  stPosteriorMirrorMv: number;
  stDeWinterMv: number;
  stRvV1Mv: number;
  tAnteriorInvMv: number;
  tWellensV23Mv: number;
  osbornJMv: number;
  normalJTakeoffMv: number;
  rvhLatSMv: number;
  epsilonNotchMv: number;
  s1IExtraMv: number;
  q3R1ExtraMv: number;
  q3ExtraMv: number;
  t3InvExtraMv: number;
  axisBeatShiftDeg: number;
  isVentricularBeat: boolean;
}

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
    rId === 'afib' ||
    rId === 'wpw_afib' ||
    rId === 'aflutter' ||
    rId === 'aflutter_atypical' ||
    rId === 'avb_3' ||
    rId === 'svt' ||
    rId === 'avnrt' ||
    rId === 'avrt' ||
    rId === 'narrow_regular_tachy' ||
    rId === 'vt_mono' ||
    rId === 'bidirectional_vt' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    rId === 'riva' ||
    rId === 'agonal_rhythm' ||
    rId === 'junctional_escape' ||
    rId === 'accelerated_junctional' ||
    rId === 'junctional_tachy' ||
    rId === 'vt_poly' ||
    rId === 'torsades' ||
    beat.isPvc;

  const pOnset = 0.045;
  const prSec = Math.min(beat.prMs / 1000, Math.max(0.085, beat.durationSec * 0.48));
  const pCenter = pOnset + 0.042;
  const qrsCenter = noPrecedingSinusP
    ? Math.min(0.11, beat.durationSec * 0.28)
    : pOnset + prSec + 0.024;

  // Biological beat-to-beat variability (respiration + micro-jitter + subtle axis breathing)
  const respPhase = 2 * Math.PI * 0.23 * beat.startTimeSec;
  const respAmp =
    1 +
    (0.055 + params.variability * 0.25) * Math.sin(respPhase) +
    0.018 * Math.cos(respPhase * 2.1);
  const beatAmpJitter = 1 + 0.042 * hashNoise(beat.index * 13 + 5);
  const beatTJitter = 1 + 0.068 * hashNoise(beat.index * 29 + 7);
  const beatPJitter = 1 + 0.095 * hashNoise(beat.index * 43 + 11);
  const beatWidthJitter = 1 + 0.035 * hashNoise(beat.index * 61 + 19);
  const beatTShift = 0.007 * hashNoise(beat.index * 83 + 23);

  if (localT >= 0 && localT <= beat.durationSec) {
    acc.axisBeatShiftDeg =
      rId === 'bidirectional_vt'
        ? beat.index % 2 === 0
          ? -58
          : 68
        : (5.0 + params.variability * 18) * Math.sin(respPhase + 0.4) +
          2.5 * hashNoise(beat.index * 37 + 17);
  }

  // Frank-Starling filling effect in irregular rhythms (AFib / pre-excited AFib) & electrical alternans
  const rrRatio = Math.max(
    0.65,
    Math.min(1.25, beat.durationSec / Math.max(0.25, 60 / Math.max(20, params.heartRate)))
  );
  const fillingMod = rId === 'afib' || rId === 'wpw_afib' ? 0.72 + 0.28 * rrRatio : 1.0;
  const alternansMod = rId === 'electrical_alternans' ? (beat.index % 2 === 0 ? 1.18 : 0.54) : 1.0;

  const ampScale = params.amplitudeMv * respAmp * beatAmpJitter * fillingMod * alternansMod;

  // Atrial discrete P waves + physiological Ta atrial repolarization saucer in PR segment
  if (
    !noPrecedingSinusP &&
    rId !== 'pacemaker' &&
    rId !== 'pacemaker_failure_capture' &&
    rId !== 'pacemaker_oversensing'
  ) {
    let pShape = 1.0;
    let pShift = 0;
    if (rId === 'atach' || rId === 'atach_variable') {
      pShape = -0.82;
    } else if (rId === 'mat' || rId === 'wandering_pacemaker') {
      const morphIdx = Math.abs(beat.index) % 3;
      pShape = morphIdx === 0 ? 1.15 : morphIdx === 1 ? 0.48 : -0.68;
      pShift = morphIdx === 1 ? 0.008 : morphIdx === 2 ? -0.006 : 0;
    } else if (beat.isPac) {
      pShape = rId === 'blocked_pac' ? -0.72 : -0.58;
      pShift = rId === 'blocked_pac' ? -0.012 : 0;
    }
    if (rId === 'pacemaker_aai' || rId === 'pacemaker_ddd' || rId === 'pacemaker_crt') {
      acc.spikeVal += 0.68 * gaussian(localT, pCenter - 0.036, 0.0022);
    }

    const pAmp =
      (rId === 'hyperkalemia' ? Math.min(params.pWaveMv, 0.028) : params.pWaveMv) * beatPJitter;

    if (rId === 'lae') {
      const pFirst = 0.86 * pAmp * gaussian(localT, pCenter - 0.025, 0.013);
      const pSecond = 0.94 * pAmp * gaussian(localT, pCenter + 0.025, 0.014);
      acc.pWaveVal += pFirst + pSecond;
      acc.pWaveV1Val +=
        pAmp *
        (0.45 * gaussian(localT, pCenter - 0.022, 0.014) -
          0.95 * gaussian(localT, pCenter + 0.022, 0.020));
    } else if (rId === 'rae') {
      const pPeak = Math.max(0.26, Math.min(0.34, pAmp * 1.15));
      acc.pWaveVal += pPeak * peakedTWave(localT, pCenter, 0.017);
      acc.pWaveV1Val += pPeak * 0.64 * peakedTWave(localT, pCenter - 0.005, 0.014);
    } else {
      // Natural rounded-asymmetric P wave + subtle atrial repolarization (Ta wave) dipping PR segment
      const pWave = pAmp * pShape * skewWave(localT, pCenter + pShift, 0.024, 0.020);
      const taWave =
        -0.13 * pAmp * pShape * skewWave(localT, pCenter + pShift + 0.062, 0.026, 0.036);
      acc.pWaveVal += pWave + taWave;

      acc.pWaveV1Val +=
        pAmp *
        pShape *
        (0.55 * gaussian(localT, pCenter + pShift - 0.015, 0.014) -
          0.44 * gaussian(localT, pCenter + pShift + 0.015, 0.014));
    }

    if (rId === 'pericarditis') {
      const prStart = pCenter + 0.026;
      const prEnd = qrsCenter - 0.024;
      if (prEnd > prStart) {
        const prIn = smoothstep(prStart - 0.01, prStart + 0.012, localT);
        const prOut = 1 - smoothstep(prEnd - 0.012, prEnd + 0.006, localT);
        acc.prSegShiftMv += -0.088 * prIn * prOut;
      }
    }
  } else if (
    (rId === 'pacemaker' || rId === 'pacemaker_failure_capture' || rId === 'pacemaker_oversensing') &&
    params.pWaveMv > 0.005
  ) {
    acc.pWaveVal += params.pWaveMv * beatPJitter * skewWave(localT, pCenter, 0.024, 0.020);
    acc.pWaveV1Val += acc.pWaveVal * 0.4;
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
  }

  const wpwFbiFusion =
    rId === 'wpw_afib'
      ? 0.85 + 0.32 * (0.5 + 0.5 * hashNoise(beat.index * 53 + 7))
      : 1.0;
  const qrsWidthSec =
    ((beat.isPvc ? Math.max(150, params.qrsDurationMs) : params.qrsDurationMs) / 1000) *
    beatWidthJitter *
    wpwFbiFusion;
  const halfQrs = qrsWidthSec * 0.5;

  if (
    beat.pacemakerSpike &&
    !beat.isPvc &&
    (rId === 'pacemaker' ||
      rId === 'pacemaker_ddd' ||
      rId === 'pacemaker_crt' ||
      rId === 'pacemaker_failure_capture' ||
      rId === 'pacemaker_oversensing')
  ) {
    acc.spikeVal += 0.78 * gaussian(localT, qrsCenter - halfQrs * 0.96, 0.0022);
  }

  if (beat.isDroppedQrs) {
    return;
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
    return;
  }

  // Monomorphic VT, Bidirectional VT, Wide Tachy, Idioventricular, RIVA, Agonal, or wide-QRS AVB3 escape
  if (
    beat.isPvc ||
    rId === 'vt_mono' ||
    rId === 'bidirectional_vt' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    rId === 'riva' ||
    rId === 'agonal_rhythm' ||
    (rId === 'avb_3' && params.qrsDurationMs >= 120)
  ) {
    acc.isVentricularBeat = true;
    const w = Math.max(0.036, qrsWidthSec * 0.34);
    const slurShift = 0.09 * hashNoise(beat.index * 71 + 3);
    const biDir = rId === 'bidirectional_vt' ? (beat.index % 2 === 0 ? 1 : -1) : 1;

    // Classic notched/slurred broad ventricular complex (faster initial R, notched plateau/shoulder)
    const rPrimary =
      1.02 * biDir * ampScale * crispQrsDeflection(localT, qrsCenter - w * 0.16, w * 0.52, w * 0.72);
    const rSlur =
      0.66 * biDir * ampScale * skewWave(localT, qrsCenter + w * (0.64 + slurShift), w * 0.58, w * 0.76);
    const qLead = -0.22 * biDir * ampScale * gaussian(localT, qrsCenter - w * 0.86, w * 0.45);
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
    return;
  }

  // Right Bundle Branch Block, Incomplete RBBB (<120ms), Bifascicular (RBBB+LAFB), Trifascicular
  if (
    rId === 'rbbb' ||
    rId === 'incomplete_rbbb' ||
    rId === 'bifascicular_block' ||
    rId === 'trifascicular_block'
  ) {
    const w =
      rId === 'incomplete_rbbb'
        ? Math.min(0.114, Math.max(0.095, qrsWidthSec))
        : Math.max(0.120, qrsWidthSec);
    const qScale = rId === 'rbbb' || rId === 'incomplete_rbbb' ? -0.07 : -0.14;
    acc.qVal += qScale * crispQrsDeflection(localT, qrsCenter - w * 0.24, 0.0085, 0.0095) * ampScale;
    acc.rVal += 0.96 * crispQrsDeflection(localT, qrsCenter - w * 0.08, 0.011, 0.013) * ampScale;
    // Broad slurred terminal S wave in lateral/limb leads I, aVL, V5, V6
    const slurredS =
      (rId === 'incomplete_rbbb' ? -0.28 : -0.46) *
      skewWave(localT, qrsCenter + w * 0.26, 0.014, 0.022) *
      ampScale;
    acc.sVal += slurredS * 0.45;
    acc.rbbbLatSExtraMv += slurredS;

    // Classic M-shaped rSR' ("rabbit ears": initial r, small S dip, taller terminal R') in V1-V2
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
    return;
  }

  // Left Bundle Branch Block, Sgarbossa AMI in LBBB, & Right-Ventricular Pacemaker capture
  if (
    rId === 'lbbb' ||
    rId === 'sgarbossa_lbbb' ||
    rId === 'pacemaker' ||
    rId === 'pacemaker_ddd' ||
    rId === 'pacemaker_failure_capture' ||
    rId === 'pacemaker_oversensing'
  ) {
    const w = Math.max(0.138, qrsWidthSec);
    // Broad notched monophasic RR' plateau in I, aVL, V5, V6 (no septal Q!)
    const notch1 = 0.80 * skewWave(localT, qrsCenter - w * 0.15, w * 0.14, w * 0.18);
    const notch2 = 0.82 * skewWave(localT, qrsCenter + w * 0.16, w * 0.16, w * 0.20);
    acc.rVal += (notch1 + notch2) * ampScale;
    acc.antR += 0.10 * (notch1 + notch2) * ampScale;
    // Deep broad QS/rS in V1-V3; slightly earlier S peak creates crisp rS transition in V4
    acc.postS += -1.12 * skewWave(localT, qrsCenter - w * 0.08, w * 0.15, w * 0.22) * ampScale;
    acc.precordialBias += -0.24 * gaussian(localT, qrsCenter, w * 0.21) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.58 + beatTShift;
    if (rId === 'sgarbossa_lbbb') {
      // Smith-Sgarbossa criteria: concordant ST elevation (>= 1-2 mm) in lateral leads + excessive discordant ST (> 25% S) in V1-V3
      const jLbbb = qrsCenter + w * 0.44;
      const inSgarb = smoothstep(qrsCenter + w * 0.14, jLbbb + 0.016, localT);
      const dome = skewWave(localT, jLbbb + 0.062, 0.056, 0.068);
      acc.stLateralMv += 0.28 * respAmp * inSgarb * dome;
      acc.stAnteriorMv += 0.38 * respAmp * inSgarb * dome;
      acc.stTVal += 0.24 * beatTJitter * skewWave(localT, tCenter, 0.058, 0.038);
      acc.stDiscordantV1Mv += 0.62 * beatTJitter * skewWave(localT, tCenter - 0.015, 0.062, 0.040);
    } else {
      acc.stTVal +=
        -0.28 * beatTJitter * skewWave(localT, tCenter, 0.064, 0.040) +
        params.stDeviationMv * gaussian(localT, qrsCenter + 0.095, 0.048);
      acc.stDiscordantV1Mv += 0.58 * beatTJitter * skewWave(localT, tCenter - 0.015, 0.066, 0.042);
    }
    return;
  }

  // Biventricular Resynchronization Pacemaker (CRT): narrower QRS + dominant R in V1 + negative initial deflection in I/aVL
  if (rId === 'pacemaker_crt') {
    const w = Math.max(0.105, Math.min(0.125, qrsWidthSec));
    acc.qVal += -0.45 * crispQrsDeflection(localT, qrsCenter - w * 0.14, 0.012, 0.014) * ampScale;
    acc.rVal += 0.42 * crispQrsDeflection(localT, qrsCenter + w * 0.14, 0.013, 0.016) * ampScale;
    acc.sVal += -0.25 * gaussian(localT, qrsCenter + w * 0.30, 0.012) * ampScale;
    // LV epicardial pacing produces positive R in V1
    acc.antR += 2.35 * crispQrsDeflection(localT, qrsCenter - w * 0.06, 0.013, 0.016) * ampScale;
    acc.postS += -0.28 * crispQrsDeflection(localT, qrsCenter + w * 0.20, 0.012, 0.014) * ampScale;
    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.60 + beatTShift;
    acc.stTVal += 0.18 * beatTJitter * skewWave(localT, tCenter, 0.050, 0.034);
    acc.stDiscordantV1Mv += -0.22 * beatTJitter * skewWave(localT, tCenter, 0.048, 0.032);
    return;
  }

  // Nonspecific Intraventricular Conduction Delay (IVCD)
  if (rId === 'ivcd') {
    const w = Math.max(0.125, qrsWidthSec);
    acc.qVal += -0.14 * gaussian(localT, qrsCenter - w * 0.26, w * 0.14) * ampScale;
    acc.rVal +=
      (0.78 * crispQrsDeflection(localT, qrsCenter - w * 0.06, w * 0.13, w * 0.17) +
        0.48 * skewWave(localT, qrsCenter + w * 0.17, w * 0.15, w * 0.19)) *
      ampScale;
    acc.sVal += -0.34 * skewWave(localT, qrsCenter + w * 0.30, w * 0.12, w * 0.18) * ampScale;
    acc.antR += 0.65 * gaussian(localT, qrsCenter - w * 0.18, w * 0.15) * ampScale;
    acc.postS += -0.82 * skewWave(localT, qrsCenter + w * 0.10, w * 0.14, w * 0.19) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.64 + beatTShift;
    acc.stTVal += params.tWaveMv * beatTJitter * skewWave(localT, tCenter, 0.052, 0.036);
    return;
  }

  // Standard / Supraventricular / WPW / Ischemia / Syndromes / Electrolytes
  const qCenter = qrsCenter - halfQrs * 0.50;
  const sCenter = qrsCenter + halfQrs * 0.46;
  const isHyperK = rId === 'hyperkalemia';
  const isHypokalemia = rId === 'hypokalemia';
  const isHypomagnesemia = rId === 'hypomagnesemia';
  const isHypoK = isHypokalemia || isHypomagnesemia;
  const isStemiAnt = rId === 'stemi_anterior';
  const isStemiInf = rId === 'stemi_inferior' || rId === 'rv_infarction';
  const isStemiLat = rId === 'stemi_lateral';
  const isStemiPost = rId === 'stemi_posterior';
  const isOldQ = rId === 'old_q_infarct';
  const isWellens = rId === 'wellens_type_a';
  const isWellensB = rId === 'wellens_type_b';
  const isDeWinter = rId === 'de_winter';
  const isHyperacuteT = rId === 'hyperacute_t';
  const isSubendoIschemia =
    rId === 'subendocardial_ischemia' || rId === 'nstemi' || rId === 'lmca_avr_pattern';
  const isPericarditis = rId === 'pericarditis';
  const isEarlyRepol = rId === 'early_repolarization';
  const isTakotsubo = rId === 'takotsubo';
  const isS1Q3T3 = rId === 's1q3t3';
  const isEpsilon = rId === 'epsilon_waves';
  const isWpw = rId === 'wpw' || rId === 'wpw_afib';
  const isLvh = rId === 'lvh_strain';
  const isRvh = rId === 'rvh';
  const isLafB = rId === 'lafb';
  const isBrugada = rId === 'brugada_type1';
  const isBrugada2 = rId === 'brugada_type2';
  const isTca = rId === 'tca_toxicity';
  const isHypothermia = rId === 'hypothermia';
  const isDigitalis = rId === 'digitalis_effect';
  const isHypocalcemia = rId === 'hypocalcemia';
  const isShortQt = rId === 'short_qt' || rId === 'hypercalcemia';

  const rRise = Math.max(0.0095, halfQrs * 0.22);
  const rFall = Math.max(0.0110, halfQrs * 0.27);
  const sRise = Math.max(0.0095, halfQrs * 0.22);
  const sFall = Math.max(0.0115, halfQrs * 0.29);

  if (isHyperK) {
    acc.qVal += -0.06 * gaussian(localT, qCenter, halfQrs * 0.28) * ampScale;
    acc.rVal +=
      0.96 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.06, halfQrs * 0.28, halfQrs * 0.34) * ampScale;
    acc.sVal +=
      -0.36 * skewWave(localT, sCenter + halfQrs * 0.08, halfQrs * 0.26, halfQrs * 0.44) * ampScale;
    acc.antR += 0.72 * gaussian(localT, qrsCenter - halfQrs * 0.30, halfQrs * 0.27) * ampScale;
    acc.postS +=
      -0.98 * skewWave(localT, qrsCenter + halfQrs * 0.14, halfQrs * 0.26, halfQrs * 0.42) * ampScale;
  } else if (isTca) {
    // TCA toxicity: widened QRS + deep terminal slurred S in I/aVL -> tall terminal R' in aVR!
    acc.qVal += -0.10 * gaussian(localT, qCenter, halfQrs * 0.26) * ampScale;
    acc.rVal +=
      0.88 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.12, halfQrs * 0.26, halfQrs * 0.32) * ampScale;
    const tcaTerminalS =
      -0.56 * skewWave(localT, sCenter + halfQrs * 0.16, halfQrs * 0.26, halfQrs * 0.42) * ampScale;
    acc.sVal += tcaTerminalS * 0.7;
    acc.rbbbLatSExtraMv += tcaTerminalS;
    acc.antR += 0.56 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.2, rRise, rFall) * ampScale;
    acc.postS += -0.82 * skewWave(localT, qrsCenter + halfQrs * 0.14, halfQrs * 0.25, halfQrs * 0.38) * ampScale;
  } else if (isWpw) {
    // Classic WPW Delta wave (variable pre-excitation beat-to-beat in wpw_afib)
    const fbiMod =
      rId === 'wpw_afib' ? 0.65 + 0.65 * (0.5 + 0.5 * hashNoise(beat.index * 37 + 19)) : 1.0;
    const deltaCenter = qrsCenter - halfQrs * 0.44;
    const deltaWave = 0.48 * fbiMod * skewWave(localT, deltaCenter, halfQrs * 0.42, halfQrs * 0.24) * ampScale;
    acc.rVal +=
      deltaWave +
      1.08 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.08, rRise, rFall) * ampScale;
    acc.sVal += -0.20 * crispQrsDeflection(localT, sCenter + halfQrs * 0.08, sRise, sFall) * ampScale;
    acc.antR +=
      0.42 * deltaWave +
      0.92 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.22, rRise, rFall) * ampScale;
    acc.postS +=
      -0.84 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.14, sRise, sFall) * ampScale;
  } else if (isOldQ) {
    // Pathological broad deep anterior/anteroapical Q waves (>=40 ms, >25% R) + QS in V1-V2, Qr in V3
    acc.qVal += -0.28 * skewWave(localT, qCenter - 0.005, 0.015, 0.014) * ampScale;
    acc.rVal += 0.88 * crispQrsDeflection(localT, qrsCenter + 0.006, rRise, rFall) * ampScale;
    acc.sVal += -0.18 * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
    acc.antR += 0.08 * crispQrsDeflection(localT, qrsCenter, rRise, rFall) * ampScale;
    acc.postS += -0.78 * skewWave(localT, qrsCenter - 0.004, 0.018, 0.018) * ampScale;
  } else {
    const qScale = isLafB ? -0.15 : isStemiInf ? -0.22 : isStemiLat ? -0.16 : -0.10;
    acc.qVal +=
      qScale *
      crispQrsDeflection(localT, qCenter, Math.max(0.0085, halfQrs * 0.20), Math.max(0.009, halfQrs * 0.22)) *
      ampScale;
    acc.rVal += 1.15 * crispQrsDeflection(localT, qrsCenter, rRise, rFall) * ampScale;
    const sScale = isStemiAnt ? -0.02 : -0.26;
    acc.sVal += sScale * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;

    if (isStemiPost) {
      // Posterior STEMI mirror in V1-V3: tall broad R wave instead of deep S
      acc.antR += 2.15 * skewWave(localT, qrsCenter - halfQrs * 0.12, 0.016, 0.018) * ampScale;
      acc.postS += -0.18 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.16, sRise, sFall) * ampScale;
    } else if (isRvh) {
      // Right ventricular hypertrophy: tall dominant R in V1 (R/S > 1), progressive S across V5-V6
      acc.antR += 3.60 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.16, rRise, rFall) * ampScale;
      acc.postS += -0.16 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.18, sRise, sFall) * ampScale;
      acc.rvhLatSMv += -0.78 * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
    } else if (isBrugada || isBrugada2) {
      // Brugada V1-V2: small r, shallow s, and high-takeoff r' ascending cleanly into J-point
      acc.antR += 0.65 * crispQrsDeflection(localT, qrsCenter - halfQrs * 0.34, rRise, rFall) * ampScale;
      acc.postS += -0.34 * crispQrsDeflection(localT, qrsCenter + halfQrs * 0.02, sRise, sFall) * ampScale;
      acc.precordialBias += 0.38 * gaussian(localT, qrsCenter + halfQrs * 0.45, 0.015) * ampScale;
    } else {
      // Real horizontal plane: crisp small septal/RV r in V1-V2 (antR), deep sharp S in V1-V2 (postS)
      acc.antR +=
        (isStemiAnt ? 0.24 : 0.88) *
        crispQrsDeflection(
          localT,
          qrsCenter - halfQrs * 0.34,
          Math.max(0.0085, halfQrs * 0.19),
          Math.max(0.0095, halfQrs * 0.22)
        ) *
        ampScale;
      acc.postS +=
        -(isStemiAnt ? 0.18 : isEpsilon ? 0.82 : 1.06) *
        crispQrsDeflection(
          localT,
          qrsCenter + halfQrs * 0.06,
          Math.max(0.0095, halfQrs * 0.22),
          Math.max(0.0115, halfQrs * (isEpsilon ? 0.42 : 0.28))
        ) *
        ampScale;
    }

    if (isEarlyRepol) {
      // Characteristic J-point notch / fishhook slur
      acc.rVal += 0.24 * gaussian(localT, sCenter + halfQrs * 0.16, 0.011) * ampScale;
      acc.precordialBias += -0.14 * gaussian(localT, sCenter + halfQrs * 0.16, 0.011) * ampScale;
    }
    if (isS1Q3T3) {
      acc.s1IExtraMv += -0.52 * crispQrsDeflection(localT, sCenter, sRise, sFall) * ampScale;
      acc.q3R1ExtraMv += 0.26 * gaussian(localT, qCenter, 0.011) * ampScale;
      acc.q3ExtraMv += -0.05 * gaussian(localT, qCenter, 0.011) * ampScale;
    }
  }

  const jPoint = sCenter + halfQrs * 0.34;
  const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.22, beat.durationSec * 0.85));
  const tFraction = isHyperK
    ? 0.56
    : isHypokalemia
    ? 0.56
    : rId === 'avrt'
    ? 0.72
    : isHypocalcemia
    ? 0.80
    : isShortQt
    ? 0.50
    : 0.67;
  const tPeakCenter = qrsCenter - halfQrs * 0.45 + qtSec * tFraction + beatTShift;

  if (isHypothermia) {
    acc.osbornJMv += 0.35 * respAmp * gaussian(localT, jPoint - 0.002, 0.014);
  }
  if (isEpsilon) {
    // Reproducible terminal positive Epsilon notch at QRS end / early ST in V1-V2
    acc.epsilonNotchMv += 0.16 * respAmp * gaussian(localT, jPoint + 0.018, 0.0085);
  }

  // Subtle physiological concave ST take-off seen in real normal V2-V3 tracings
  if (
    !isStemiAnt &&
    !isStemiPost &&
    !isBrugada &&
    !isBrugada2 &&
    !isDeWinter &&
    !isSubendoIschemia &&
    !isLvh &&
    !isHypoK &&
    !isWellens &&
    !isWellensB &&
    !isTakotsubo &&
    !isRvh &&
    !isEpsilon &&
    !isS1Q3T3 &&
    !isPericarditis &&
    !isEarlyRepol &&
    params.stDeviationMv >= -0.02 &&
    params.tWaveMv > 0.08
  ) {
    const jIn = smoothstep(jPoint - 0.012, jPoint + 0.022, localT);
    const jOut = 1 - smoothstep(tPeakCenter - 0.025, tPeakCenter + 0.02, localT);
    acc.normalJTakeoffMv += 0.065 * respAmp * jIn * jOut;
  }

  let stSeg = 0;
  if (
    !isStemiAnt &&
    !isStemiInf &&
    !isStemiLat &&
    !isStemiPost &&
    !isPericarditis &&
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
    stSeg = -0.20 * respAmp * (0.45 * inBlend * outBlend + 0.78 * scoop);
  }

  let tWave = 0;
  if (isHyperK) {
    // Narrow-based, symmetric, sharply peaked ("tented") T wave emerging straight off the S wave
    const tPeak = Math.min(1.25, Math.max(0.75, params.tWaveMv * 1.15)) * beatTJitter * respAmp;
    tWave = tPeak * peakedTWave(localT, tPeakCenter, 0.027);
  } else if (isHyperacuteT) {
    const tPeak = Math.max(0.75, params.tWaveMv) * beatTJitter * respAmp;
    tWave = tPeak * skewWave(localT, tPeakCenter - 0.018, 0.060, 0.052);
  } else if (isLvh) {
    const tLeft = Math.max(0.038, qtSec * 0.17);
    const tRight = Math.max(0.026, qtSec * 0.11);
    tWave = -0.18 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
    acc.stStrainLatMv +=
      -0.17 *
        smoothstep(jPoint - 0.015, jPoint + 0.02, localT) *
        (1 - smoothstep(tPeakCenter, tPeakCenter + 0.06, localT)) -
      0.36 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, 0.058, 0.032);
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
  } else {
    // Real asymmetric T wave: gentle upsloping ST takeoff -> smooth summit -> steeper downslope
    const tLeft = isHypocalcemia
      ? 0.034
      : isHypokalemia
      ? Math.max(0.030, qtSec * 0.085)
      : isHypomagnesemia
      ? Math.max(0.038, qtSec * 0.12)
      : isEarlyRepol
      ? Math.max(0.036, qtSec * 0.16)
      : Math.max(0.040, qtSec * 0.21);
    const tRight = isHypocalcemia
      ? 0.024
      : isHypokalemia
      ? Math.max(0.020, qtSec * 0.052)
      : isHypomagnesemia
      ? Math.max(0.024, qtSec * 0.07)
      : Math.max(0.024, qtSec * 0.11);
    const tAmp = params.tWaveMv * beatTJitter * respAmp;
    tWave = tAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
  }

  if (isRvh || isEpsilon || isS1Q3T3) {
    const tInvLeft = Math.max(0.040, qtSec * 0.20);
    const tInvRight = Math.max(0.026, qtSec * 0.12);
    acc.tAnteriorInvMv += -0.34 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tInvLeft, tInvRight);
    if (isS1Q3T3) {
      acc.t3InvExtraMv += -0.28 * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tInvLeft, tInvRight);
    }
  }

  acc.stTVal += stSeg + tWave;

  // Hypokalemia: ST depression + blunted T wave + T-U notch + prominent U wave ("camel hump")
  if (isHypoK) {
    const uCenter = tPeakCenter + (isHypomagnesemia ? 0.124 : 0.142);
    acc.uWaveVal +=
      (isHypomagnesemia ? 0.13 : 0.21) *
      beatTJitter *
      respAmp *
      skewWave(localT, uCenter, 0.042, 0.050);
  }

  if (isStemiAnt) {
    // True Pardee convex dome: R-wave downstroke merges directly into high J-point & convex ST-T
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.064, 0.058, 0.068);
    acc.stAnteriorMv += 0.50 * stemiScale * inBlend * dome;
    acc.stReciprocalMv +=
      -0.20 *
      stemiScale *
      smoothstep(jPoint - 0.018, jPoint + 0.016, localT) *
      skewWave(localT, jPoint + 0.068, 0.048, 0.052);
  } else if (isStemiInf) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.064, 0.058, 0.068);
    acc.stInferiorMv += 0.42 * stemiScale * inBlend * dome;
    if (rId === 'rv_infarction') {
      acc.stRvV1Mv += 0.29 * stemiScale * inBlend * dome;
    }
  } else if (isStemiLat) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.26) / 0.26) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.002, jPoint + 0.008, localT);
    const dome = skewWave(localT, jPoint + 0.064, 0.058, 0.068);
    acc.stLateralMv += 0.38 * stemiScale * inBlend * dome;
  } else if (isStemiPost) {
    const inBlend = smoothstep(jPoint - 0.012, jPoint + 0.014, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.02, tPeakCenter + 0.04, localT);
    acc.stPosteriorMirrorMv +=
      -0.26 * respAmp * inBlend * outBlend +
      0.34 * respAmp * skewWave(localT, tPeakCenter, 0.036, 0.030);
  } else if (isDeWinter) {
    const jDep = -0.27 * respAmp * skewWave(localT, jPoint + 0.012, 0.020, 0.030);
    const tallSymT =
      0.80 * beatTJitter * respAmp * skewWave(localT, tPeakCenter - 0.012, 0.044, 0.044);
    acc.stDeWinterMv += jDep + tallSymT;
    acc.stReciprocalMv += -0.06 * respAmp * skewWave(localT, jPoint + 0.03, 0.03, 0.03);
  } else if (isSubendoIschemia) {
    const inBlend = smoothstep(jPoint - 0.014, jPoint + 0.016, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.02, tPeakCenter + 0.045, localT);
    const depth = rId === 'lmca_avr_pattern' ? -0.32 : -0.23;
    acc.stStrainLatMv += depth * respAmp * inBlend * outBlend;
    if (rId === 'lmca_avr_pattern') {
      acc.stReciprocalMv += -0.14 * respAmp * inBlend * outBlend;
    }
  } else if (isPericarditis || isEarlyRepol) {
    const inBlend = smoothstep(jPoint - 0.012, jPoint + 0.018, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.015, tPeakCenter + 0.05, localT);
    acc.stPericarditisMv += (isEarlyRepol ? 0.085 : 0.135) * respAmp * inBlend * outBlend;
  } else if (isBrugada) {
    // Type 1 Coved ("shark-fin"): high J-point take-off >= 2mm descending monotonically into symmetric negative T
    const jElev = smoothstep(qrsCenter + halfQrs * 0.12, jPoint + 0.004, localT);
    const covedRamp = 1 - smoothstep(jPoint + 0.006, tPeakCenter - 0.012, localT);
    const negT = -0.30 * beatTJitter * respAmp * skewWave(localT, tPeakCenter + 0.012, 0.038, 0.030);
    acc.stBrugadaV1Mv += 0.28 * respAmp * jElev * covedRamp + negT;
  } else if (isBrugada2) {
    // Type 2 Saddleback: high r'/J >= 2mm -> concave saddleback trough >= 1mm -> upright positive terminal T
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
}

function computeHospitalNoise(
  tSec: number,
  noiseLevel: number,
  baselineWander: number,
  seedOffset: number
): { wander: number; emg: number } {
  const wander =
    baselineWander <= 0
      ? 0
      : baselineWander *
        (0.54 * Math.sin(2 * Math.PI * 0.21 * tSec + seedOffset * 0.03) +
          0.16 * Math.sin(2 * Math.PI * 0.42 * tSec + 0.6 + seedOffset * 0.05) +
          0.26 * Math.cos(2 * Math.PI * 0.075 * tSec + seedOffset * 0.07) +
          0.32 * chaoticSpline(tSec + seedOffset * 0.013, 0.62, 1103 + seedOffset));

  const emgEnv =
    noiseLevel <= 0
      ? 0
      : 0.64 + 0.56 * Math.max(0, chaoticSpline(tSec, 0.92, 1321 + seedOffset));
  const emg =
    noiseLevel <= 0
      ? 0
      : noiseLevel *
        emgEnv *
        (0.40 * chaoticSpline(tSec, 22, 1777 + seedOffset) +
          0.44 * chaoticSpline(tSec + 0.019, 43, 1201 + seedOffset) +
          0.36 * chaoticSpline(tSec + 0.031, 82, 1451 + seedOffset) +
          0.25 * chaoticSpline(tSec + 0.011, 132, 1889 + seedOffset) +
          0.16 * Math.sin(2 * Math.PI * 60 * tSec + seedOffset * 0.17));

  return { wander, emg };
}

function buildPrecordialNoiseTuple(
  tSec: number,
  noiseLevel: number,
  baselineWander: number,
  sharedWander: number,
  sharedEmg: number,
  precordialOnlyIdx?: number
): [number, number, number, number, number, number] {
  const out: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
  if (noiseLevel <= 0 && baselineWander <= 0) return out;
  if (precordialOnlyIdx === -1) return out;

  const scales = [0.80, 0.85, 0.90, 0.90, 0.90, 0.85];
  const start = precordialOnlyIdx !== undefined ? precordialOnlyIdx : 0;
  const end = precordialOnlyIdx !== undefined ? precordialOnlyIdx + 1 : 6;
  for (let idx = start; idx < end; idx++) {
    const unique = computeHospitalNoise(tSec, noiseLevel, baselineWander, 3100 + idx * 173);
    const s = scales[idx];
    out[idx] =
      (sharedWander * 0.68 + unique.wander * 0.32) * s +
      (sharedEmg * 0.45 + unique.emg * 0.55) * s;
  }
  return out;
}

function sampleDipoleAtTime(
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
    return {
      leadI: chI.wander * 0.85 + chI.emg * 0.9,
      leadII: wanderNoise,
      pWaveVal: 0,
      pWaveV1Val: 0,
      prSegShiftMv: 0,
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
      stInferiorMv: 0,
      stLateralMv: 0,
      stPericarditisMv: 0,
      stBrugadaV1Mv: 0,
      stStrainLatMv: 0,
      stDiscordantV1Mv: 0,
      stPosteriorMirrorMv: 0,
      stDeWinterMv: 0,
      stRvV1Mv: 0,
      tAnteriorInvMv: 0,
      tWellensV23Mv: 0,
      osbornJMv: 0,
      normalJTakeoffMv: 0,
      rvhLatSMv: 0,
      epsilonNotchMv: 0,
      wanderNoise,
      precordialNoise,
      isChaoticOrFlat: true,
      isConcordantVentricular: false,
      isLbbbPrecordial: false,
      isPosteriorMirror: false,
      isRvh: false,
      isOldQ: false,
      isDextrocardia: false,
    };
  }

  if (rId === 'vfib') {
    const c1 = chaoticSpline(tSec, 5.7, 101);
    const c2 = 0.52 * chaoticSpline(tSec + 0.17, 10.6, 307);
    const c3 = 0.24 * chaoticSpline(tSec + 0.05, 16.2, 613);
    const env = 0.42 + 0.58 * (0.5 + 0.5 * chaoticSpline(tSec, 0.9, 881));
    const amp = params.amplitudeMv * 0.56 * env;
    const chII = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 151);
    const chI = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 223);
    const baseII = (c1 + c2 + c3) * amp + chII.wander * 0.65 + chII.emg;
    const baseI =
      (0.65 * chaoticSpline(tSec + 0.04, 5.9, 509) + 0.35 * c2 + 0.2 * c3) * amp * 0.85 +
      chI.wander * 0.6 +
      chI.emg * 0.9;
    const prec = (chaoticSpline(tSec + 0.09, 6.4, 701) + 0.35 * c3) * amp * 0.55;
    const precordialNoise = buildPrecordialNoiseTuple(
      tSec,
      params.noiseLevel,
      params.baselineWander,
      chII.wander * 0.65,
      chII.emg,
      precordialOnlyIdx
    );
    return {
      leadI: baseI,
      leadII: baseII,
      pWaveVal: 0,
      pWaveV1Val: 0,
      prSegShiftMv: 0,
      qrsTotal: baseII,
      rVal: baseII,
      sVal: 0,
      qVal: 0,
      antR: 0,
      postS: 0,
      stTVal: 0,
      uWaveVal: 0,
      spikeVal: 0,
      precordialBias: prec,
      rbbbV1ExtraMv: 0,
      rbbbLatSExtraMv: 0,
      stAnteriorMv: 0,
      stInferiorMv: 0,
      stLateralMv: 0,
      stPericarditisMv: 0,
      stBrugadaV1Mv: 0,
      stStrainLatMv: 0,
      stDiscordantV1Mv: 0,
      stPosteriorMirrorMv: 0,
      stDeWinterMv: 0,
      stRvV1Mv: 0,
      tAnteriorInvMv: 0,
      tWellensV23Mv: 0,
      osbornJMv: 0,
      normalJTakeoffMv: 0,
      rvhLatSMv: 0,
      epsilonNotchMv: 0,
      wanderNoise: 0,
      precordialNoise,
      isChaoticOrFlat: true,
      isConcordantVentricular: false,
      isLbbbPrecordial: false,
      isPosteriorMirror: false,
      isRvh: false,
      isOldQ: false,
      isDextrocardia: false,
    };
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
    stInferiorMv: 0,
    stLateralMv: 0,
    stPericarditisMv: 0,
    stBrugadaV1Mv: 0,
    stStrainLatMv: 0,
    stDiscordantV1Mv: 0,
    stReciprocalMv: 0,
    stPosteriorMirrorMv: 0,
    stDeWinterMv: 0,
    stRvV1Mv: 0,
    tAnteriorInvMv: 0,
    tWellensV23Mv: 0,
    osbornJMv: 0,
    normalJTakeoffMv: 0,
    rvhLatSMv: 0,
    epsilonNotchMv: 0,
    s1IExtraMv: 0,
    q3R1ExtraMv: 0,
    q3ExtraMv: 0,
    t3InvExtraMv: 0,
    axisBeatShiftDeg: 0,
    isVentricularBeat: false,
  };

  if (prev) accumulateBeatContribution(tSec, prev, params, acc);
  accumulateBeatContribution(tSec, curr, params, acc);
  accumulateBeatContribution(tSec, next, params, acc);

  // Continuous atrial baseline activities (AFib f-waves, AFlutter F-waves, dissociated AVB3 P-waves)
  let pWaveLeadI = acc.pWaveVal * 0.72 + acc.prSegShiftMv * 0.65;
  let pWaveLeadII = acc.pWaveVal * 1.0 + acc.prSegShiftMv;
  let pWavePrecordial = acc.pWaveVal;
  let pWaveV1 = acc.pWaveV1Val;

  if (rId === 'afib' || rId === 'wpw_afib') {
    const fBurst = 0.38 + 0.62 * Math.abs(chaoticSpline(tSec, 1.15, 881));
    const fWaveBase =
      fBurst *
      (0.056 * chaoticSpline(tSec, 7.3, 911) +
        0.028 * chaoticSpline(tSec + 0.03, 11.7, 947));
    pWaveLeadI = fWaveBase * 0.36;
    pWaveLeadII = fWaveBase * 0.92;
    pWavePrecordial = fWaveBase * 1.18;
    pWaveV1 = fWaveBase * 1.55;
  } else if (rId === 'aflutter') {
    const phaseJitter =
      0.24 * Math.sin(2 * Math.PI * 0.39 * tSec) + 0.16 * chaoticSpline(tSec, 1.1, 409);
    const ampMod = 0.84 + 0.16 * chaoticSpline(tSec, 1.3, 401);
    const theta = 2 * Math.PI * 5.0 * tSec + phaseJitter;
    // Asymmetric counterclockwise sawtooth flutter (gradual downstroke, brisk return, zero flat baseline)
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
  } else if (rId === 'avb_3' || rId === 'vt_mono') {
    // Dissociated independent sinus P-waves marching at ~78 bpm (AV dissociation in AVB3 & VT!)
    const period = rId === 'vt_mono' ? 0.79 : 0.769;
    const pScale = rId === 'vt_mono' ? Math.max(0.08, params.pWaveMv || 0.10) : params.pWaveMv;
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
  } else if (rId === 'pacemaker_failure_sense') {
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

  // True 3-Vector Frontal Hexaxial Projection (septal vector + main LV vector + terminal basal vector)
  const effectiveAxisDeg = params.axisDegrees + acc.axisBeatShiftDeg;
  const axisRad = (effectiveAxisDeg * Math.PI) / 180;
  const projI = Math.cos(axisRad);
  const projII = Math.cos(axisRad - Math.PI / 3);

  // Initial septal vector (~135° frontal: negative septal q in I/aVL, initial r in III/aVR/II-LAFB)
  const septalDeg = 135 + (effectiveAxisDeg - 60) * 0.35;
  const septalRad = (septalDeg * Math.PI) / 180;
  const sepI = Math.cos(septalRad);
  const sepII = Math.cos(septalRad - Math.PI / 3);

  // Terminal basal/conus vector (~ -150° frontal: terminal s in I/II, terminal r' in aVR)
  const termDeg = -150 + (effectiveAxisDeg - 60) * 0.45;
  const termRad = (termDeg * Math.PI) / 180;
  const termI = Math.cos(termRad);
  const termII = Math.cos(termRad - Math.PI / 3);

  const qrsTotal = acc.qVal + acc.rVal + acc.sVal;

  // Multi-band organic respiratory & electrode baseline wander + realistic hospital EMG/60Hz
  const mainNoise = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 0);
  const sideNoise = computeHospitalNoise(tSec, params.noiseLevel, params.baselineWander, 107);

  let wanderBase = mainNoise.wander;
  let wanderI = mainNoise.wander * 0.78 + sideNoise.wander * 0.24;

  if (rId === 'artifact_motion') {
    const burst = 0.45 + 0.55 * Math.sin(2 * Math.PI * 0.35 * tSec);
    wanderBase +=
      burst * (0.22 * chaoticSpline(tSec, 5.2, 2003) + 0.10 * Math.sin(2 * Math.PI * 4.6 * tSec));
    wanderI +=
      burst *
      (0.18 * chaoticSpline(tSec + 0.11, 4.9, 2027) + 0.08 * Math.sin(2 * Math.PI * 4.6 * tSec));
  } else if (rId === 'artifact_loose_lead') {
    wanderBase += 0.38 * chaoticSpline(tSec, 1.35, 2207) + 0.16 * chaoticSpline(tSec, 3.1, 2239);
    wanderI += 0.12 * chaoticSpline(tSec + 0.2, 1.15, 2251);
  }

  const ac60Mv = rId === 'artifact_ac_60hz' ? 0.095 * Math.sin(2 * Math.PI * 60 * tSec) : 0;
  const emgMain = ac60Mv + mainNoise.emg;
  const emgI = ac60Mv * 0.85 + sideNoise.emg * 0.92;

  const wanderNoise = wanderBase + emgMain;
  const precordialNoise = buildPrecordialNoiseTuple(
    tSec,
    params.noiseLevel,
    params.baselineWander,
    wanderBase,
    emgMain,
    precordialOnlyIdx
  );

  const isPureSingleVector =
    acc.isVentricularBeat ||
    rId === 'lbbb' ||
    rId === 'sgarbossa_lbbb' ||
    rId === 'pacemaker' ||
    rId === 'pacemaker_ddd' ||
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
      acc.q3R1ExtraMv;

  const qrsII = isPureSingleVector
    ? qrsTotal * projII * 1.12 + acc.spikeVal + acc.q3ExtraMv
    : acc.rVal * projII * 1.10 +
      Math.abs(acc.qVal) * sepII * 0.88 +
      Math.abs(acc.sVal) * termII * 0.95 +
      acc.rbbbLatSExtraMv * 0.35 +
      acc.spikeVal +
      acc.q3ExtraMv;

  const infStI = (rId === 'rv_infarction' ? -0.44 : -0.34) * acc.stInferiorMv;
  const infStII = (rId === 'rv_infarction' ? 0.84 : 0.90) * acc.stInferiorMv;
  const latStI = 0.85 * acc.stLateralMv;
  const latStII = -0.25 * acc.stLateralMv;

  const stTI =
    acc.stTVal * 0.78 +
    acc.uWaveVal * 0.55 +
    acc.osbornJMv * 0.45 +
    infStI +
    latStI +
    acc.stPericarditisMv * 0.85 +
    acc.stStrainLatMv * 0.75;
  const stTII =
    acc.stTVal +
    acc.uWaveVal +
    acc.osbornJMv * 0.85 +
    acc.stReciprocalMv +
    infStII +
    latStII +
    acc.t3InvExtraMv +
    acc.stPericarditisMv;

  let rawLeadI = pWaveLeadI + qrsI + stTI + wanderI + emgI;
  let rawLeadII = pWaveLeadII + qrsII + stTII + wanderNoise;

  if (rId === 'lead_reversal_la_ra' || rId === 'dextrocardia') {
    const origI = rawLeadI;
    const origII = rawLeadII;
    rawLeadI = -origI;
    rawLeadII = origII - origI;
  }

  return {
    leadI: rawLeadI,
    leadII: rawLeadII,
    pWaveVal: pWavePrecordial,
    pWaveV1Val: pWaveV1,
    prSegShiftMv: acc.prSegShiftMv,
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
    stInferiorMv: acc.stInferiorMv,
    stLateralMv: acc.stLateralMv,
    stPericarditisMv: acc.stPericarditisMv,
    stBrugadaV1Mv: acc.stBrugadaV1Mv,
    stStrainLatMv: acc.stStrainLatMv,
    stDiscordantV1Mv: acc.stDiscordantV1Mv,
    stPosteriorMirrorMv: acc.stPosteriorMirrorMv,
    stDeWinterMv: acc.stDeWinterMv,
    stRvV1Mv: acc.stRvV1Mv,
    tAnteriorInvMv: acc.tAnteriorInvMv,
    tWellensV23Mv: acc.tWellensV23Mv,
    osbornJMv: acc.osbornJMv,
    normalJTakeoffMv: acc.normalJTakeoffMv,
    rvhLatSMv: acc.rvhLatSMv,
    epsilonNotchMv: acc.epsilonNotchMv,
    wanderNoise,
    precordialNoise,
    isChaoticOrFlat: false,
    isConcordantVentricular:
      acc.isVentricularBeat &&
      (rId === 'vt_mono' ||
        rId === 'vt_poly' ||
        rId === 'bidirectional_vt' ||
        rId === 'torsades' ||
        rId === 'wide_tachy' ||
        rId === 'idioventricular' ||
        rId === 'riva' ||
        rId === 'agonal_rhythm'),
    isLbbbPrecordial:
      rId === 'lbbb' ||
      rId === 'sgarbossa_lbbb' ||
      rId === 'pacemaker' ||
      rId === 'pacemaker_ddd' ||
      rId === 'pacemaker_failure_capture' ||
      rId === 'pacemaker_oversensing',
    isPosteriorMirror: rId === 'stemi_posterior',
    isRvh: rId === 'rvh',
    isOldQ: rId === 'old_q_infarct',
    isDextrocardia: rId === 'dextrocardia',
  };
}

const PRECORDIAL_INDEX: Partial<Record<LeadName, number>> = {
  V1: 0,
  V2: 1,
  V3: 2,
  V4: 3,
  V5: 4,
  V6: 5,
};

export function sampleLeadAtTime(tSec: number, lead: LeadName, params: EcgParameters): number {
  const pIdx = PRECORDIAL_INDEX[lead] ?? -1;
  const d = sampleDipoleAtTime(tSec, params, pIdx);
  return projectToLead(lead, d);
}

export function sampleAllLeadsAtTime(tSec: number, params: EcgParameters): Record<LeadName, number> {
  const d = sampleDipoleAtTime(tSec, params);
  const result = {} as Record<LeadName, number>;
  for (const lead of ALL_LEADS) {
    result[lead] = projectToLead(lead, d);
  }
  return result;
}

function projectToLead(lead: LeadName, d: DipoleSample): number {
  const {
    leadI,
    leadII,
    pWaveVal,
    pWaveV1Val,
    prSegShiftMv,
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
    stLateralMv,
    stPericarditisMv,
    stBrugadaV1Mv,
    stStrainLatMv,
    stDiscordantV1Mv,
    stPosteriorMirrorMv,
    stDeWinterMv,
    stRvV1Mv,
    tAnteriorInvMv,
    tWellensV23Mv,
    osbornJMv,
    normalJTakeoffMv,
    rvhLatSMv,
    epsilonNotchMv,
    precordialNoise,
    isChaoticOrFlat,
    isConcordantVentricular,
    isLbbbPrecordial,
    isPosteriorMirror,
    isRvh,
    isOldQ,
    isDextrocardia,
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

  // True situs inversus dextrocardia: precordial leads V1..V6 map anatomically reversed (V1~V5/V6 down to tiny V6~V1)
  type PrecordialLead = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6';
  let targetLead: PrecordialLead = lead;
  if (isDextrocardia) {
    const mirrorMap: Record<PrecordialLead, PrecordialLead> = {
      V1: 'V5',
      V2: 'V4',
      V3: 'V3',
      V4: 'V2',
      V5: 'V1',
      V6: 'V1',
    };
    targetLead = mirrorMap[lead];
  }

  const pNoise = precordialNoise[PRECORDIAL_INDEX[lead] ?? 0];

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

  // Real-patient & atlas horizontal-plane precordial progression (V1 rS -> V3 RS -> V4/V5 Rs -> V6 qR)
  switch (targetLead) {
    case 'V1':
      return (
        pWaveV1Val -
        0.15 * prSegShiftMv +
        (rbbbV1ExtraMv !== 0
          ? rbbbV1ExtraMv
          : isRvh
          ? 0.28 * antR + 0.86 * postS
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
        stRvV1Mv +
        osbornJMv * 0.2 -
        stStrainLatMv * 0.35 +
        pNoise
      );
    case 'V2':
      return (
        0.48 * pWaveVal +
        0.45 * prSegShiftMv +
        (rbbbV1ExtraMv !== 0
          ? rbbbV1ExtraMv * 0.68 + 0.22 * rVal
          : isRvh
          ? 0.24 * antR + 2.2 * postS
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
        stAnteriorMv * 1.16 -
        stRvV1Mv * 0.10 +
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
          : isPosteriorMirror
          ? 0.36 * antR + 0.70 * postS
          : isOldQ
          ? 0.20 * antR + 1.55 * qVal + 0.65 * rVal + 1.15 * sVal
          : 0.72 * rVal + 2.55 * sVal) +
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
          : (isOldQ ? 0.95 : 0.48) * qVal + 1.14 * rVal + 1.05 * sVal) +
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
        tAnteriorInvMv * 0.30 +
        osbornJMv * 1.0 +
        stPericarditisMv * 1.05 +
        stStrainLatMv * 0.55 +
        pNoise
      );
    case 'V5':
      return (
        0.82 * pWaveVal +
        0.95 * prSegShiftMv +
        0.95 * qVal +
        (rvhLatSMv !== 0 ? 0.62 * rVal : 1.10 * rVal) +
        0.42 * sVal +
        rvhLatSMv * 0.95 +
        rbbbLatSExtraMv * 0.92 +
        0.92 * stTVal +
        0.75 * uWaveVal +
        0.85 * spikeVal -
        precordialBias * 0.40 +
        stAnteriorMv * 0.30 +
        stLateralMv * 0.95 +
        osbornJMv * 0.95 +
        stPericarditisMv * 1.0 +
        stStrainLatMv * 1.0 +
        pNoise
      );
    case 'V6':
      return (
        0.78 * pWaveVal +
        0.90 * prSegShiftMv +
        0.90 * qVal +
        (rvhLatSMv !== 0 ? 0.52 * rVal : 0.92 * rVal) +
        0.20 * sVal +
        rvhLatSMv * 1.02 +
        rbbbLatSExtraMv * 0.88 +
        0.82 * stTVal +
        0.60 * uWaveVal +
        0.75 * spikeVal -
        precordialBias * 0.45 +
        stLateralMv * 1.0 +
        osbornJMv * 0.80 +
        stPericarditisMv * 0.95 +
        stStrainLatMv * 1.05 +
        pNoise
      );
  }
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

export function generateTwelveLeadChunk(
  params: EcgParameters,
  startTimeSec: number,
  sampleCount: number,
  samplingRateHz: number
): Record<LeadName, Float32Array> {
  const buffers = {} as Record<LeadName, Float32Array>;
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
    // B. Supraventriculares
    pac: 'Extrasístoles Auriculares (EA)',
    blocked_pac: 'Extrasístole Auricular Bloqueada',
    atach: 'Taquicardia Auricular Focal',
    atach_variable: 'Taquicardia Auricular con Conducción Variable',
    mat: 'Taquicardia Auricular Multifocal',
    aflutter: 'Flutter Auricular Típico',
    aflutter_atypical: 'Flutter Auricular Atípico',
    afib: 'Fibrilación Auricular',
    wpw_afib: 'Fibrilación Auricular Preexcitada (WPW)',
    avnrt: 'Taquicardia por Reentrada Nodal AV (TRNAV)',
    avrt: 'Taquicardia por Reentrada AV (TRAV)',
    svt: 'Taquicardia Supraventricular Paroxística',
    narrow_regular_tachy: 'Taquicardia Regular de QRS Estrecho',
    junctional_escape: 'Ritmo de Escape de la Unión',
    accelerated_junctional: 'Ritmo de la Unión Acelerado',
    junctional_tachy: 'Taquicardia de la Unión',
    // C. Ventriculares
    pvc: 'Extrasístoles Ventriculares (EV)',
    ventricular_bigeminy: 'Bigeminismo Ventricular',
    ventricular_trigeminy: 'Trigeminismo Ventricular',
    ventricular_couplet: 'Parejas Ventriculares (Dupleta)',
    vt_mono: 'Taquicardia Ventricular Monomórfica',
    nsvt: 'Taquicardia Ventricular No Sostenida (TVNS)',
    vt_poly: 'Taquicardia Ventricular Polimórfica',
    bidirectional_vt: 'Taquicardia Ventricular Bidireccional',
    torsades: 'Torsades de Pointes',
    vfib: 'Fibrilación Ventricular',
    idioventricular: 'Ritmo Idioventricular',
    riva: 'Ritmo Idioventricular Acelerado (RIVA)',
    wide_tachy: 'Taquicardia de QRS Ancho',
    // D. Bloqueos AV
    avb_1: 'Bloqueo AV de Primer Grado',
    avb_2_mobitz1: 'Bloqueo AV 2.º Grado Mobitz I (Wenckebach)',
    avb_2_mobitz2: 'Bloqueo AV 2.º Grado Mobitz II',
    avb_2_2to1: 'Bloqueo AV 2.º Grado Tipo 2:1',
    avb_2_advanced: 'Bloqueo AV de Segundo Grado Avanzado',
    avb_3: 'Bloqueo AV Completo (3.º Grado)',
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
    // F. Síndromes Coronarios e Isquemia
    subendocardial_ischemia: 'Isquemia Subendocárdica Difusa',
    lmca_avr_pattern: 'Patrón de Tronco Común Izquierdo (ST↑ aVR)',
    stemi_anterior: 'IAMCEST Anterior (Elevación ST V1–V4)',
    stemi_inferior: 'IAMCEST Inferior (Elevación ST II, III, aVF)',
    stemi_lateral: 'IAMCEST Lateral (Elevación ST I, aVL, V5–V6)',
    stemi_posterior: 'Infarto Posterior (Espejo en V1–V3)',
    rv_infarction: 'Infarto del Ventrículo Derecho',
    sgarbossa_lbbb: 'IAM sobre BRIHH (Criterios de Sgarbossa)',
    nstemi: 'SCASEST / Infarto sin Elevación del ST',
    old_q_infarct: 'Infarto Previo con Ondas Q Patológicas',
    wellens_type_a: 'Patrón de Wellens Tipo A',
    wellens_type_b: 'Patrón de Wellens Tipo B',
    de_winter: 'Patrón de De Winter (Oclusión DA Proximal)',
    hyperacute_t: 'Ondas T Hiperagudas (Fase Hiperaguda)',
    // G. Síndromes y Patrones Especiales
    pericarditis: 'Pericarditis Aguda (Elevación Cóncava Difusa)',
    brugada_type1: 'Patrón de Brugada Tipo 1',
    brugada_type2: 'Patrón de Brugada Tipo 2 (Silla de Montar)',
    long_qt: 'Síndrome de QT Largo',
    short_qt: 'Síndrome de QT Corto',
    early_repolarization: 'Repolarización Precoz Benigna',
    takotsubo: 'Miocardiopatía de Takotsubo',
    s1q3t3: 'Patrón S1Q3T3 (Sobrecarga Aguda del VD)',
    electrical_alternans: 'Alternancia Eléctrica (Derrame / Taponamiento)',
    epsilon_waves: 'Ondas Épsilon (Displasia Arritmogénica del VD)',
    dextrocardia: 'Dextrocardia Verdadera (Situs Inversus)',
    lvh_strain: 'Hipertrofia Ventricular Izquierda con Sobrecarga',
    rvh: 'Hipertrofia Ventricular Derecha',
    lae: 'Crecimiento Auricular Izquierdo (P Mitral)',
    rae: 'Crecimiento Auricular Derecho (P Pulmonar)',
    // H. Electrolitos, Metabólicas y Fármacos
    hyperkalemia: 'Hiperpotasemia Severa',
    hypokalemia: 'Hipopotasemia (Onda U Prominente)',
    hypercalcemia: 'Hipercalcemia (Acortamiento QT)',
    hypocalcemia: 'Hipocalcemia (Prolongación ST/QT)',
    hypomagnesemia: 'Hipomagnesemia',
    hypothermia: 'Hipotermia (Onda J de Osborn)',
    digitalis_effect: 'Efecto Digitálico (Cubeta Digitálica)',
    tca_toxicity: 'Toxicidad por Antidepresivos Tricíclicos (ATC)',
    // I. Paro y Marcapasos
    pacemaker: 'Marcapasos Ventricular (Modo VVI)',
    pacemaker_aai: 'Marcapasos Auricular (Modo AAI)',
    pacemaker_ddd: 'Marcapasos Bicameral Secuencial (Modo DDD)',
    pacemaker_crt: 'Marcapasos Biventricular / Resincronizador (TRC)',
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
    artifact_loose_lead: 'Artefacto por Electrodo Suelto / Mal Contacto',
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
