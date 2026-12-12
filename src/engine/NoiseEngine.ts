import { EcgParameters, NoisePreset } from '../types/ecg';
import { chaoticSpline } from './RhythmVariabilityEngine';

/**
 * NoiseEngine
 * -----------------------------------------------------------------
 * Controlled hospital artifact & physiological baseline wander engine:
 * - Multi-band respiratory & electrode-skin baseline wander
 * - Band-limited EMG muscle tremor bursts without destroying QRS legibility
 * - 60 Hz AC mains interference (controlled clinical hum or full artifact mode)
 * - Hypothermia shivering micro-tremor & motion / loose-electrode burst artifacts
 * - Independent per-precordial electrode noise channels
 */

export function applyNoisePreset(params: EcgParameters, _preset?: NoisePreset): EcgParameters {
  return {
    ...params,
    noiseLevel: Math.max(params.noiseLevel, 0.085),
    baselineWander: Math.max(params.baselineWander, 0.13),
  };
}

export function computeHospitalNoise(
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

export function buildPrecordialNoiseTuple(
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

export interface LeadNoiseResult {
  wanderBase: number;
  wanderI: number;
  emgMain: number;
  emgI: number;
  wanderNoise: number;
  precordialNoise: [number, number, number, number, number, number];
}

export function computeLeadArtifactsAndNoise(
  tSec: number,
  params: EcgParameters,
  precordialOnlyIdx?: number
): LeadNoiseResult {
  const rId = params.rhythmId;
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
  } else if (rId === 'artifact_baseline_wander' && (params.baselineWander > 0 || params.noiseLevel > 0)) {
    wanderBase +=
      0.14 * Math.sin(2 * Math.PI * 0.24 * tSec) +
      0.06 * Math.sin(2 * Math.PI * 0.49 * tSec + 0.7);
    wanderI +=
      0.10 * Math.sin(2 * Math.PI * 0.24 * tSec + 0.35) +
      0.05 * Math.sin(2 * Math.PI * 0.43 * tSec + 1.1);
  }

  const ac60Mv = rId === 'artifact_ac_60hz' ? 0.095 * Math.sin(2 * Math.PI * 60 * tSec) : 0;
  const shiverMv =
    rId === 'hypothermia' && params.noiseLevel > 0
      ? 0.028 *
        (0.35 + 0.65 * Math.max(0, chaoticSpline(tSec, 1.35, 3907))) *
        (0.55 * chaoticSpline(tSec, 32, 3911) + 0.45 * chaoticSpline(tSec + 0.01, 46, 3929))
      : 0;

  const emgMain = ac60Mv + shiverMv + mainNoise.emg;
  const emgI = ac60Mv * 0.85 + shiverMv * 0.8 + sideNoise.emg * 0.92;
  const wanderNoise = wanderBase + emgMain;

  const precordialNoise = buildPrecordialNoiseTuple(
    tSec,
    params.noiseLevel,
    params.baselineWander,
    wanderBase,
    emgMain,
    precordialOnlyIdx
  );

  return {
    wanderBase,
    wanderI,
    emgMain,
    emgI,
    wanderNoise,
    precordialNoise,
  };
}
