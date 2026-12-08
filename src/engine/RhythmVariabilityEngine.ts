import { EcgParameters } from '../types/ecg';

/**
 * RhythmVariabilityEngine
 * -----------------------------------------------------------------
 * Deterministic physiological micro-variability and chaotic spline engine:
 * - Hash-seeded PRNG for reproducible yet non-repetitive cycle jitter
 * - C^1 cubic Catmull-Rom chaotic spline for AFib / VFib / EMG envelopes
 * - Beat-to-beat autonomic breathing amplitude & frontal axis modulation
 * - Frank-Starling filling effect (irregular R-R & post-extrasystolic potentiation)
 * - Electrical alternans modulation
 */

export function hashNoise(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return (x / 0xffffffff) * 2 - 1;
}

export function hashStringSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Band-limited C^1 chaotic spline wave.
 * Produces smooth non-periodic undulations of varying width and amplitude.
 */
export function chaoticSpline(tSec: number, rateHz: number, seedOffset: number): number {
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

export interface BeatVariabilityProfile {
  respAmp: number;
  beatAmpJitter: number;
  beatTJitter: number;
  beatPJitter: number;
  beatWidthJitter: number;
  beatTShift: number;
  beatStMicroMv: number;
  axisBeatShiftDeg: number;
  fillingMod: number;
  alternansMod: number;
  ampScale: number;
}

export function computeBeatVariability(
  beatIndex: number,
  beatStartTimeSec: number,
  beatDurationSec: number,
  isPvc: boolean,
  isPostEctopicRecovery: boolean,
  ectopicFocusIndex: number,
  params: EcgParameters
): BeatVariabilityProfile {
  const rId = params.rhythmId;
  const rhythmSeed = rId === 'nsr' ? 0 : hashStringSeed(rId) & 0x3ff;
  const respPhase = 2 * Math.PI * 0.23 * beatStartTimeSec;
  const varScale = params.variability;

  const respAmp =
    1 +
    (0.055 + varScale * 0.25) * Math.sin(respPhase) +
    0.018 * Math.cos(respPhase * 2.1);

  const beatSeed = beatIndex === 0 ? 0 : rhythmSeed;
  const beatAmpJitter = 1 + 0.042 * hashNoise(beatIndex * 13 + 5 + beatSeed);
  const beatTJitter = 1 + 0.068 * hashNoise(beatIndex * 29 + 7 + beatSeed);
  const beatPJitter = 1 + 0.095 * hashNoise(beatIndex * 43 + 11 + beatSeed);
  const beatWidthJitter = 1 + 0.032 * hashNoise(beatIndex * 61 + 19 + beatSeed);
  const beatTShift = 0.007 * hashNoise(beatIndex * 83 + 23 + beatSeed);
  const beatStMicroMv =
    varScale > 0 && beatIndex > 0
      ? (0.005 * Math.sin(respPhase + 0.7) + 0.003 * hashNoise(beatIndex * 71 + 31 + rhythmSeed)) *
        Math.min(1.4, 0.7 + varScale * 2)
      : 0;

  let axisBeatShiftDeg =
    (5.0 + varScale * 18) * Math.sin(respPhase + 0.4) +
    2.5 * hashNoise(beatIndex * 37 + 17 + beatSeed);

  if (rId === 'bidirectional_vt') {
    axisBeatShiftDeg = beatIndex % 2 === 0 ? -58 : 68;
  } else if (isPvc && rId === 'pvc_polymorphic') {
    const focusAxes = [-65, 95, -20];
    axisBeatShiftDeg = focusAxes[Math.abs(ectopicFocusIndex) % focusAxes.length];
  } else if (isPvc) {
    axisBeatShiftDeg += -42;
  }

  const rrRatio = Math.max(
    0.65,
    Math.min(1.25, beatDurationSec / Math.max(0.25, 60 / Math.max(20, params.heartRate)))
  );

  const fillingMod =
    rId === 'afib' || rId === 'wpw_afib'
      ? 0.72 + 0.28 * rrRatio
      : isPostEctopicRecovery
      ? 1.12
      : 1.0;

  const alternansMod = rId === 'electrical_alternans' ? (beatIndex % 2 === 0 ? 1.18 : 0.54) : 1.0;
  const ampScale = params.amplitudeMv * respAmp * beatAmpJitter * fillingMod * alternansMod;

  return {
    respAmp,
    beatAmpJitter,
    beatTJitter,
    beatPJitter,
    beatWidthJitter,
    beatTShift,
    beatStMicroMv,
    axisBeatShiftDeg,
    fillingMod,
    alternansMod,
    ampScale,
  };
}
