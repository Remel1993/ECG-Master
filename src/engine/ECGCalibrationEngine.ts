/**
 * ECGCalibrationEngine
 * -----------------------------------------------------------------
 * Encapsulates clinical ECG millimetric paper calibration standards:
 * - Standard paper speed: 25 mm/s (or 50 mm/s fast sweep)
 * - Standard gain: 10 mm/mV (or 5 / 20 mm/mV)
 * - Small square (1 mm): 40 ms @ 25 mm/s, 0.1 mV @ 10 mm/mV
 * - Large square (5 mm): 200 ms @ 25 mm/s, 0.5 mV @ 10 mm/mV
 * - Standard calibration pulse: 1 mV (10 mm) × 200 ms (5 mm)
 */

export interface EcgCalibrationMetrics {
  speedMmPerSec: 25 | 50;
  gainMmPerMv: 5 | 10 | 20;
  smallSquareMs: number;
  largeSquareMs: number;
  smallSquareMv: number;
  largeSquareMv: number;
  pulseWidthMm: number;
  pulseHeightMm: number;
}

export const ECG_PAPER_STANDARDS = {
  SMALL_SQUARE_MM: 1,
  LARGE_SQUARE_MM: 5,
  STANDARD_SPEED_MM_S: 25 as const,
  FAST_SPEED_MM_S: 50 as const,
  STANDARD_GAIN_MM_MV: 10 as const,
  LOW_GAIN_MM_MV: 5 as const,
  HIGH_GAIN_MM_MV: 20 as const,
  CALIBRATION_MV: 1.0,
  CALIBRATION_DURATION_SEC: 0.2,
};

export function getCalibrationMetrics(
  speedMmPerSec: 25 | 50 = 25,
  gainMmPerMv: 5 | 10 | 20 = 10
): EcgCalibrationMetrics {
  const smallSquareMs = Number(((1 / speedMmPerSec) * 1000).toFixed(2));
  const largeSquareMs = Number(((5 / speedMmPerSec) * 1000).toFixed(2));
  const smallSquareMv = Number((1 / gainMmPerMv).toFixed(3));
  const largeSquareMv = Number((5 / gainMmPerMv).toFixed(3));

  return {
    speedMmPerSec,
    gainMmPerMv,
    smallSquareMs,
    largeSquareMs,
    smallSquareMv,
    largeSquareMv,
    pulseWidthMm: speedMmPerSec * ECG_PAPER_STANDARDS.CALIBRATION_DURATION_SEC,
    pulseHeightMm: gainMmPerMv * ECG_PAPER_STANDARDS.CALIBRATION_MV,
  };
}

export function timeSecToMm(sec: number, speedMmPerSec: 25 | 50 = 25): number {
  return sec * speedMmPerSec;
}

export function mvToMm(mv: number, gainMmPerMv: 5 | 10 | 20 = 10): number {
  return mv * gainMmPerMv;
}

export function mmToMs(mm: number, speedMmPerSec: 25 | 50 = 25): number {
  return (mm / speedMmPerSec) * 1000;
}

export function mmToMv(mm: number, gainMmPerMv: 5 | 10 | 20 = 10): number {
  return mm / gainMmPerMv;
}
