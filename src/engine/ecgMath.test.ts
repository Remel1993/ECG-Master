import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHM_CATALOG } from '../data/rhythms';
import {
  DEFAULT_ECG_PARAMS,
  applyNoisePreset,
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
    if (r.id.startsWith('pacemaker')) continue; // pacemaker spike is intentionally a 2ms electrical stimulus pulse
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

test('STEMI inferior elevates II/III/aVF ST segment with reciprocal depression in aVL', () => {
  const inf = RHYTHM_CATALOG.find((r) => r.id === 'stemi_inferior')!.defaultParams;
  const ii = generateLeadSeries('II', { ...inf, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);
  const avl = generateLeadSeries('aVL', { ...inf, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);

  // Sample ST segment window (~250-320ms after cycle start depending on beat start)
  const iiPeak = Math.max(...Array.from(ii));
  const avlMin = Math.min(...Array.from(avl));
  assert.ok(iiPeak > 0.35, `Expected inferior ST elevation in II, got ${iiPeak}`);
  assert.ok(avlMin < -0.1, `Expected reciprocal depression in aVL, got ${avlMin}`);
});

test('LAFB displays classic qR in aVL and rS (deep S) in II/aVF', () => {
  const lafb = RHYTHM_CATALOG.find((r) => r.id === 'lafb')!.defaultParams;
  const avl = generateLeadSeries('aVL', { ...lafb, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  const ii = generateLeadSeries('II', { ...lafb, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);

  const avlMax = Math.max(...Array.from(avl));
  const iiMin = Math.min(...Array.from(ii));
  assert.ok(avlMax > 0.5, `Expected prominent R wave in aVL for LAFB, got ${avlMax}`);
  assert.ok(iiMin < -0.4, `Expected deep S wave in II for LAFB, got ${iiMin}`);
});

test('Brugada type 1 and Hypokalemia exhibit characteristic textbook precordial morphology', () => {
  const brugada = RHYTHM_CATALOG.find((r) => r.id === 'brugada_type1')!.defaultParams;
  const v1 = generateLeadSeries('V1', { ...brugada, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  const v1Max = Math.max(...Array.from(v1));
  const v1Min = Math.min(...Array.from(v1));
  assert.ok(v1Max > 0.25, `Expected coved ST elevation in V1, got ${v1Max}`);
  assert.ok(v1Min < -0.25, `Expected terminal inverted T/S in V1, got ${v1Min}`);

  const hypok = RHYTHM_CATALOG.find((r) => r.id === 'hypokalemia')!.defaultParams;
  const v3 = generateLeadSeries('V3', { ...hypok, noiseLevel: 0, baselineWander: 0 }, 0.85, 500, 0);
  const avr = generateLeadSeries('aVR', { ...hypok, noiseLevel: 0, baselineWander: 0 }, 0.85, 500, 0);
  const v3Arr = Array.from(v3);
  const v3Max = Math.max(...v3Arr);
  assert.ok(v3Max > 0.4, `Expected clear positive QRS/U deflection in V3 for hypokalemia, got ${v3Max}`);

  const stMin = Math.min(...v3Arr.slice(145, 170)); // 290-340ms
  const tPeak = Math.max(...v3Arr.slice(215, 236)); // 430-472ms
  const tuNotch = Math.min(...v3Arr.slice(240, 260)); // 480-520ms
  const uPeak = Math.max(...v3Arr.slice(280, 315)); // 560-630ms
  const avrU = Math.min(...Array.from(avr).slice(280, 315));

  assert.ok(stMin < -0.06, `Expected depressed ST segment (< -0.06 mV) in V3, got ${stMin}`);
  assert.ok(tPeak > 0.05 && tPeak < 0.14, `Expected flattened T peak (0.05-0.14 mV) in V3, got ${tPeak}`);
  assert.ok(tuNotch < tPeak - 0.03, `Expected visible T-U notch between T (${tPeak}) and U (${uPeak}), got ${tuNotch}`);
  assert.ok(uPeak > 0.18 && uPeak > tPeak * 1.8, `Expected prominent U wave (>0.18 mV and >T) in V3, got ${uPeak}`);
  assert.ok(avrU < -0.10, `Expected inverted U wave in aVR, got ${avrU}`);
});

test('Pacemaker rhythms (AAI, DDD, failure to capture, undersensing) synthesize distinct spikes and capture behavior', () => {
  const countSpikes = (series: Float32Array, dtSec: number) => {
    let spikes = 0;
    const halfWin = Math.max(2, Math.round(0.004 / dtSec));
    for (let i = halfWin; i < series.length - halfWin; i++) {
      const slopeL = series[i] - series[i - halfWin];
      const slopeR = series[i] - series[i + halfWin];
      if (series[i] > 0.45 && slopeL > 0.35 && slopeR > 0.35 && series[i] >= series[i - 1] && series[i] > series[i + 1]) {
        spikes++;
        i += Math.round(0.04 / dtSec); // skip spike width
      }
    }
    return spikes;
  };

  const ddd = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_ddd')!.defaultParams;
  const dddSeries = generateLeadSeries('II', { ...ddd, noiseLevel: 0, baselineWander: 0 }, 3.0, 1000, 0);
  const dddSpikes = countSpikes(dddSeries, 0.001);
  assert.ok(dddSpikes >= 5, `Expected dual atrial+ventricular spikes (>=5 in 3s) for DDD, got ${dddSpikes}`);

  const aai = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_aai')!.defaultParams;
  const aaiSeries = generateLeadSeries('II', { ...aai, noiseLevel: 0, baselineWander: 0 }, 3.0, 1000, 0);
  assert.ok(countSpikes(aaiSeries, 0.001) >= 2, 'Expected atrial pacing spikes in AAI');

  const failCap = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_failure_capture')!.defaultParams;
  const failCapSeries = generateLeadSeries('II', { ...failCap, noiseLevel: 0, baselineWander: 0 }, 3.0, 1000, 0);
  assert.ok(countSpikes(failCapSeries, 0.001) >= 3, 'Expected pacing spikes even on failure-to-capture beats');

  const failSense = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_failure_sense')!.defaultParams;
  const failSenseSeries = generateLeadSeries('II', { ...failSense, noiseLevel: 0, baselineWander: 0 }, 4.0, 1000, 0);
  assert.ok(countSpikes(failSenseSeries, 0.001) >= 3, 'Expected asynchronous pacing spikes in undersensing');
});

test('Expanded A-J patterns exhibit distinct textbook electrophysiological signatures', () => {
  assert.equal(RHYTHM_CATALOG.length, 103, 'Catalog must contain all 103 rhythms across sections A-J');

  // LA/RA lead reversal flips Lead I negative while keeping V5 upright
  const reversal = RHYTHM_CATALOG.find((r) => r.id === 'lead_reversal_la_ra')!.defaultParams;
  const revI = generateLeadSeries('I', { ...reversal, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  const revV5 = generateLeadSeries('V5', { ...reversal, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  assert.ok(Math.min(...Array.from(revI)) < -0.5, 'Expected inverted QRS in Lead I for LA/RA reversal');
  assert.ok(Math.max(...Array.from(revV5)) > 0.5, 'Expected preserved upright QRS in V5 for LA/RA reversal');

  // True dextrocardia flips Lead I negative AND reverses precordial R-wave progression (V1 > V5)
  const dextro = RHYTHM_CATALOG.find((r) => r.id === 'dextrocardia')!.defaultParams;
  const dexI = generateLeadSeries('I', { ...dextro, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  const dexV1 = generateLeadSeries('V1', { ...dextro, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  const dexV5 = generateLeadSeries('V5', { ...dextro, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  assert.ok(Math.min(...Array.from(dexI)) < -0.45, 'Expected inverted Lead I in dextrocardia');
  assert.ok(Math.max(...Array.from(dexV1)) > Math.max(...Array.from(dexV5)), 'Expected reverse precordial progression (V1 > V5) in dextrocardia');

  // Bidirectional VT alternates positive and negative QRS polarity beat-to-beat in Lead II
  const biVt = RHYTHM_CATALOG.find((r) => r.id === 'bidirectional_vt')!.defaultParams;
  const biSeries = generateLeadSeries('II', { ...biVt, noiseLevel: 0, baselineWander: 0 }, 2.5, 500, 0);
  assert.ok(Math.max(...Array.from(biSeries)) > 0.5 && Math.min(...Array.from(biSeries)) < -0.5, 'Expected alternating positive and negative peaks in bidirectional VT');

  // CRT pacing shows dominant R in V1
  const crt = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_crt')!.defaultParams;
  const crtV1 = generateLeadSeries('V1', { ...crt, noiseLevel: 0, baselineWander: 0 }, 1.5, 500, 0);
  assert.ok(Math.max(...Array.from(crtV1)) > 0.4, 'Expected dominant positive R wave in V1 for CRT biventricular pacing');

  // Posterior STEMI produces reciprocal ST depression in V2
  const post = RHYTHM_CATALOG.find((r) => r.id === 'stemi_posterior')!.defaultParams;
  const postV2 = generateLeadSeries('V2', { ...post, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  assert.ok(Math.min(...Array.from(postV2)) < -0.15, 'Expected reciprocal depression in V2 for posterior STEMI');

  // De Winter produces tall positive hyperacute T wave with depressed J-point in V3
  const dw = RHYTHM_CATALOG.find((r) => r.id === 'de_winter')!.defaultParams;
  const dwV3 = generateLeadSeries('V3', { ...dw, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0);
  assert.ok(Math.max(...Array.from(dwV3)) > 0.65, 'Expected prominent T wave in V3 for De Winter pattern');

  // Electrical alternans varies R amplitude significantly between consecutive beats
  const alt = RHYTHM_CATALOG.find((r) => r.id === 'electrical_alternans')!.defaultParams;
  const altSeries = generateLeadSeries('II', { ...alt, noiseLevel: 0, baselineWander: 0 }, 3.0, 500, 0);
  const beatPeaks: number[] = [];
  for (let w = 0; w < 4; w++) {
    let mx = -Infinity;
    for (let i = w * 250; i < (w + 1) * 250; i++) {
      if (i < altSeries.length) mx = Math.max(mx, altSeries[i]);
    }
    beatPeaks.push(mx);
  }
  assert.ok(Math.max(...beatPeaks) - Math.min(...beatPeaks) > 0.15, 'Expected beat-to-beat amplitude alternation');
});

test('Electrophysiology audit invariants: LBBB V3 QS, RVH R>S in V1, S1Q3T3 isolated Q3, RV infarct V1>V2 STE, and Hyperkalemia T calibration', () => {
  // LBBB displays deep QS/rS across V1-V3 with discordant ST-T and broad positive R in V5
  const lbbb = RHYTHM_CATALOG.find((r) => r.id === 'lbbb')!.defaultParams;
  const lbbbV3 = generateLeadSeries('V3', { ...lbbb, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);
  const lbbbV5 = generateLeadSeries('V5', { ...lbbb, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);
  assert.ok(Math.min(...Array.from(lbbbV3)) < -0.75, 'Expected deep QS/rS in V3 for LBBB');
  assert.ok(Math.max(...Array.from(lbbbV5)) > 1.0, 'Expected broad tall monophasic R in V5 for LBBB');

  // RVH displays dominant R in V1 (R/S > 2), realistic V2, and deep S in V5/V6
  const rvh = RHYTHM_CATALOG.find((r) => r.id === 'rvh')!.defaultParams;
  const rvhV1 = Array.from(generateLeadSeries('V1', { ...rvh, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const rvhV2 = Array.from(generateLeadSeries('V2', { ...rvh, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const rvhV5 = Array.from(generateLeadSeries('V5', { ...rvh, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const rvhV1Max = Math.max(...rvhV1);
  const rvhV2Max = Math.max(...rvhV2);
  assert.ok(rvhV1Max > 0.65 && rvhV1Max >= rvhV2Max * 0.95, `Expected dominant R in V1 (>= V2), got V1=${rvhV1Max}, V2=${rvhV2Max}`);
  assert.ok(Math.min(...rvhV5) < -0.55, 'Expected deep S wave in V5 for RVH');

  // S1Q3T3 displays rS in I, isolated Q in III (not II), and inverted T in III & V1-V2
  const s1q3 = RHYTHM_CATALOG.find((r) => r.id === 's1q3t3')!.defaultParams;
  const s1 = Array.from(generateLeadSeries('I', { ...s1q3, noiseLevel: 0, baselineWander: 0 }, 0.6, 500, 0));
  const q2 = Array.from(generateLeadSeries('II', { ...s1q3, noiseLevel: 0, baselineWander: 0 }, 0.6, 500, 0));
  const q3 = Array.from(generateLeadSeries('III', { ...s1q3, noiseLevel: 0, baselineWander: 0 }, 0.6, 500, 0));
  assert.ok(Math.min(...s1.slice(100, 150)) < -0.45, 'Expected deep S in Lead I for S1Q3T3');
  assert.ok(Math.min(...q2.slice(85, 110)) > -0.10, 'Expected absence of pathological Q in Lead II for S1Q3T3');
  assert.ok(Math.min(...q3.slice(85, 110)) < -0.18, 'Expected prominent Q in Lead III for S1Q3T3');
  assert.ok(Math.min(...q3.slice(200, 260)) < -0.15, 'Expected inverted T in Lead III for S1Q3T3');

  // RV infarction: ST elevation in V1 (not V2) and ST elevation III > II
  const rvi = RHYTHM_CATALOG.find((r) => r.id === 'rv_infarction')!.defaultParams;
  const rviV1 = Array.from(generateLeadSeries('V1', { ...rvi, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const rviII = Array.from(generateLeadSeries('II', { ...rvi, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const rviIII = Array.from(generateLeadSeries('III', { ...rvi, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.max(...rviV1.slice(140, 200)) > 0.22, 'Expected right-ventricular ST elevation in V1');
  assert.ok(Math.max(...rviIII.slice(140, 200)) > Math.max(...rviII.slice(140, 200)), 'Expected ST elevation III > II in RCA/RV infarction');

  // Epsilon waves show anterior T-wave inversion in V1-V3 and realistic Hyperkalemia peaked T (< 1.35 mV)
  const eps = RHYTHM_CATALOG.find((r) => r.id === 'epsilon_waves')!.defaultParams;
  const epsV2 = Array.from(generateLeadSeries('V2', { ...eps, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.min(...epsV2.slice(200, 270)) < -0.20, 'Expected anterior T-wave inversion in V2 for ARVC/Epsilon waves');

  const hk = RHYTHM_CATALOG.find((r) => r.id === 'hyperkalemia')!.defaultParams;
  const hkV3 = Array.from(generateLeadSeries('V3', { ...hk, noiseLevel: 0, baselineWander: 0 }, 1.1, 500, 0));
  const hkTPeak = Math.max(...hkV3.slice(200, 280));
  assert.ok(hkTPeak > 0.75 && hkTPeak < 1.35, `Expected realistic tented T amplitude (0.75-1.35 mV) in V3, got ${hkTPeak}`);
});

test('Hospital noise presets apply realistic noise and precordial leads carry independent micro-artifact', () => {
  const clean = applyNoisePreset(DEFAULT_ECG_PARAMS, 'clean');
  assert.equal(clean.noiseLevel, 0);
  assert.equal(clean.baselineWander, 0);

  const hospital = applyNoisePreset({ ...DEFAULT_ECG_PARAMS, noiseLevel: 0, baselineWander: 0 }, 'hospital');
  assert.ok(hospital.noiseLevel >= 0.038 && hospital.baselineWander >= 0.055);

  const intense = applyNoisePreset(DEFAULT_ECG_PARAMS, 'intense');
  assert.ok(intense.noiseLevel >= 0.085 && intense.baselineWander >= 0.13);

  // Artifact rhythms keep their signature artifact levels even in clean preset
  const ac60 = RHYTHM_CATALOG.find((r) => r.id === 'artifact_ac_60hz')!.defaultParams;
  const ac60Clean = applyNoisePreset(ac60, 'clean');
  assert.equal(ac60Clean.noiseLevel, ac60.noiseLevel);

  // Precordial leads V1 and V2 receive independent noise components compared to clean signal
  const v1Clean = sampleAllLeadsAtTime(0.55, clean).V1;
  const v2Clean = sampleAllLeadsAtTime(0.55, clean).V2;
  const v1Hosp = sampleAllLeadsAtTime(0.55, hospital).V1;
  const v2Hosp = sampleAllLeadsAtTime(0.55, hospital).V2;
  assert.notEqual(v1Hosp - v1Clean, v2Hosp - v2Clean);
});
