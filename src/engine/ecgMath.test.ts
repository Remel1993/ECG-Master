import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHM_CATALOG } from '../data/rhythms';
import {
  DEFAULT_ECG_PARAMS,
  generateLeadSeries,
  sampleAllLeadsAtTime,
  validateEcgCoherence,
} from './ecgMath';

test('Einthoven and Goldberger mathematical identities hold across all 12 leads and all rhythms', () => {
  for (const r of RHYTHM_CATALOG) {
    const sample = sampleAllLeadsAtTime(0.42, r.defaultParams);
    const einthovenDiff = Math.abs(sample.II - (sample.I + sample.III));
    assert.ok(einthovenDiff < 1e-6, `Einthoven failed for ${r.id}: diff=${einthovenDiff}`);

    const avrExpected = -(sample.I + sample.II) / 2;
    const avlExpected = sample.I - sample.II / 2;
    const avfExpected = sample.II - sample.I / 2;

    assert.ok(Math.abs(sample.aVR - avrExpected) < 1e-6);
    assert.ok(Math.abs(sample.aVL - avlExpected) < 1e-6);
    assert.ok(Math.abs(sample.aVF - avfExpected) < 1e-6);
  }
});

test('Precordial leads produce distinct spatial projections rather than identical copies', () => {
  const v1 = generateLeadSeries('V1', DEFAULT_ECG_PARAMS, 1.0, 500, 0);
  const v5 = generateLeadSeries('V5', DEFAULT_ECG_PARAMS, 1.0, 500, 0);

  let maxAbsDiff = 0;
  for (let i = 0; i < v1.length; i++) {
    maxAbsDiff = Math.max(maxAbsDiff, Math.abs(v1[i] - v5[i]));
  }
  assert.ok(maxAbsDiff > 0.25, 'V1 and V5 must differ significantly in QRS polarity/morphology');
});

test('All pathologies remain smooth without artificial jump discontinuities at 1000 Hz', () => {
  for (const r of RHYTHM_CATALOG) {
    if (r.id === 'pacemaker') continue; // pacemaker spike is intentionally a 2ms electrical stimulus pulse
    const series = generateLeadSeries('II', { ...r.defaultParams, noiseLevel: 0 }, 5.0, 1000, 0);
    let maxStep = 0;
    for (let i = 1; i < series.length; i++) {
      maxStep = Math.max(maxStep, Math.abs(series[i] - series[i - 1]));
    }
    assert.ok(
      maxStep < 0.14,
      `Pathology ${r.id} had excessive 1ms step discontinuity (${maxStep.toFixed(4)} mV)`
    );
  }
});

test('STEMI anterior produces ST elevation in V2-V4 with reciprocal depression in II', () => {
  const stemi = RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterior')!.defaultParams;
  const v2 = generateLeadSeries('V2', { ...stemi, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);
  const ii = generateLeadSeries('II', { ...stemi, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);

  const v2Peak = Math.max(...Array.from(v2));
  const iiMin = Math.min(...Array.from(ii));
  assert.ok(v2Peak > 0.45, `Expected strong positive V2 ST-T dome, got ${v2Peak}`);
  assert.ok(iiMin < -0.1, `Expected reciprocal depression in II, got ${iiMin}`);
});

test('Consecutive beats exhibit subtle physiological respiratory and beat-to-beat variation', () => {
  const s = generateLeadSeries('II', DEFAULT_ECG_PARAMS, 6.0, 500, 0);
  // Compare peak R amplitudes across separate 1-second windows
  const peaks: number[] = [];
  for (let sec = 0; sec < 5; sec++) {
    let maxVal = -Infinity;
    for (let i = sec * 500; i < (sec + 1) * 500; i++) {
      maxVal = Math.max(maxVal, s[i]);
    }
    peaks.push(maxVal);
  }
  const range = Math.max(...peaks) - Math.min(...peaks);
  assert.ok(range > 0.02 && range < 0.35, `Expected subtle natural R-peak variation, got ${range}`);
});

test('Asystole produces near-flat signal within minimal drift bounds', () => {
  const series = generateLeadSeries(
    'II',
    { ...DEFAULT_ECG_PARAMS, rhythmId: 'asystole', heartRate: 0, baselineWander: 0.01, noiseLevel: 0.005 },
    2.0,
    500,
    0
  );
  let peak = 0;
  for (let i = 0; i < series.length; i++) {
    peak = Math.max(peak, Math.abs(series[i]));
  }
  assert.ok(peak < 0.03, `Expected flatline amplitude < 0.03 mV, got ${peak}`);
});

test('Physiological coherence validator flags non-physiological parameters', () => {
  const normal = validateEcgCoherence(DEFAULT_ECG_PARAMS);
  assert.equal(normal.isPhysiological, true);
  assert.equal(normal.warnings.length, 0);
  assert.ok(normal.qtcBazettMs > 350 && normal.qtcBazettMs < 460);

  const extreme = validateEcgCoherence({
    ...DEFAULT_ECG_PARAMS,
    heartRate: 270,
    prIntervalMs: 70,
    qtIntervalMs: 500,
  });
  assert.equal(extreme.isPhysiological, false);
  assert.ok(extreme.warnings.length >= 2);
});
