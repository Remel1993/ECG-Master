export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (min >= max) return min;
  return Math.min(max, Math.max(min, value));
}

export function countStepDecimals(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  const text = step.toString();
  if (text.includes('e-')) {
    const exp = Number(text.split('e-')[1]);
    return Number.isFinite(exp) ? exp : 4;
  }
  const dot = text.indexOf('.');
  return dot === -1 ? 0 : text.length - dot - 1;
}

export function snapToStep(value: number, min: number, max: number, step: number): number {
  const clamped = clampNumber(value, min, max);
  if (!Number.isFinite(step) || step <= 0) return clamped;
  const decimals = Math.max(countStepDecimals(step), countStepDecimals(min));
  const stepsFromMin = Math.round((clamped - min) / step);
  const snapped = min + stepsFromMin * step;
  const rounded = Number(snapped.toFixed(decimals));
  return clampNumber(rounded, min, max);
}

export function valueToPercent(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  const clamped = clampNumber(value, min, max);
  return ((clamped - min) / (max - min)) * 100;
}

export function pointerXToSteppedValue(
  clientX: number,
  trackRect: { left: number; width: number },
  min: number,
  max: number,
  step: number,
): number {
  if (!Number.isFinite(trackRect.width) || trackRect.width <= 0) {
    return snapToStep(min, min, max, step);
  }
  const ratio = clampNumber((clientX - trackRect.left) / trackRect.width, 0, 1);
  const raw = min + ratio * (max - min);
  return snapToStep(raw, min, max, step);
}

export function stepValueByDelta(
  current: number,
  deltaSteps: number,
  min: number,
  max: number,
  step: number,
): number {
  const effectiveStep = Number.isFinite(step) && step > 0 ? step : (max - min) / 100;
  return snapToStep(current + deltaSteps * effectiveStep, min, max, effectiveStep);
}
