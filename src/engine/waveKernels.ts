/**
 * Smooth physiological basis kernels (C^1 / C^infinity) for ECG synthesis.
 * Ensures recorder-bandwidth-limited deflections without artificial linear corners.
 */

export function gaussian(x: number, center: number, width: number): number {
  if (width <= 0.0001) return 0;
  const z = (x - center) / width;
  if (Math.abs(z) > 5.0) return 0;
  return Math.exp(-0.5 * z * z);
}

/**
 * Asymmetric skewed Gaussian wave for realistic P and T repolarization morphology.
 * Continuous C^1 derivative across center (zero cusp).
 */
export function skewWave(
  x: number,
  center: number,
  leftSigma: number,
  rightSigma: number
): number {
  const sigma = x < center ? leftSigma : rightSigma;
  if (sigma <= 0.0001) return 0;
  const z = (x - center) / sigma;
  if (Math.abs(z) > 5.2) return 0;
  return Math.exp(-0.5 * z * z);
}

/**
 * Smooth physiological QRS spike (Gaussian + tight core, zero linear tent corners).
 */
export function smoothQrsSpike(x: number, center: number, halfWidth: number): number {
  if (halfWidth <= 0.0001) return 0;
  const z = (x - center) / halfWidth;
  if (Math.abs(z) > 4.2) return 0;
  const z2 = z * z;
  return 0.62 * Math.exp(-0.5 * z2) + 0.38 * Math.exp(-1.55 * z2);
}

/**
 * Asymmetric crisp clinical QRS deflection (steeper activation upstroke, natural recovery limb,
 * sharp yet recorder-bandwidth-limited apex — matches real 0.05-150 Hz 12-lead ECG recordings).
 */
export function crispQrsDeflection(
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
export function peakedTWave(x: number, center: number, halfWidth: number): number {
  if (halfWidth <= 0.0001) return 0;
  const z = (x - center) / halfWidth;
  if (Math.abs(z) > 5.0) return 0;
  const lorentz = 1 / Math.pow(1 + 0.55 * z * z, 1.85);
  const gauss = Math.exp(-0.5 * z * z);
  return 0.65 * lorentz + 0.35 * gauss;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
