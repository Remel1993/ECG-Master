import { ALL_LEADS, EcgParameters, LeadName, RhythmId } from '../types/ecg';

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
  noiseLevel: 0.018,
  baselineWander: 0.026,
  ectopicRate: 0,
  ectopicType: 'none',
  axisDegrees: 60,
};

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
    params.rhythmId === 'afib'
      ? Math.max(0.32, Math.min(0.65, params.rrRegularity || 0.42))
      : params.rhythmId === 'vt_poly' || params.rhythmId === 'torsades'
      ? Math.max(0.14, params.rrRegularity || 0.20)
      : params.rrRegularity;

  const jitter = rNoise1 * irregFactor * 0.45 + respMod;
  let rr = baseRr * (1 + jitter);

  const hasEctopic = params.ectopicType !== 'none' && params.ectopicRate > 0;
  const isEctopicBeat =
    (params.rhythmId === 'pvc' && beatIdx % 4 === 2) ||
    (hasEctopic && Math.abs(rNoise2) < params.ectopicRate);

  if (isEctopicBeat) {
    rr = baseRr * 0.68;
  } else if (
    (params.rhythmId === 'pvc' && beatIdx % 4 === 3) ||
    (hasEctopic && Math.abs(hashNoise((beatIdx - 1) * 31 + 11)) < params.ectopicRate)
  ) {
    rr = baseRr * 1.32;
  }

  if (params.rhythmId === 'aflutter') {
    rr = baseRr;
  }

  rr = Math.max(0.22, Math.min(3.5, rr));

  let isDroppedQrs = false;
  let prMs = params.prIntervalMs;

  if (params.rhythmId === 'avb_2_mobitz1') {
    const cyclePos = beatIdx % 4;
    prMs = params.prIntervalMs + cyclePos * 55;
    if (cyclePos === 3) {
      isDroppedQrs = true;
    }
  } else if (params.rhythmId === 'avb_2_mobitz2') {
    if (beatIdx % 3 === 2) {
      isDroppedQrs = true;
    }
  }

  const isPvc =
    (params.rhythmId === 'pvc' && beatIdx % 4 === 2) ||
    (params.ectopicType === 'pvc' && isEctopicBeat);
  const isPac = params.ectopicType === 'pac' && isEctopicBeat;

  return {
    index: beatIdx,
    startTimeSec: currStart,
    durationSec: rr,
    isDroppedQrs,
    isPvc,
    isPac,
    prMs,
    pacemakerSpike: params.rhythmId === 'pacemaker',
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
  qrsTotal: number;
  rVal: number;
  sVal: number;
  qVal: number;
  antR: number;
  postS: number;
  stTVal: number;
  spikeVal: number;
  precordialBias: number;
  stAnteriorMv: number;
  stDiscordantV1Mv: number;
  wanderNoise: number;
  isChaoticOrFlat: boolean;
  isConcordantVentricular: boolean;
}

interface BeatContribution {
  pWaveVal: number;
  qVal: number;
  rVal: number;
  sVal: number;
  antR: number;
  postS: number;
  stTVal: number;
  spikeVal: number;
  precordialBias: number;
  stAnteriorMv: number;
  stDiscordantV1Mv: number;
  stReciprocalMv: number;
  isVentricularBeat: boolean;
}

function accumulateBeatContribution(
  tSec: number,
  beat: BeatEvent,
  params: EcgParameters,
  acc: BeatContribution
): void {
  const localT = tSec - beat.startTimeSec;
  if (localT < -0.15 || localT > beat.durationSec + 0.68) return;

  const rId = params.rhythmId;
  const noPrecedingSinusP =
    rId === 'afib' ||
    rId === 'aflutter' ||
    rId === 'avb_3' ||
    rId === 'svt' ||
    rId === 'narrow_regular_tachy' ||
    rId === 'vt_mono' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    rId === 'junctional_escape' ||
    rId === 'vt_poly' ||
    rId === 'torsades' ||
    beat.isPvc;

  const pOnset = 0.045;
  const prSec = Math.min(beat.prMs / 1000, Math.max(0.09, beat.durationSec * 0.48));
  const pCenter = pOnset + 0.042;
  // Place QRS cleanly early when there is no preceding sinus P-wave so fast beats keep full ST-T curves
  const qrsCenter = noPrecedingSinusP
    ? Math.min(0.11, beat.durationSec * 0.28)
    : pOnset + prSec + 0.024;

  // Biological beat-to-beat variability (respiration + micro-jitter so no two beats are robotic clones)
  const respPhase = 2 * Math.PI * 0.23 * beat.startTimeSec;
  const respAmp =
    1 +
    (0.055 + params.variability * 0.25) * Math.sin(respPhase) +
    0.018 * Math.cos(respPhase * 2.1);
  const beatAmpJitter = 1 + 0.038 * hashNoise(beat.index * 13 + 5);
  const beatTJitter = 1 + 0.065 * hashNoise(beat.index * 29 + 7);
  const beatPJitter = 1 + 0.085 * hashNoise(beat.index * 43 + 11);
  const beatWidthJitter = 1 + 0.035 * hashNoise(beat.index * 61 + 19);
  const beatTShift = 0.006 * hashNoise(beat.index * 83 + 23);

  // Frank-Starling filling effect in irregular rhythms (shorter RR -> slightly lower QRS amplitude)
  const rrRatio = Math.max(0.65, Math.min(1.25, beat.durationSec / Math.max(0.25, 60 / Math.max(20, params.heartRate))));
  const fillingMod = rId === 'afib' ? 0.78 + 0.22 * rrRatio : 1.0;

  const ampScale = params.amplitudeMv * respAmp * beatAmpJitter * fillingMod;

  // Atrial discrete P waves (non-continuous rhythms)
  if (!noPrecedingSinusP && rId !== 'pacemaker') {
    const pShape = rId === 'atach' ? -0.82 : 1.0;
    const pacShift = beat.isPac ? 0.65 : 1.0;
    const pAmp = (rId === 'hyperkalemia' ? Math.min(params.pWaveMv, 0.035) : params.pWaveMv) * beatPJitter;
    acc.pWaveVal += pAmp * pShape * pacShift * skewWave(localT, pCenter, 0.025, 0.021);
  } else if (rId === 'pacemaker' && params.pWaveMv > 0.005) {
    acc.pWaveVal += params.pWaveMv * beatPJitter * skewWave(localT, pCenter, 0.024, 0.020);
  } else if (rId === 'junctional_escape') {
    acc.pWaveVal += -0.065 * beatPJitter * skewWave(localT, qrsCenter - 0.05, 0.022, 0.019);
  } else if (rId === 'svt' || rId === 'narrow_regular_tachy') {
    acc.pWaveVal += -0.055 * beatPJitter * skewWave(localT, qrsCenter + 0.052, 0.016, 0.016);
  }

  if (beat.isDroppedQrs) {
    return;
  }

  const qrsWidthSec =
    ((beat.isPvc ? Math.max(150, params.qrsDurationMs) : params.qrsDurationMs) / 1000) * beatWidthJitter;
  const halfQrs = qrsWidthSec * 0.5;

  if (beat.pacemakerSpike && !beat.isPvc) {
    // Crisp physiological bipolar pacing artifact spike (~2.5 ms)
    acc.spikeVal += 0.78 * gaussian(localT, qrsCenter - halfQrs * 0.96, 0.0022);
  }

  // Polymorphic VT / Torsades de Pointes: beat-by-beat rotating ventricular morphology
  if (rId === 'vt_poly' || rId === 'torsades') {
    acc.isVentricularBeat = true;
    const hMorph = hashNoise(beat.index * 59 + 17);
    const hShift = hashNoise(beat.index * 91 + 29);
    const midBeat = beat.durationSec * (0.34 + 0.05 * hShift);
    const w = Math.max(0.022, Math.min(0.038, qrsWidthSec * 0.21)) * (1 + 0.14 * hMorph);

    let polarity = 1;
    let envelope = 1;
    let axisTwist = 0;

    if (rId === 'torsades') {
      // Smooth continuous helical twist with organic spindle irregularity
      const twistPhase = 2 * Math.PI * 0.24 * beat.startTimeSec + 0.28 * Math.sin(2 * Math.PI * 0.11 * beat.startTimeSec);
      const cosTwist = Math.cos(twistPhase);
      const sinTwist = Math.sin(twistPhase);
      polarity = cosTwist;
      envelope = (0.32 + 0.68 * Math.sqrt(0.06 + 0.94 * sinTwist * sinTwist)) * ampScale * (0.9 + 0.15 * hMorph);
      axisTwist = sinTwist;
    } else {
      const h1 = hashNoise(beat.index * 41 + 7);
      const h2 = hashNoise(beat.index * 73 + 13);
      polarity = h1 >= 0 ? 0.48 + 0.52 * Math.abs(h1) : -(0.48 + 0.52 * Math.abs(h1));
      envelope = (0.66 + 0.34 * h2) * ampScale;
      axisTwist = h2;
    }

    const rMain = 1.15 * envelope * polarity * smoothQrsSpike(localT, midBeat, w);
    const shoulder = 0.44 * envelope * polarity * gaussian(localT, midBeat + w * (1.1 + 0.25 * hShift), w * 0.92);
    const qPre = -0.25 * envelope * polarity * gaussian(localT, midBeat - w * 1.05, w * 0.60);
    const discT = -0.34 * envelope * polarity * skewWave(localT, midBeat + beat.durationSec * 0.45 + beatTShift, 0.042, 0.034);

    acc.qVal += qPre;
    acc.rVal += rMain + shoulder;
    acc.antR += 0.55 * (rMain + shoulder);
    acc.postS += -0.65 * (rMain + shoulder);
    acc.stTVal += discT;
    acc.precordialBias += 0.35 * axisTwist * (rMain + shoulder);
    return;
  }

  // Monomorphic VT, Wide Tachy, Idioventricular, PVC, or wide-QRS AVB3 escape
  if (
    beat.isPvc ||
    rId === 'vt_mono' ||
    rId === 'wide_tachy' ||
    rId === 'idioventricular' ||
    (rId === 'avb_3' && params.qrsDurationMs >= 120)
  ) {
    acc.isVentricularBeat = true;
    const w = Math.max(0.038, qrsWidthSec * 0.36);
    const slurShift = 0.08 * hashNoise(beat.index * 71 + 3);

    const rPrimary = 0.98 * ampScale * gaussian(localT, qrsCenter - w * 0.12, w * 0.72);
    const rSlur = 0.64 * ampScale * gaussian(localT, qrsCenter + w * (0.66 + slurShift), w * 0.68);
    const qLead = -0.24 * ampScale * gaussian(localT, qrsCenter - w * 0.86, w * 0.48);
    const rTotal = rPrimary + rSlur;

    acc.qVal += qLead;
    acc.rVal += rTotal;
    acc.antR += 0.45 * rTotal;
    acc.postS += -0.58 * rTotal;

    const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.24, beat.durationSec * 0.78));
    const tCenter = qrsCenter + qtSec * 0.58 + beatTShift;
    const tLeft = Math.max(0.048, qtSec * 0.22);
    const tRight = Math.max(0.036, qtSec * 0.15);
    const discPolarity = rId === 'avb_3' ? 0.30 : -0.44;
    acc.stTVal += discPolarity * ampScale * beatTJitter * skewWave(localT, tCenter, tLeft, tRight);
    return;
  }

  // Right Bundle Branch Block (rSR' in V1/V2 + wide slurred S in I, V5, V6 + discordant T in V1/V2)
  if (rId === 'rbbb') {
    const w = Math.max(0.115, qrsWidthSec);
    acc.qVal += -0.07 * gaussian(localT, qrsCenter - w * 0.22, 0.0085) * ampScale;
    acc.rVal += 0.92 * smoothQrsSpike(localT, qrsCenter - w * 0.04, 0.014) * ampScale;
    acc.sVal += -0.42 * skewWave(localT, qrsCenter + w * 0.28, 0.016, 0.026) * ampScale;

    acc.antR += 0.48 * gaussian(localT, qrsCenter - w * 0.18, 0.011) * ampScale;
    acc.postS += -0.42 * gaussian(localT, qrsCenter + w * 0.04, 0.013) * ampScale;
    acc.precordialBias += 0.82 * skewWave(localT, qrsCenter + w * 0.28, 0.015, 0.023) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter - halfQrs * 0.45 + qtSec * 0.66 + beatTShift;
    acc.stTVal += params.tWaveMv * beatTJitter * skewWave(localT, tCenter, 0.058, 0.038);
    acc.stDiscordantV1Mv += -0.42 * beatTJitter * skewWave(localT, tCenter - 0.01, 0.054, 0.036);
    return;
  }

  // Left Bundle Branch Block & Right-Ventricular Pacemaker capture
  if (rId === 'lbbb' || rId === 'pacemaker') {
    const w = Math.max(0.135, qrsWidthSec);
    const notch1 = 0.82 * gaussian(localT, qrsCenter - w * 0.14, w * 0.17);
    const notch2 = 0.78 * gaussian(localT, qrsCenter + w * 0.16, w * 0.19);
    acc.rVal += (notch1 + notch2) * ampScale;
    acc.antR += 0.12 * (notch1 + notch2) * ampScale;
    acc.postS += -1.05 * gaussian(localT, qrsCenter, w * 0.21) * ampScale;
    acc.precordialBias += -0.22 * gaussian(localT, qrsCenter, w * 0.22) * ampScale;

    const qtSec = params.qtIntervalMs / 1000;
    const tCenter = qrsCenter + qtSec * 0.58 + beatTShift;
    acc.stTVal +=
      -0.28 * beatTJitter * skewWave(localT, tCenter, 0.066, 0.042) +
      params.stDeviationMv * gaussian(localT, qrsCenter + 0.095, 0.048);
    acc.stDiscordantV1Mv += 0.56 * beatTJitter * skewWave(localT, tCenter - 0.015, 0.068, 0.044);
    return;
  }

  // Standard / Supraventricular / STEMI / Hyperkalemia complexes
  const qCenter = qrsCenter - halfQrs * 0.46;
  const sCenter = qrsCenter + halfQrs * 0.45;
  const isHyperK = rId === 'hyperkalemia';
  const isStemi = rId === 'stemi_anterior';

  if (isHyperK) {
    acc.qVal += -0.06 * gaussian(localT, qCenter, halfQrs * 0.30) * ampScale;
    acc.rVal += 0.95 * gaussian(localT, qrsCenter - halfQrs * 0.06, halfQrs * 0.30) * ampScale;
    acc.sVal += -0.34 * skewWave(localT, sCenter + halfQrs * 0.08, halfQrs * 0.26, halfQrs * 0.42) * ampScale;
    acc.antR += 0.75 * gaussian(localT, qrsCenter - halfQrs * 0.30, halfQrs * 0.28) * ampScale;
    acc.postS += -0.95 * skewWave(localT, qrsCenter + halfQrs * 0.14, halfQrs * 0.26, halfQrs * 0.40) * ampScale;
  } else {
    acc.qVal += -0.09 * smoothQrsSpike(localT, qCenter, halfQrs * 0.24) * ampScale;
    acc.rVal += 1.12 * smoothQrsSpike(localT, qrsCenter, halfQrs * 0.29) * ampScale;
    const sScale = isStemi ? -0.04 : -0.24;
    acc.sVal += sScale * smoothQrsSpike(localT, sCenter, halfQrs * 0.26) * ampScale;

    acc.antR += (isStemi ? 0.85 : 1.0) * smoothQrsSpike(localT, qrsCenter - halfQrs * 0.33, halfQrs * 0.23) * ampScale;
    acc.postS += -(isStemi ? 0.22 : 1.0) * smoothQrsSpike(localT, qrsCenter + halfQrs * 0.08, halfQrs * 0.28) * ampScale;
  }

  const jPoint = sCenter + halfQrs * 0.38;
  const qtSec = Math.min(params.qtIntervalMs / 1000, Math.max(0.22, beat.durationSec * 0.85));
  const tPeakCenter = qrsCenter - halfQrs * 0.45 + qtSec * (isHyperK ? 0.62 : 0.68) + beatTShift;

  let stSeg = 0;
  if (!isStemi && Math.abs(params.stDeviationMv) > 0.002) {
    const inBlend = smoothstep(jPoint - 0.018, jPoint + 0.018, localT);
    const outBlend = 1 - smoothstep(tPeakCenter - 0.025, tPeakCenter + 0.055, localT);
    stSeg = params.stDeviationMv * inBlend * outBlend;
  }

  let tWave = 0;
  if (isHyperK) {
    const tPeak = Math.max(0.78, params.tWaveMv * 2.15) * beatTJitter * respAmp;
    tWave = tPeak * peakedTWave(localT, tPeakCenter, 0.032);
  } else {
    const tLeft = Math.max(0.034, qtSec * 0.165);
    const tRight = Math.max(0.024, qtSec * 0.105);
    tWave = params.tWaveMv * beatTJitter * respAmp * skewWave(localT, tPeakCenter, tLeft, tRight);
  }

  acc.stTVal += stSeg + tWave;

  if (isStemi) {
    const stemiScale = Math.max(0.4, (params.stDeviationMv || 0.28) / 0.28) * respAmp;
    const inBlend = smoothstep(qrsCenter - 0.006, jPoint + 0.014, localT);
    const dome = skewWave(localT, jPoint + 0.068, 0.056, 0.064);
    acc.stAnteriorMv += 0.48 * stemiScale * inBlend * dome;
    acc.stReciprocalMv += -0.19 * stemiScale * smoothstep(jPoint - 0.018, jPoint + 0.016, localT) * skewWave(localT, jPoint + 0.068, 0.048, 0.052);
  }
}

function sampleDipoleAtTime(tSec: number, params: EcgParameters): DipoleSample {
  const rId = params.rhythmId;

  if (rId === 'asystole') {
    const drift = params.baselineWander * (0.35 * Math.sin(2 * Math.PI * 0.18 * tSec) + 0.2 * chaoticSpline(tSec, 0.7, 17));
    const microNoise = params.noiseLevel * (0.45 * chaoticSpline(tSec, 22, 41) + 0.25 * hashNoise(Math.floor(tSec * 1000)));
    return {
      leadI: drift + microNoise,
      leadII: drift * 0.88 + microNoise * 0.9,
      pWaveVal: 0,
      qrsTotal: 0,
      rVal: 0,
      sVal: 0,
      qVal: 0,
      antR: 0,
      postS: 0,
      stTVal: 0,
      spikeVal: 0,
      precordialBias: 0,
      stAnteriorMv: 0,
      stDiscordantV1Mv: 0,
      wanderNoise: drift + microNoise,
      isChaoticOrFlat: true,
      isConcordantVentricular: false,
    };
  }

  if (rId === 'vfib') {
    // Realistic disorganized fibrillatory waves: multi-scale chaotic splines + irregular high-freq ripples
    const c1 = chaoticSpline(tSec, 5.7, 101);
    const c2 = 0.52 * chaoticSpline(tSec + 0.17, 10.6, 307);
    const c3 = 0.24 * chaoticSpline(tSec + 0.05, 16.2, 613);
    const env = 0.42 + 0.58 * (0.5 + 0.5 * chaoticSpline(tSec, 0.9, 881));
    const amp = params.amplitudeMv * 0.56 * env;
    const emg = params.noiseLevel * 0.8 * chaoticSpline(tSec, 32, 1201);
    const baseII = (c1 + c2 + c3) * amp + emg;
    const baseI = (0.65 * chaoticSpline(tSec + 0.04, 5.9, 509) + 0.35 * c2 + 0.2 * c3) * amp * 0.85 + emg * 0.7;
    const prec = (chaoticSpline(tSec + 0.09, 6.4, 701) + 0.35 * c3) * amp * 0.55;
    return {
      leadI: baseI,
      leadII: baseII,
      pWaveVal: 0,
      qrsTotal: baseII,
      rVal: baseII,
      sVal: 0,
      qVal: 0,
      antR: 0,
      postS: 0,
      stTVal: 0,
      spikeVal: 0,
      precordialBias: prec,
      stAnteriorMv: 0,
      stDiscordantV1Mv: 0,
      wanderNoise: 0,
      isChaoticOrFlat: true,
      isConcordantVentricular: false,
    };
  }

  const { prev, curr, next } = getBeatWindowAtTime(tSec, params);

  const acc: BeatContribution = {
    pWaveVal: 0,
    qVal: 0,
    rVal: 0,
    sVal: 0,
    antR: 0,
    postS: 0,
    stTVal: 0,
    spikeVal: 0,
    precordialBias: 0,
    stAnteriorMv: 0,
    stDiscordantV1Mv: 0,
    stReciprocalMv: 0,
    isVentricularBeat: false,
  };

  if (prev) accumulateBeatContribution(tSec, prev, params, acc);
  accumulateBeatContribution(tSec, curr, params, acc);
  accumulateBeatContribution(tSec, next, params, acc);

  // Continuous atrial baseline activities (AFib f-waves, AFlutter F-waves, dissociated AVB3 P-waves)
  let pWaveLeadI = acc.pWaveVal * 0.72;
  let pWaveLeadII = acc.pWaveVal * 1.0;
  let pWavePrecordial = acc.pWaveVal;

  if (rId === 'afib') {
    // Organic bursting fibrillatory f-waves (fine-to-coarse variation)
    const fBurst = 0.45 + 0.55 * Math.abs(chaoticSpline(tSec, 0.95, 881));
    const fWaveBase =
      fBurst *
      (0.052 * chaoticSpline(tSec, 7.1, 911) +
        0.024 * chaoticSpline(tSec + 0.03, 11.3, 947));
    pWaveLeadI = fWaveBase * 0.45;
    pWaveLeadII = fWaveBase * 0.95;
    pWavePrecordial = fWaveBase * 1.25;
  } else if (rId === 'aflutter') {
    // Organic counterclockwise atrial flutter F-waves with subtle natural cycle-to-cycle variation
    const phaseJitter = 0.22 * Math.sin(2 * Math.PI * 0.41 * tSec) + 0.14 * chaoticSpline(tSec, 1.1, 409);
    const ampMod = 0.84 + 0.16 * chaoticSpline(tSec, 1.3, 401);
    const theta = 2 * Math.PI * 5.0 * tSec + phaseJitter;
    const fSawSmooth =
      ampMod *
      (-0.112 * Math.sin(theta) -
        0.046 * Math.sin(2 * theta - 0.32) -
        0.017 * Math.sin(3 * theta - 0.64) -
        0.005 * Math.sin(4 * theta - 0.96));
    pWaveLeadI = fSawSmooth * 0.24;
    pWaveLeadII = fSawSmooth * 1.0;
    pWavePrecordial = -fSawSmooth * 0.65;
  } else if (rId === 'avb_3') {
    const period = 0.769;
    const k = Math.floor(tSec / period);
    const pAt = (idx: number) => {
      const localP = tSec - idx * period;
      const pVar = 1 + 0.06 * hashNoise(idx * 19 + 3);
      return params.pWaveMv * pVar * skewWave(localP, 0.14, 0.026, 0.022);
    };
    const pDissoc = pAt(k - 1) + pAt(k) + pAt(k + 1);
    pWaveLeadI = pDissoc * 0.72;
    pWaveLeadII = pDissoc * 1.0;
    pWavePrecordial = pDissoc;
  }

  const axisRad = (params.axisDegrees * Math.PI) / 180;
  const projI = Math.cos(axisRad);
  const projII = Math.cos(axisRad - Math.PI / 3);

  const qrsTotal = acc.qVal + acc.rVal + acc.sVal;

  // Multi-band organic respiratory & electrode baseline wander
  const wanderBase =
    params.baselineWander *
    (0.55 * Math.sin(2 * Math.PI * 0.21 * tSec) +
      0.28 * Math.cos(2 * Math.PI * 0.08 * tSec) +
      0.22 * chaoticSpline(tSec, 0.55, 1103));
  const wanderI = wanderBase * 0.82 + params.baselineWander * 0.20 * chaoticSpline(tSec + 0.4, 0.42, 1151);

  // Physiological skeletal muscle / EMG micro-texture + faint 60 Hz powerline (looks organic, never geometric)
  const emgEnv = 0.68 + 0.32 * Math.sin(2 * Math.PI * 0.43 * tSec);
  const emgMain =
    params.noiseLevel *
    emgEnv *
    (0.48 * chaoticSpline(tSec, 34, 1201) +
      0.34 * chaoticSpline(tSec + 0.02, 56, 1451) +
      0.22 * chaoticSpline(tSec, 18, 1777) +
      0.14 * Math.sin(2 * Math.PI * 60 * tSec));
  const emgI =
    params.noiseLevel *
    emgEnv *
    (0.42 * chaoticSpline(tSec + 0.05, 36, 1307) +
      0.30 * chaoticSpline(tSec, 52, 1601) +
      0.14 * Math.sin(2 * Math.PI * 60 * tSec));

  const wanderNoise = wanderBase + emgMain;

  const qrsI = qrsTotal * (projI / Math.max(0.35, Math.abs(projII))) * 0.78 + acc.spikeVal * 0.65;
  const qrsII = qrsTotal * (projII >= 0 ? 1 : -0.7) + acc.spikeVal;

  const stTI = acc.stTVal * 0.78;
  const stTII = acc.stTVal + acc.stReciprocalMv;

  return {
    leadI: pWaveLeadI + qrsI + stTI + wanderI + emgI,
    leadII: pWaveLeadII + qrsII + stTII + wanderNoise,
    pWaveVal: pWavePrecordial,
    qrsTotal,
    rVal: acc.rVal,
    sVal: acc.sVal,
    qVal: acc.qVal,
    antR: acc.antR,
    postS: acc.postS,
    stTVal: acc.stTVal,
    spikeVal: acc.spikeVal,
    precordialBias: acc.precordialBias,
    stAnteriorMv: acc.stAnteriorMv,
    stDiscordantV1Mv: acc.stDiscordantV1Mv,
    wanderNoise,
    isChaoticOrFlat: false,
    isConcordantVentricular:
      acc.isVentricularBeat &&
      (rId === 'vt_mono' || rId === 'vt_poly' || rId === 'torsades' || rId === 'wide_tachy' || rId === 'idioventricular'),
  };
}

export function sampleLeadAtTime(tSec: number, lead: LeadName, params: EcgParameters): number {
  const d = sampleDipoleAtTime(tSec, params);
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
    qrsTotal,
    rVal,
    sVal,
    qVal,
    antR,
    postS,
    stTVal,
    spikeVal,
    precordialBias,
    stAnteriorMv,
    stDiscordantV1Mv,
    wanderNoise,
    isChaoticOrFlat,
    isConcordantVentricular,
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

  if (isChaoticOrFlat) {
    switch (lead) {
      case 'V1':
        return -0.7 * leadII + precordialBias;
      case 'V2':
        return -0.5 * leadII + 0.35 * leadI + precordialBias * 0.7;
      case 'V3':
        return 0.45 * leadI + 0.55 * leadII + precordialBias * 0.3;
      case 'V4':
        return 0.75 * leadI + 0.50 * leadII;
      case 'V5':
        return 0.90 * leadI + 0.35 * leadII;
      case 'V6':
        return 0.85 * leadI + 0.20 * leadII;
    }
  }

  if (isConcordantVentricular) {
    // Ventricular tachycardia / idioventricular precordial spatial gradient (concordant broad complexes)
    switch (lead) {
      case 'V1':
        return 0.65 * qrsTotal + 0.65 * stTVal + precordialBias + wanderNoise * 0.8;
      case 'V2':
        return 0.82 * qrsTotal + 0.80 * stTVal + precordialBias * 0.7 + wanderNoise * 0.85;
      case 'V3':
        return 0.96 * qrsTotal + 0.92 * stTVal + precordialBias * 0.35 + wanderNoise * 0.9;
      case 'V4':
        return 1.05 * qrsTotal + 0.98 * stTVal - precordialBias * 0.15 + wanderNoise * 0.9;
      case 'V5':
        return 0.95 * qrsTotal + 0.88 * stTVal - precordialBias * 0.45 + wanderNoise * 0.9;
      case 'V6':
        return 0.82 * qrsTotal + 0.78 * stTVal - precordialBias * 0.6 + wanderNoise * 0.85;
    }
  }

  // Textbook horizontal-plane precordial R-wave progression:
  // V1 (rS) -> V2 (rS taller r, deep S) -> V3 (RS transitional) -> V4 (Rs) -> V5 (qRs) -> V6 (qR)
  switch (lead) {
    case 'V1':
      return (
        0.38 * pWaveVal +
        0.24 * antR +
        0.85 * postS +
        (stDiscordantV1Mv !== 0 ? stDiscordantV1Mv : 0.15 * stTVal) +
        0.70 * spikeVal +
        precordialBias +
        stAnteriorMv * 0.55 +
        wanderNoise * 0.8
      );
    case 'V2':
      return (
        0.48 * pWaveVal +
        0.46 * antR +
        0.96 * postS +
        (stDiscordantV1Mv !== 0 ? stDiscordantV1Mv * 0.85 : 0.95 * stTVal) +
        0.85 * spikeVal +
        precordialBias * 0.55 +
        stAnteriorMv * 1.15 +
        wanderNoise * 0.85
      );
    case 'V3':
      return (
        0.60 * pWaveVal +
        0.74 * rVal +
        2.35 * sVal +
        (stDiscordantV1Mv > 0 ? stDiscordantV1Mv * 0.35 + 0.3 * stTVal : 1.06 * stTVal) +
        0.90 * spikeVal +
        precordialBias * 0.15 +
        stAnteriorMv * 1.10 +
        wanderNoise * 0.9
      );
    case 'V4':
      return (
        0.72 * pWaveVal +
        0.45 * qVal +
        1.05 * rVal +
        1.10 * sVal +
        1.02 * stTVal +
        0.90 * spikeVal -
        precordialBias * 0.25 +
        stAnteriorMv * 0.85 +
        wanderNoise * 0.9
      );
    case 'V5':
      return (
        0.82 * pWaveVal +
        0.95 * qVal +
        1.12 * rVal +
        0.55 * sVal +
        0.92 * stTVal +
        0.85 * spikeVal -
        precordialBias * 0.40 +
        stAnteriorMv * 0.30 +
        wanderNoise * 0.9
      );
    case 'V6':
      return (
        0.78 * pWaveVal +
        0.90 * qVal +
        0.92 * rVal +
        0.30 * sVal +
        0.82 * stTVal +
        0.75 * spikeVal -
        precordialBias * 0.45 +
        wanderNoise * 0.85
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
    nsr: 'Ritmo Sinusal Normal',
    sinus_brady: 'Bradicardia Sinusal',
    sinus_tachy: 'Taquicardia Sinusal',
    sinus_arrhythmia: 'Arritmia Sinusal',
    afib: 'Fibrilación Auricular',
    aflutter: 'Flutter Auricular',
    atach: 'Taquicardia Auricular',
    svt: 'Taquicardia Supraventricular',
    narrow_regular_tachy: 'Taquicardia Regular de QRS Estrecho',
    wide_tachy: 'Taquicardia de QRS Ancho',
    pvc: 'Extrasístoles Ventriculares',
    vt_mono: 'Taquicardia Ventricular Monomórfica',
    vt_poly: 'Taquicardia Ventricular Polimórfica',
    torsades: 'Torsades de Pointes',
    vfib: 'Fibrilación Ventricular',
    avb_1: 'Bloqueo AV de Primer Grado',
    avb_2_mobitz1: 'Bloqueo AV 2.º Grado Mobitz I',
    avb_2_mobitz2: 'Bloqueo AV 2.º Grado Mobitz II',
    avb_3: 'Bloqueo AV Completo (3.º Grado)',
    rbbb: 'Bloqueo de Rama Derecha',
    lbbb: 'Bloqueo de Rama Izquierda',
    junctional_escape: 'Ritmo de Escape de la Unión',
    idioventricular: 'Ritmo Idioventricular',
    pacemaker: 'Ritmo de Marcapasos Ventricular',
    asystole: 'Asistolia',
    pea: 'Actividad Eléctrica Sin Pulso (AESP)',
    stemi_anterior: 'Elevación ST Anterior (SCA)',
    hyperkalemia: 'Hiperpotasemia Severa',
  };
  return labels[id] ?? id;
}
