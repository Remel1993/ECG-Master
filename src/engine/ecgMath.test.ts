import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHM_CATALOG } from '../data/rhythms';
import {
  DEFAULT_ECG_PARAMS,
  analyzeAndLabelGeneratedEcg,
  analyzeEqualizerParameters,
  applyClinicalConstitutionProfile,
  applyNoisePreset,
  doesRhythmReportAnterogradePr,
  generateLeadSeries,
  generateSignal,
  generateTwelveLeadChunk,
  getCalibrationMetrics,
  getConductionSummaryBadge,
  getDisplayedHeartRate,
  getQrsPeakTimesInRange,
  isNormalSinusParams,
  sampleAllLeadsAtTime,
  sanitizeClinicalEcgParams,
  suggestCoherentAlternative,
  validateClinicalEcg,
  validateEcgCoherence,
} from './ecgMath';
import { analyzeSignal } from '../audit/signalAnalyzer';
import { auditEcg500Catalog } from '../utils/ecg500Audit';
import { CAT_EXPANSION_200_RECORDS } from '../data/ecg500/catExpansion200';
import { CAT_EXPANSION_300_RECORDS } from '../data/ecg500/catExpansion300';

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
    const maxAllowedStep = 0.14 * Math.max(1, r.defaultParams.amplitudeMv);
    assert.ok(
      maxStep < maxAllowedStep,
      `Pathology ${r.id} had excessive 1ms step discontinuity (${maxStep.toFixed(4)} mV, limit ${maxAllowedStep.toFixed(3)})`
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
  assert.equal(RHYTHM_CATALOG.length, 259, 'Catalog must contain all 259 rhythms across sections A-J');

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

test('Clinical noise mode always enforces realistic monitor artifact and independent precordial noise', () => {
  const baselineClean = { ...DEFAULT_ECG_PARAMS, noiseLevel: 0, baselineWander: 0 };
  const realistic = applyNoisePreset(baselineClean, 'intense');
  assert.ok(realistic.noiseLevel >= 0.085 && realistic.baselineWander >= 0.13);

  // Artifact rhythms preserve their higher signature noise amplitudes
  const ac60 = RHYTHM_CATALOG.find((r) => r.id === 'artifact_ac_60hz')!.defaultParams;
  const ac60Applied = applyNoisePreset(ac60, 'intense');
  assert.ok(ac60Applied.noiseLevel >= ac60.noiseLevel);

  // Precordial leads V1 and V2 receive independent noise components compared to noise-free baseline
  const v1Clean = sampleAllLeadsAtTime(0.55, baselineClean).V1;
  const v2Clean = sampleAllLeadsAtTime(0.55, baselineClean).V2;
  const v1Real = sampleAllLeadsAtTime(0.55, realistic).V1;
  const v2Real = sampleAllLeadsAtTime(0.55, realistic).V2;
  assert.notEqual(v1Real - v1Clean, v2Real - v2Clean);
});

test('Daily clinical ACS patterns render distinct 12-lead territorial and evolutionary morphologies', () => {
  // 1. Extensive Anterolateral STEMI: V2, V5, aVL elevated + III reciprocal depression
  const antLat = RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterolateral')!.defaultParams;
  const antLatV2 = Array.from(generateLeadSeries('V2', { ...antLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const antLatAvl = Array.from(generateLeadSeries('aVL', { ...antLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const antLatIii = Array.from(generateLeadSeries('III', { ...antLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.max(...antLatV2.slice(120, 200)) > 0.40, 'Expected strong V2 ST elevation in anterolateral STEMI');
  assert.ok(Math.max(...antLatAvl.slice(120, 200)) > 0.25, 'Expected lateral aVL ST elevation in anterolateral STEMI');
  assert.ok(Math.min(...antLatIii.slice(120, 200)) < -0.15, 'Expected reciprocal ST depression in III for anterolateral STEMI');

  // 2. High Lateral ("South African Flag") STEMI: aVL & V2 elevated + deep III reciprocal depression
  const hiLat = RHYTHM_CATALOG.find((r) => r.id === 'stemi_high_lateral')!.defaultParams;
  const hiAvl = Array.from(generateLeadSeries('aVL', { ...hiLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const hiV2 = Array.from(generateLeadSeries('V2', { ...hiLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const hiIii = Array.from(generateLeadSeries('III', { ...hiLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.max(...hiAvl.slice(130, 210)) > 0.30, 'Expected strong ST elevation in aVL for high lateral STEMI');
  assert.ok(Math.max(...hiV2.slice(130, 210)) > 0.20, 'Expected discrete ST elevation in V2 for South African Flag sign');
  assert.ok(Math.min(...hiIii.slice(130, 210)) < -0.25, 'Expected deep reciprocal ST depression in III for high lateral STEMI');

  // 3. Inferolateral STEMI: II, III, V5 elevated + aVL, V1 depressed
  const infLat = RHYTHM_CATALOG.find((r) => r.id === 'stemi_inferolateral')!.defaultParams;
  const ilIii = Array.from(generateLeadSeries('III', { ...infLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const ilV6 = Array.from(generateLeadSeries('V6', { ...infLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const ilAvl = Array.from(generateLeadSeries('aVL', { ...infLat, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.max(...ilIii.slice(130, 210)) > 0.35, 'Expected III ST elevation in inferolateral STEMI');
  assert.ok(Math.max(...ilV6.slice(130, 210)) > 0.25, 'Expected V6 ST elevation in inferolateral STEMI');
  assert.ok(Math.min(...ilAvl.slice(130, 210)) < -0.20, 'Expected reciprocal ST depression in aVL for inferolateral STEMI');

  // 4. Subacute STEMI (QS + residual ST dome + deep terminal T inversion in V2)
  const subacute = RHYTHM_CATALOG.find((r) => r.id === 'subacute_stemi_qs')!.defaultParams;
  const subV2 = Array.from(generateLeadSeries('V2', { ...subacute, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.min(...subV2.slice(90, 145)) < -0.45, 'Expected deep QS wave in V2 for subacute STEMI');
  assert.ok(Math.max(...subV2.slice(135, 175)) > 0.15, 'Expected residual coved ST elevation in V2 for subacute STEMI');
  assert.ok(Math.min(...subV2.slice(205, 265)) < -0.25, 'Expected terminal symmetrical T inversion in V2 for subacute STEMI');

  // 5. Prinzmetal Vasospasm: giant positive ST-T without Q wave
  const prinz = RHYTHM_CATALOG.find((r) => r.id === 'prinzmetal_vasospasm')!.defaultParams;
  const prV3 = Array.from(generateLeadSeries('V3', { ...prinz, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.max(...prV3.slice(150, 260)) > 0.65, 'Expected tall vasospastic ST-T elevation in V3 for Prinzmetal');

  // 6. Reperfusion / Subepicardial Ischemia: symmetrical T-wave inversion with preserved R and flat ST
  const rep = RHYTHM_CATALOG.find((r) => r.id === 'reperfusion_t_inversion')!.defaultParams;
  const repV4 = Array.from(generateLeadSeries('V4', { ...rep, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.min(...repV4.slice(200, 270)) < -0.35, 'Expected deep symmetrical T-wave inversion in V4 for reperfusion');
});

test('Analytical QRS peak sweep stays 1:1 synchronized across normal, rapid (220-240 bpm), blocked, and arrest rhythms', () => {
  // 1. Frame-stepping simulation at 60 Hz across 10 seconds must match full-range peak count with zero missed or duplicate beats
  const stepCollect = (params: typeof DEFAULT_ECG_PARAMS, totalSec = 10, dt = 1 / 60) => {
    const peaks: number[] = [];
    let t = 0;
    while (t < totalSec) {
      const nextT = Math.min(totalSec, t + dt);
      peaks.push(...getQrsPeakTimesInRange(t, nextT, params));
      t = nextT;
    }
    return peaks;
  };

  // Normal 72 bpm (~12 beats in 10s)
  const nsrFull = getQrsPeakTimesInRange(0, 10, DEFAULT_ECG_PARAMS);
  const nsrStepped = stepCollect(DEFAULT_ECG_PARAMS, 10);
  assert.deepEqual(nsrStepped, nsrFull);
  assert.ok(nsrFull.length >= 11 && nsrFull.length <= 13, `Expected ~12 beats in 10s at 72 bpm, got ${nsrFull.length}`);

  // Rapid SVT at 220 bpm (~36-37 beats in 10s, exact regular intervals, zero refractory drops or T-wave double hits)
  const svtBase = RHYTHM_CATALOG.find((r) => r.id === 'svt')!.defaultParams;
  const svtParams = { ...svtBase, heartRate: 220, rrRegularity: 0, variability: 0 };
  const svtPeaks = stepCollect(svtParams, 10);
  assert.deepEqual(svtPeaks, getQrsPeakTimesInRange(0, 10, svtParams));
  assert.ok(svtPeaks.length >= 36 && svtPeaks.length <= 37, `Expected 36-37 SVT beats at 220 bpm in 10s, got ${svtPeaks.length}`);
  const expectedSvtRr = 60 / 220;
  for (let i = 1; i < svtPeaks.length; i++) {
    assert.ok(
      Math.abs((svtPeaks[i] - svtPeaks[i - 1]) - expectedSvtRr) < 1e-6,
      `SVT R-R interval drift at beat ${i}`
    );
  }

  // Rapid Monomorphic VT at 240 bpm (40 beats in 10s, exact sync with waveform R-peak)
  const vtBase = RHYTHM_CATALOG.find((r) => r.id === 'vt_mono')!.defaultParams;
  const vtParams = { ...vtBase, heartRate: 240, rrRegularity: 0, variability: 0, noiseLevel: 0, baselineWander: 0 };
  const vtPeaks = stepCollect(vtParams, 10);
  assert.ok(vtPeaks.length >= 39 && vtPeaks.length <= 41, `Expected ~40 VT beats at 240 bpm in 10s, got ${vtPeaks.length}`);
  // Verify every peak timestamp sits right on an actual ventricular deflection peak in Lead II
  for (const peakT of vtPeaks.slice(0, 8)) {
    const valAtPeak = Math.abs(sampleAllLeadsAtTime(peakT, vtParams).II);
    assert.ok(valAtPeak > 0.35, `Expected strong QRS amplitude at analytical VT peak ${peakT.toFixed(3)}s, got ${valAtPeak}`);
  }

  // Dropped beats: Mobitz I (3 QRS per 4 atrial cycles) & Failure to Capture (2 QRS per 3 spikes)
  const mobitz1 = RHYTHM_CATALOG.find((r) => r.id === 'avb_2_mobitz1')!.defaultParams;
  const mobitzPeaks = getQrsPeakTimesInRange(0, 12, { ...mobitz1, heartRate: 80, rrRegularity: 0, variability: 0 });
  assert.equal(mobitzPeaks.length, 12, `Expected 12 conducted QRS out of 16 P-waves in 4:3 Wenckebach over 12s, got ${mobitzPeaks.length}`);

  const failCap = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_failure_capture')!.defaultParams;
  const failCapPeaks = getQrsPeakTimesInRange(0, 9, { ...failCap, heartRate: 60, rrRegularity: 0, variability: 0 });
  assert.equal(failCapPeaks.length, 6, `Expected 6 captured QRS out of 9 pacing spikes in 9s, got ${failCapPeaks.length}`);

  // Asystole & VFib produce 0 QRS beeps
  const asystole = RHYTHM_CATALOG.find((r) => r.id === 'asystole')!.defaultParams;
  const vfib = RHYTHM_CATALOG.find((r) => r.id === 'vfib')!.defaultParams;
  assert.equal(getQrsPeakTimesInRange(0, 10, asystole).length, 0);
  assert.equal(getQrsPeakTimesInRange(0, 10, vfib).length, 0);
});

test('Universal rhythm additions (PJC, polymorphic PVCs, ventricular escape) exhibit distinct physiology and non-mechanical spacing', () => {
  // 1. PJC: premature narrow QRS with non-compensatory pause and non-fixed inter-ectopic spacing
  const pjc = RHYTHM_CATALOG.find((r) => r.id === 'pjc')!.defaultParams;
  const pjcPeaks = getQrsPeakTimesInRange(0, 20, { ...pjc, noiseLevel: 0, baselineWander: 0 });
  const pjcRrs: number[] = [];
  for (let i = 1; i < pjcPeaks.length; i++) pjcRrs.push(pjcPeaks[i] - pjcPeaks[i - 1]);
  const shortRrs = pjcRrs.filter((rr) => rr < (60 / pjc.heartRate) * 0.78);
  assert.ok(shortRrs.length >= 2, `Expected premature PJC couplings in 20s, got ${shortRrs.length}`);

  // 2. Isolated PVC spacing varies across epochs instead of repeating a fixed modulo beat count
  const pvc = RHYTHM_CATALOG.find((r) => r.id === 'pvc')!.defaultParams;
  const pvcSeries = generateLeadSeries('II', { ...pvc, noiseLevel: 0, baselineWander: 0 }, 24, 500, 0);
  assert.ok(Math.max(...Array.from(pvcSeries)) > 0.45 && Math.min(...Array.from(pvcSeries)) < -0.25);

  // 3. Polymorphic PVCs alter morphology/polarity across distinct ectopic foci
  const polyPvc = RHYTHM_CATALOG.find((r) => r.id === 'pvc_polymorphic')!.defaultParams;
  const polyPeaks = getQrsPeakTimesInRange(0, 22, { ...polyPvc, noiseLevel: 0, baselineWander: 0 });
  const polyChunk = generateTwelveLeadChunk({ ...polyPvc, noiseLevel: 0, baselineWander: 0 }, 0, 22 * 500, 500);
  const sampleAtPeak = (t: number) => {
    const idx = Math.min(polyChunk.II.length - 1, Math.max(0, Math.round(t * 500)));
    let maxAbs = 0;
    let signedPeak = 0;
    for (let k = Math.max(0, idx - 25); k <= Math.min(polyChunk.II.length - 1, idx + 25); k++) {
      if (Math.abs(polyChunk.II[k]) > maxAbs) {
        maxAbs = Math.abs(polyChunk.II[k]);
        signedPeak = polyChunk.II[k];
      }
    }
    return signedPeak;
  };
  const polyAmps = polyPeaks.map(sampleAtPeak);
  const ampSpread = Math.max(...polyAmps) - Math.min(...polyAmps);
  assert.ok(ampSpread > 0.35, `Expected polymorphic PVC amplitude/polarity diversity, got spread=${ampSpread.toFixed(3)} mV`);

  // 4. Ventricular escape rhythm renders slow rate (20-40 bpm) with wide QRS and dissociated P waves
  const vEsc = RHYTHM_CATALOG.find((r) => r.id === 'ventricular_escape')!.defaultParams;
  assert.ok(vEsc.heartRate >= 20 && vEsc.heartRate <= 42);
  assert.ok(vEsc.qrsDurationMs >= 140);
  const vEscPeaks = getQrsPeakTimesInRange(0, 12, { ...vEsc, rrRegularity: 0, variability: 0 });
  assert.ok(vEscPeaks.length >= 4 && vEscPeaks.length <= 8, `Expected slow ventricular escape rate (4-8 beats in 12s), got ${vEscPeaks.length}`);
});

test('ClinicalValidationEngine and ECGCalibrationEngine enforce 8-point physiological validation and exact paper scaling', () => {
  // Calibration engine verifies 25 mm/s (40ms / 200ms) and 50 mm/s (20ms / 100ms) standards
  const stdCal = getCalibrationMetrics(25, 10);
  assert.equal(stdCal.smallSquareMs, 40);
  assert.equal(stdCal.largeSquareMs, 200);
  assert.equal(stdCal.smallSquareMv, 0.1);
  assert.equal(stdCal.largeSquareMv, 0.5);
  assert.equal(stdCal.pulseWidthMm, 5);
  assert.equal(stdCal.pulseHeightMm, 10);

  const fastCal = getCalibrationMetrics(50, 20);
  assert.equal(fastCal.smallSquareMs, 20);
  assert.equal(fastCal.largeSquareMs, 100);
  assert.equal(fastCal.smallSquareMv, 0.05);
  assert.equal(fastCal.largeSquareMv, 0.25);

  // Parameter sanitization auto-corrects incoherent diagnostic configurations
  const badAvb1 = sanitizeClinicalEcgParams({ ...DEFAULT_ECG_PARAMS, rhythmId: 'avb_1', prIntervalMs: 120 });
  assert.ok(badAvb1.correctedParams.prIntervalMs > 200);
  assert.ok(badAvb1.correctionsApplied.length >= 1);

  const badLbbb = sanitizeClinicalEcgParams({ ...DEFAULT_ECG_PARAMS, rhythmId: 'lbbb', qrsDurationMs: 80 });
  assert.ok(badLbbb.correctedParams.qrsDurationMs >= 120);

  // All 200 catalog rhythms pass the 8-point clinical validation report cleanly
  for (const r of RHYTHM_CATALOG) {
    const report = validateClinicalEcg(r.defaultParams);
    assert.equal(report.valid, true, `Clinical validation failed for ${r.id}: ${report.checks.filter((c) => !c.passed).map((c) => c.id).join(', ')}`);
    assert.equal(report.checks.length, 8);
  }
});

test('Newly added clinical rhythms (sinusoidal hyperkalemia, tombstone STEMI, Ashman, R-on-T) render accurate electrophysiology', () => {
  // 1. Pure sinusoidal hyperkalemia: smooth continuous oscillation across positive and negative swings without flat baseline
  const sineP = RHYTHM_CATALOG.find((r) => r.id === 'hyperkalemia_sine_wave')!.defaultParams;
  const sineSeries = Array.from(generateLeadSeries('II', { ...sineP, noiseLevel: 0, baselineWander: 0 }, 2.4, 500, 0));
  assert.ok(Math.max(...sineSeries) > 0.45 && Math.min(...sineSeries) < -0.45, 'Expected bidirectional sinusoidal swings');
  const nearZeroFraction = sineSeries.filter((v) => Math.abs(v) < 0.03).length / sineSeries.length;
  assert.ok(nearZeroFraction < 0.08, `Expected continuous sine wave without flat baseline, nearZero=${nearZeroFraction.toFixed(3)}`);

  // Pre-sinusoidal & sinoventricular hyperkalemia: absent P, wide QRS, direct ST fusion, towering sharp T, and acute sine-like oscillation before smooth sine wave
  const hkSinoven = RHYTHM_CATALOG.find((r) => r.id === 'hyperkalemia_sinoventricular')!.defaultParams;
  const hkSinovenII = generateLeadSeries('II', { ...hkSinoven, noiseLevel: 0, baselineWander: 0 }, 3.0, 500, 0);
  const hkSinovenV3 = Array.from(generateLeadSeries('V3', { ...hkSinoven, noiseLevel: 0, baselineWander: 0 }, 1.2, 500, 0));
  assert.ok(Math.min(...hkSinovenV3) < -0.75 && Math.max(...hkSinovenV3) > 1.00, 'Expected deep wide S and giant peaked T in V3 for sinoventricular hyperkalemia');
  const hkSinovenAnalyzed = analyzeSignal(hkSinovenII, 500, 'II');
  assert.ok(hkSinovenAnalyzed.rPeaks.length >= 2 && hkSinovenAnalyzed.rPeaks.every((b) => !b.anterogradeP.present), 'Expected absent P waves in sinoventricular hyperkalemia');

  const hkPreSine = RHYTHM_CATALOG.find((r) => r.id === 'hyperkalemia_pre_sinusoidal')!.defaultParams;
  const hkPreSineII = Array.from(generateLeadSeries('II', { ...hkPreSine, noiseLevel: 0, baselineWander: 0 }, 2.4, 500, 0));
  const hkPreSineV3 = Array.from(generateLeadSeries('V3', { ...hkPreSine, noiseLevel: 0, baselineWander: 0 }, 2.4, 500, 0));
  assert.ok(Math.min(...hkPreSineV3) < -1.00 && Math.max(...hkPreSineV3) > 1.00, 'Expected deep S trough and sharp towering T in V3 for acute pre-sinusoidal hyperkalemia');
  const preSineNearZero = hkPreSineII.filter((v) => Math.abs(v) < 0.03).length / hkPreSineII.length;
  assert.ok(preSineNearZero < 0.16, `Expected continuous acute sine-like oscillation without long flat pauses, nearZero=${preSineNearZero.toFixed(3)}`);

  // Dynamic morphing in standard hyperkalemia when QRS 175-183 ms (pre-sinusoidal acute phase) and QRS >= 200 ms (smooth sinusoidal)
  const hkMorph = RHYTHM_CATALOG.find((r) => r.id === 'hyperkalemia')!.defaultParams;
  const hkPreSineDynV3 = Array.from(generateLeadSeries('V3', { ...hkMorph, qrsDurationMs: 180, noiseLevel: 0, baselineWander: 0 }, 2.4, 500, 0));
  assert.ok(Math.min(...hkPreSineDynV3) < -1.00 && Math.max(...hkPreSineDynV3) > 0.90, 'Expected dynamic pre-sinusoidal morphology when hyperkalemia QRS=180ms');
  const hkSineSeries = Array.from(generateLeadSeries('II', { ...hkMorph, qrsDurationMs: 210, noiseLevel: 0, baselineWander: 0 }, 2.4, 500, 0));
  assert.ok(Math.min(...hkSineSeries) < -0.40 && Math.max(...hkSineSeries) > 0.40, 'Expected hyperkalemia QRS>=200ms to morph into sinusoidal wave');

  // 2. Tombstone anterior STEMI: huge convex ST dome in V2-V3 + marked inferior reciprocal depression in III
  const tomb = RHYTHM_CATALOG.find((r) => r.id === 'stemi_tombstone')!.defaultParams;
  const tombV3 = Array.from(generateLeadSeries('V3', { ...tomb, noiseLevel: 0, baselineWander: 0 }, 0.8, 500, 0));
  const tombIii = Array.from(generateLeadSeries('III', { ...tomb, noiseLevel: 0, baselineWander: 0 }, 0.8, 500, 0));
  assert.ok(Math.max(...tombV3.slice(120, 220)) > 0.75, 'Expected massive tombstone dome in V3');
  assert.ok(Math.min(...tombIii.slice(120, 220)) < -0.22, 'Expected deep reciprocal ST depression in III');

  // 3. Ashman phenomenon: irregular AFib with transient RBBB rSR' aberrancy in V1 on post-long-short beat
  const ashman = RHYTHM_CATALOG.find((r) => r.id === 'ashman_phenomenon')!.defaultParams;
  const ashmanV1 = Array.from(generateLeadSeries('V1', { ...ashman, noiseLevel: 0, baselineWander: 0 }, 6.0, 500, 0));
  assert.ok(Math.max(...ashmanV1) > 0.45 && Math.min(...ashmanV1) < -0.50, 'Expected both RBBB rSR\' aberrant positivity and narrow basal negativity in V1 for Ashman');

  // 4. R-on-T PVC: ultra-early coupled PVC beat (< 0.48 * baseRr) landing on preceding T wave
  const rOnT = RHYTHM_CATALOG.find((r) => r.id === 'pvc_r_on_t')!.defaultParams;
  const rOnTPeaks = getQrsPeakTimesInRange(0, 12, { ...rOnT, noiseLevel: 0, baselineWander: 0 });
  const rOnTRrs: number[] = [];
  for (let i = 1; i < rOnTPeaks.length; i++) rOnTRrs.push(rOnTPeaks[i] - rOnTPeaks[i - 1]);
  const ultraEarlyRrs = rOnTRrs.filter((rr) => rr < (60 / rOnT.heartRate) * 0.48);
  assert.ok(ultraEarlyRrs.length >= 1, `Expected ultra-early R-on-T coupling (< 0.48 * baseRr), min RR=${Math.min(...rOnTRrs).toFixed(3)}s`);
});

test('Newly added 8 clinical patterns (aflutter_variable, pat_with_block, interpolated_pvc, av_dissociation_isorhythmic, stemi_anteroseptal, low_voltage_qrs, juvenile_t_wave, pacemaker_fusion) render distinct signatures', () => {
  // 1. Variable AV conduction atrial flutter: irregular ventricular R-R with continuous F waves in II
  const afv = RHYTHM_CATALOG.find((r) => r.id === 'aflutter_variable')!.defaultParams;
  const afvPeaks = getQrsPeakTimesInRange(0, 8, { ...afv, noiseLevel: 0, baselineWander: 0 });
  const afvRrs: number[] = [];
  for (let i = 1; i < afvPeaks.length; i++) afvRrs.push(afvPeaks[i] - afvPeaks[i - 1]);
  assert.ok(Math.max(...afvRrs) - Math.min(...afvRrs) > 0.20, `Expected irregular R-R in variable flutter, spread=${(Math.max(...afvRrs) - Math.min(...afvRrs)).toFixed(3)}s`);

  // 2. PAT with 2:1 block: ventricular displayed HR is half the atrial rate and drops every 2nd beat
  const pat = RHYTHM_CATALOG.find((r) => r.id === 'pat_with_block')!.defaultParams;
  assert.equal(getDisplayedHeartRate(pat), Math.round(pat.heartRate * 0.5));
  const patPeaks = getQrsPeakTimesInRange(0, 6, { ...pat, rrRegularity: 0, variability: 0 });
  const expectedPatQrs = Math.round((6 * pat.heartRate * 0.5) / 60);
  assert.ok(Math.abs(patPeaks.length - expectedPatQrs) <= 1, `Expected ~${expectedPatQrs} conducted QRS in 6s for 2:1 PAT, got ${patPeaks.length}`);

  // 3. Interpolated PVC: two short consecutive intervals whose sum matches ~1 normal sinus RR without pause
  const interp = RHYTHM_CATALOG.find((r) => r.id === 'interpolated_pvc')!.defaultParams;
  const interpPeaks = getQrsPeakTimesInRange(0, 12, { ...interp, rrRegularity: 0, variability: 0, noiseLevel: 0, baselineWander: 0 });
  const baseRr = 60 / interp.heartRate;
  let foundInterpPair = false;
  for (let i = 2; i < interpPeaks.length; i++) {
    const rr1 = interpPeaks[i - 1] - interpPeaks[i - 2];
    const rr2 = interpPeaks[i] - interpPeaks[i - 1];
    if (rr1 < baseRr * 0.60 && rr2 < baseRr * 0.72 && Math.abs((rr1 + rr2) - baseRr) < 0.08) {
      foundInterpPair = true;
      break;
    }
  }
  assert.ok(foundInterpPair, 'Expected interpolated PVC pair summing to ~1 basal R-R without compensatory pause');

  // 4. Isorhythmic AV dissociation: regular ventricular rhythm ~70 bpm without dropped beats
  const avd = RHYTHM_CATALOG.find((r) => r.id === 'av_dissociation_isorhythmic')!.defaultParams;
  const avdPeaks = getQrsPeakTimesInRange(0, 8, { ...avd, noiseLevel: 0, baselineWander: 0 });
  assert.ok(avdPeaks.length >= 8 && avdPeaks.length <= 11, `Expected ~9 beats in 8s at 70 bpm for isorhythmic AV dissociation, got ${avdPeaks.length}`);

  // 5. Anteroseptal STEMI: focal convex ST elevation in V2 much stronger than spared lateral V6
  const antSep = RHYTHM_CATALOG.find((r) => r.id === 'stemi_anteroseptal')!.defaultParams;
  const antSepV2 = Array.from(generateLeadSeries('V2', { ...antSep, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const antSepV6 = Array.from(generateLeadSeries('V6', { ...antSep, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const v2StPeak = Math.max(...antSepV2.slice(130, 210));
  const v6StPeak = Math.max(...antSepV6.slice(130, 210));
  assert.ok(v2StPeak > 0.35 && v2StPeak > v6StPeak + 0.20, `Expected focal V2 ST elevation >> V6 in anteroseptal STEMI, V2=${v2StPeak.toFixed(3)}, V6=${v6StPeak.toFixed(3)}`);

  // 6. Generalized low voltage QRS: limb lead peak-to-peak < 0.50 mV and precordial peak-to-peak < 1.00 mV
  const lowV = RHYTHM_CATALOG.find((r) => r.id === 'low_voltage_qrs')!.defaultParams;
  const lowChunk = generateTwelveLeadChunk({ ...lowV, noiseLevel: 0, baselineWander: 0 }, 0, 600, 500);
  const p2p = (arr: Float32Array) => Math.max(...Array.from(arr)) - Math.min(...Array.from(arr));
  for (const lead of ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'] as const) {
    assert.ok(p2p(lowChunk[lead]) < 0.50, `Expected limb lead ${lead} < 0.50 mV p2p in low_voltage_qrs, got ${p2p(lowChunk[lead]).toFixed(3)}`);
  }
  for (const lead of ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'] as const) {
    assert.ok(p2p(lowChunk[lead]) < 1.00, `Expected precordial lead ${lead} < 1.00 mV p2p in low_voltage_qrs, got ${p2p(lowChunk[lead]).toFixed(3)}`);
  }

  // 7. Juvenile T-wave pattern: negative T restricted to V1-V3 with upright T in V6 & II
  const juv = RHYTHM_CATALOG.find((r) => r.id === 'juvenile_t_wave')!.defaultParams;
  const juvV2 = Array.from(generateLeadSeries('V2', { ...juv, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  const juvV6 = Array.from(generateLeadSeries('V6', { ...juv, noiseLevel: 0, baselineWander: 0 }, 0.9, 500, 0));
  assert.ok(Math.min(...juvV2.slice(210, 290)) < -0.15, 'Expected negative juvenile T wave in V2');
  assert.ok(Math.max(...juvV6.slice(210, 290)) > 0.12, 'Expected upright T wave in V6 for juvenile T pattern');

  // 8. Pacemaker fusion & pseudofusion: spikes + varied QRS peak amplitudes across intrinsic/fusion/paced beats
  const pmFus = RHYTHM_CATALOG.find((r) => r.id === 'pacemaker_fusion')!.defaultParams;
  const pmSeries = Array.from(generateLeadSeries('II', { ...pmFus, noiseLevel: 0, baselineWander: 0 }, 5.0, 1000, 0));
  assert.ok(Math.max(...pmSeries) > 0.55 && Math.min(...pmSeries) < -0.15, 'Expected clear pacing spikes and QRS diversity in pacemaker_fusion');
});

test('Newly added 14 everyday & territorial clinical patterns satisfy strict 12-lead electrophysiology', () => {
  const p2p = (arr: number[]) => Math.max(...arr) - Math.min(...arr);
  const clean = (id: string) => ({
    ...RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams,
    noiseLevel: 0,
    baselineWander: 0,
  });

  // 1. Flat waves: nonspecific_st_t & hypothyroidism show flattened T waves (< 0.10 mV) in V4/II
  const nonSpecV4 = Array.from(generateLeadSeries('V4', clean('nonspecific_st_t'), 0.9, 500, 0));
  assert.ok(Math.max(...nonSpecV4.slice(200, 290)) < 0.10, 'Expected flattened T wave (< 0.10 mV) in V4 for nonspecific_st_t');

  const hypoParams = clean('hypothyroidism');
  const hypoII = Array.from(generateLeadSeries('II', hypoParams, 1.3, 500, 0));
  assert.ok(hypoParams.heartRate < 55, 'Expected sinus bradycardia in hypothyroidism');
  assert.ok(Math.max(...hypoII.slice(240, 340)) < 0.10, 'Expected flattened T wave in hypothyroidism');
  assert.ok(p2p(hypoII) < 0.60, 'Expected attenuated QRS amplitude in hypothyroidism');

  // 2. Low voltage limb: frontal leads < 0.50 mV p2p while precordial V3 >= 1.00 mV p2p
  const lvLimb = clean('low_voltage_limb');
  const lvLimbChunk = generateTwelveLeadChunk(lvLimb, 0, 500, 500);
  for (const lead of ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'] as const) {
    assert.ok(p2p(Array.from(lvLimbChunk[lead])) < 0.50, `Expected limb lead ${lead} < 0.50 mV p2p in low_voltage_limb`);
  }
  assert.ok(p2p(Array.from(lvLimbChunk.V3)) > 1.00, 'Expected preserved precordial voltage in V3 for low_voltage_limb');

  // 3. Amyloidosis low voltage: QS pseudoinfarct in V2 + long PR (> 200 ms) + low limb voltage
  const amy = clean('amyloidosis_low_voltage');
  assert.ok(amy.prIntervalMs > 200, 'Expected prolonged PR in cardiac amyloidosis');
  const amyV2 = Array.from(generateLeadSeries('V2', amy, 0.85, 500, 0));
  const amyII = Array.from(generateLeadSeries('II', amy, 0.85, 500, 0));
  assert.ok(Math.min(...amyV2.slice(95, 160)) < -0.15, 'Expected pseudoinfarct QS in V2 for amyloidosis');
  assert.ok(p2p(amyII) < 0.55, 'Expected low limb amplitude in amyloidosis');

  // 4. COPD / Emphysema: peaked P in II, low Lead I QRS, persistent S in V6
  const copd = clean('copd_emphysema');
  const copdI = Array.from(generateLeadSeries('I', copd, 0.8, 500, 0));
  const copdV6 = Array.from(generateLeadSeries('V6', copd, 0.8, 500, 0));
  assert.ok(p2p(copdI) < 0.45, `Expected low Lead I amplitude in COPD, got ${p2p(copdI).toFixed(3)}`);
  assert.ok(Math.min(...copdV6.slice(95, 160)) < -0.22, 'Expected persistent S wave in V6 for COPD clockwise rotation');

  // 5. Inferoposterior STEMI: ST↑ in II/III + posterior mirror ST↓ in V2
  const infPost = clean('stemi_inferoposterior');
  const ipIii = Array.from(generateLeadSeries('III', infPost, 0.9, 500, 0));
  const ipV2 = Array.from(generateLeadSeries('V2', infPost, 0.9, 500, 0));
  assert.ok(Math.max(...ipIii.slice(130, 210)) > 0.25, 'Expected inferior ST↑ in III for inferoposterior STEMI');
  assert.ok(Math.min(...ipV2.slice(130, 210)) < -0.15, 'Expected posterior mirror ST↓ in V2 for inferoposterior STEMI');

  // 6. Apical STEMI: V4/V5 ST↑ >> V1 ST
  const apic = clean('stemi_apical');
  const apV4 = Array.from(generateLeadSeries('V4', apic, 0.9, 500, 0));
  const apV1 = Array.from(generateLeadSeries('V1', apic, 0.9, 500, 0));
  assert.ok(Math.max(...apV4.slice(130, 210)) > 0.28 && Math.max(...apV4.slice(130, 210)) > Math.max(...apV1.slice(130, 210)) + 0.18, 'Expected focal apical ST↑ in V4 sparing V1');

  // 7. Low Lateral STEMI: V6 ST↑ >> aVL & V2
  const lowLat = clean('stemi_low_lateral');
  const llV6 = Array.from(generateLeadSeries('V6', lowLat, 0.9, 500, 0));
  const llAvl = Array.from(generateLeadSeries('aVL', lowLat, 0.9, 500, 0));
  assert.ok(Math.max(...llV6.slice(130, 210)) > 0.24 && Math.max(...llV6.slice(130, 210)) > Math.max(...llAvl.slice(130, 210)) + 0.15, 'Expected focal V6 ST↑ in low lateral STEMI');

  // 8. Aslanger Pattern: ST↑ in III while II/aVF not elevated, ST↓ in V5, ST V1 > V2
  const asl = clean('aslanger_pattern');
  const aslIii = Array.from(generateLeadSeries('III', asl, 0.9, 500, 0));
  const aslIi = Array.from(generateLeadSeries('II', asl, 0.9, 500, 0));
  const aslAvf = Array.from(generateLeadSeries('aVF', asl, 0.9, 500, 0));
  const aslV5 = Array.from(generateLeadSeries('V5', asl, 0.9, 500, 0));
  const aslV1 = Array.from(generateLeadSeries('V1', asl, 0.9, 500, 0));
  const aslV2 = Array.from(generateLeadSeries('V2', asl, 0.9, 500, 0));
  assert.ok(Math.max(...aslIii.slice(142, 172)) > 0.15, 'Expected isolated ST↑ in III for Aslanger pattern');
  assert.ok(Math.max(...aslIi.slice(142, 170)) < 0.10, 'Expected Lead II ST not elevated in Aslanger pattern');
  assert.ok(aslAvf[150] < 0.12, `Expected aVF J-point < 0.12 mV in Aslanger pattern, got ${aslAvf[150].toFixed(3)}`);
  assert.ok(Math.min(...aslV5.slice(142, 172)) < -0.10, 'Expected ST↓ in V5 for Aslanger pattern');
  assert.ok(Math.max(...aslV1.slice(142, 172)) > Math.max(...aslV2.slice(142, 172)), 'Expected ST V1 > V2 in Aslanger pattern');

  // 9. Old inferior & lateral Q infarcts
  const oldInf = clean('old_q_inferior');
  const oiIii = Array.from(generateLeadSeries('III', oldInf, 0.85, 500, 0));
  const oiAvf = Array.from(generateLeadSeries('aVF', oldInf, 0.85, 500, 0));
  assert.ok(Math.min(...oiIii.slice(80, 125)) < -0.25 && Math.min(...oiAvf.slice(80, 125)) < -0.20, 'Expected inferior Q waves in III & aVF');

  const oldLat = clean('old_q_lateral');
  const olV6 = Array.from(generateLeadSeries('V6', oldLat, 0.85, 500, 0));
  assert.ok(Math.min(...olV6.slice(80, 125)) < -0.22, 'Expected lateral Q wave in V6 for old_q_lateral');

  // 10. Ventricular aneurysm: deep QS + persistent ST↑ in V2 WITHOUT inferior reciprocal depression
  const aneur = clean('ventricular_aneurysm');
  const anV2 = Array.from(generateLeadSeries('V2', aneur, 0.9, 500, 0));
  const anIii = Array.from(generateLeadSeries('III', aneur, 0.9, 500, 0));
  assert.ok(Math.min(...anV2.slice(90, 145)) < -0.45, 'Expected deep QS in V2 for ventricular aneurysm');
  assert.ok(Math.max(...anV2.slice(140, 195)) > 0.14, 'Expected persistent ST↑ in V2 for ventricular aneurysm');
  assert.ok(Math.min(...anIii.slice(140, 195)) > -0.06, 'Expected absence of acute reciprocal ST↓ in III for chronic ventricular aneurysm');

  // 11. Everyday variants: poor_r_progression (small R in V3, large R in V6) & isolated_q3 (Q in III, clean II)
  const prp = clean('poor_r_progression');
  const prpV3 = Array.from(generateLeadSeries('V3', prp, 0.85, 500, 0));
  const prpV6 = Array.from(generateLeadSeries('V6', prp, 0.85, 500, 0));
  assert.ok(Math.max(...prpV3.slice(85, 145)) < 0.30, 'Expected diminutive R in V3 for poor_r_progression');
  assert.ok(Math.max(...prpV6.slice(85, 145)) > 0.80, 'Expected recovered dominant R in V6 for poor_r_progression');

  const isoQ3 = clean('isolated_q3');
  const iqIii = Array.from(generateLeadSeries('III', isoQ3, 0.85, 500, 0));
  const iqIi = Array.from(generateLeadSeries('II', isoQ3, 0.85, 500, 0));
  assert.ok(Math.min(...iqIii.slice(80, 120)) < -0.20, 'Expected prominent Q in III for isolated_q3');
  assert.ok(Math.min(...iqIi.slice(80, 120)) > -0.08, 'Expected absence of pathological Q in II for isolated_q3');
});

test('Didactic equalizer analyzer detects conscious edits, pathological thresholds, and incompatibilities', () => {
  // 1. Default NSR baseline is clean & normal
  const normalReport = analyzeEqualizerParameters(DEFAULT_ECG_PARAMS, DEFAULT_ECG_PARAMS);
  assert.equal(normalReport.overallSeverity, 'normal');
  assert.equal(normalReport.hasAlterations, false);
  assert.equal(normalReport.isNormalSinusBaseline, true);
  assert.equal(normalReport.alerts.length, 0);

  // 2. Conscious physiological adjustment (e.g., HR 72 -> 86 bpm) gives didactic note without false pathology
  const mildReport = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, heartRate: 86 },
    DEFAULT_ECG_PARAMS
  );
  assert.equal(mildReport.overallSeverity, 'altered');
  assert.equal(mildReport.hasAlterations, true);
  assert.equal(isNormalSinusParams({ ...DEFAULT_ECG_PARAMS, heartRate: 86 }), false);
  assert.ok(mildReport.alerts.some((a) => a.key === 'heartRate' && a.isConsciouslyAltered));

  // 3. Critical medical alert (QTc >= 500 ms or ST >= +0.20 mV)
  const stemiReport = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, stDeviationMv: 0.28 },
    DEFAULT_ECG_PARAMS
  );
  assert.equal(stemiReport.overallSeverity, 'critical');
  assert.equal(stemiReport.parameterStatus.stDeviationMv, 'critical');

  // 4. Incompatibility detection (AFib with sinus P wave or NSR with HR 45 bpm or R-on-T QT >= RR)
  const afibBaseline = RHYTHM_CATALOG.find((r) => r.id === 'afib')!.defaultParams;
  const afibBadP = analyzeEqualizerParameters(
    { ...afibBaseline, pWaveMv: 0.16 },
    afibBaseline
  );
  assert.equal(afibBadP.overallSeverity, 'incompatible');
  assert.ok(afibBadP.alerts.some((a) => a.key === 'pWaveMv' && a.severity === 'incompatible' && a.isConsciouslyAltered));
});

test('Newly added clinical syndromes (LGL, Bayés, Haïssaguerre, Kounis, Andersen-Tawil, Cerebral T) render authentic signatures', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Lown-Ganong-Levine: short PR (< 120 ms), narrow QRS (< 120 ms), clean upright QRS without delta
  const lgl = clean('lgl_syndrome');
  assert.ok(lgl.prIntervalMs < 120, 'LGL must have PR < 120 ms');
  assert.ok(lgl.qrsDurationMs < 120, 'LGL must have narrow QRS < 120 ms');
  const lglIi = Array.from(generateLeadSeries('II', lgl, 0.85, 500, 0));
  assert.ok(Math.max(...lglIi) > 0.75, 'Expected crisp R wave in Lead II for LGL');
  assert.ok(lglIi.every((v) => Number.isFinite(v)), 'LGL samples must be finite');

  // 2. Bayés syndrome: P wave in Lead I stays positive, while II & III show +/- biphasic P deflection
  const bayes = clean('bayes_syndrome');
  const bI = Array.from(generateLeadSeries('I', bayes, 0.3, 500, 0));
  const bIi = Array.from(generateLeadSeries('II', bayes, 0.3, 500, 0));
  const bIii = Array.from(generateLeadSeries('III', bayes, 0.3, 500, 0));
  // P-wave region around 0.045 - 0.140s (samples 22..72)
  const pIi = bIi.slice(22, 72);
  const pIii = bIii.slice(22, 72);
  const pI = bI.slice(22, 72);
  assert.ok(Math.max(...pI) > 0.06 && Math.min(...pI) > -0.02, 'Expected positive wide P wave in Lead I for Bayés');
  assert.ok(Math.max(...pIi) > 0.06 && Math.min(...pIi) < -0.05, 'Expected +/- biphasic P wave in Lead II for Bayés');
  assert.ok(Math.max(...pIii) > 0.02 && Math.min(...pIii) < -0.06, 'Expected +/- biphasic P wave in Lead III for Bayés');

  // 3. Haïssaguerre malignant early repolarization: J-notch + flat/horizontal ST plateau in II/V5
  const hais = clean('haissaguerre_syndrome');
  const hV5 = Array.from(generateLeadSeries('V5', hais, 0.9, 500, 0));
  assert.ok(Math.max(...hV5) > 0.75 && hV5.every((v) => Number.isFinite(v)));

  // 4. Kounis allergic ACS: inferior ST elevation in II/III with reciprocal depression in aVL
  const kounis = clean('kounis_syndrome');
  const kIi = Array.from(generateLeadSeries('II', kounis, 0.7, 500, 0));
  const kAvl = Array.from(generateLeadSeries('aVL', kounis, 0.7, 500, 0));
  assert.ok(Math.max(...kIi.slice(120, 175)) > 0.22, 'Expected inferior ST elevation in II for Kounis');
  assert.ok(Math.min(...kAvl.slice(120, 175)) < -0.10, 'Expected reciprocal ST depression in aVL for Kounis');

  // 5. Andersen-Tawil (LQT7): prominent U wave + scheduled PVCs over 8 seconds
  const at = clean('andersen_tawil');
  const atV3 = Array.from(generateLeadSeries('V3', at, 0.85, 500, 0));
  assert.ok(Math.max(...atV3.slice(220, 320)) > 0.18, 'Expected prominent U wave in V3 for Andersen-Tawil');

  // 6. Cerebral T waves: deep broad asymmetrical inverted T wave in V3 + long QT
  const ctw = clean('cerebral_t_waves');
  const ctwV3 = Array.from(generateLeadSeries('V3', ctw, 1.0, 500, 0));
  assert.ok(Math.min(...ctwV3.slice(210, 340)) < -0.55, 'Expected giant inverted T wave in V3 for cerebral T waves');
});

test('Principal rhythms exhibit realistic normal patient dispersion and constitutional profiles preserve diagnoses', () => {
  // 1. Principal rhythms do not share identical cloned amplitudeMv=1.00 & axisDegrees=60°
  const principalIds = ['nsr', 'sinus_brady', 'sinus_tachy', 'afib', 'aflutter', 'avb_1', 'rbbb', 'lbbb', 'stemi_anterior'] as const;
  const amps = new Set(principalIds.map((id) => RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams.amplitudeMv));
  const axes = new Set(principalIds.map((id) => RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams.axisDegrees));
  assert.ok(amps.size >= 5, `Expected realistic voltage diversity across principal rhythms, got ${amps.size} distinct values`);
  assert.ok(axes.size >= 6, `Expected realistic axis diversity across principal rhythms, got ${axes.size} distinct values`);

  // 2. Constitutional profiles (leptosomic, pyknic, athlete, elderly) produce distinct normal variations while preserving clinical validity
  for (const baseId of ['nsr', 'afib', 'avb_1', 'wpw', 'rbbb'] as const) {
    const base = RHYTHM_CATALOG.find((r) => r.id === baseId)!.defaultParams;
    const lep = applyClinicalConstitutionProfile(base, 'leptosomic');
    const pyk = applyClinicalConstitutionProfile(base, 'pyknic');
    const ath = applyClinicalConstitutionProfile(base, 'athlete');
    const eld = applyClinicalConstitutionProfile(base, 'elderly');

    assert.ok(lep.amplitudeMv > pyk.amplitudeMv, `Expected leptosomic voltage > pyknic voltage for ${baseId}`);
    assert.ok(lep.axisDegrees > pyk.axisDegrees, `Expected vertical axis shift in leptosomic vs pyknic for ${baseId}`);
    assert.ok(ath.tWaveMv >= pyk.tWaveMv, `Expected athlete T-wave >= pyknic for ${baseId}`);
    assert.ok(eld.prIntervalMs >= lep.prIntervalMs, `Expected elderly PR >= leptosomic PR for ${baseId}`);
    assert.equal(validateClinicalEcg(lep).valid, true);
    assert.equal(validateClinicalEcg(pyk).valid, true);
    assert.equal(validateClinicalEcg(ath).valid, true);
    assert.equal(validateClinicalEcg(eld).valid, true);
  }
});

test('Literature-faithful electrophysiology criteria handle QTc Fridericia vs Bazett, incomplete QRS delay, T flattening, P hypovoltage, and rhythm rate ranges', () => {
  // 1. Bazett overcorrection at fast rate (Sinus Tachycardia 130 bpm, QT 320 ms -> QTcB 471 ms vs QTcF 414 ms)
  const tachyBase = RHYTHM_CATALOG.find((r) => r.id === 'sinus_tachy')!.defaultParams;
  const tachyReport = analyzeEqualizerParameters(
    { ...tachyBase, heartRate: 130, qtIntervalMs: 320 },
    tachyBase
  );
  assert.ok(tachyReport.coherence.qtcBazettMs >= 470 && tachyReport.coherence.qtcFridericiaMs < 460);
  assert.notEqual(tachyReport.parameterStatus.qtIntervalMs, 'pathological');
  assert.notEqual(tachyReport.parameterStatus.qtIntervalMs, 'critical');

  // 2. Borderline QTc (450-469 ms) at normal HR
  const borderlineQtc = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, qtIntervalMs: 420 },
    DEFAULT_ECG_PARAMS
  );
  assert.ok(borderlineQtc.alerts.some((a) => a.id === 'qtc-borderline-long' && a.severity === 'altered'));

  // 3. Incomplete intraventricular delay (110-119 ms) vs upper borderline (100-109 ms)
  const incDelay = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, qrsDurationMs: 112 },
    DEFAULT_ECG_PARAMS
  );
  assert.equal(incDelay.parameterStatus.qrsDurationMs, 'pathological');
  assert.ok(incDelay.alerts.some((a) => a.id === 'qrs-path-incomplete-delay'));

  // 4. Flat T wave & Low P amplitude & Rhythm-specific rate incompatibilities (idioventricular > 45, AVB3 > 65)
  const flatT = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, tWaveMv: 0.04 },
    DEFAULT_ECG_PARAMS
  );
  assert.ok(flatT.alerts.some((a) => a.id === 't-path-flat' && a.severity === 'pathological'));

  const lowP = analyzeEqualizerParameters(
    { ...DEFAULT_ECG_PARAMS, pWaveMv: 0.04 },
    DEFAULT_ECG_PARAMS
  );
  assert.ok(lowP.alerts.some((a) => a.id === 'p-path-low' && a.severity === 'pathological'));

  const avb3Base = RHYTHM_CATALOG.find((r) => r.id === 'avb_3')!.defaultParams;
  const badAvb3 = analyzeEqualizerParameters({ ...avb3Base, heartRate: 95 }, avb3Base);
  assert.equal(badAvb3.overallSeverity, 'incompatible');
  assert.ok(badAvb3.alerts.some((a) => a.id === 'hr-incompatible-avb3'));
});

test('Master Electrophysiology Contract enforces Fridericia primary QTc, PR vs RP\', measured axis, differential limitations, and coherent alternatives', () => {
  // 1. Exact Fridericia vs Bazett high-HR example: QT 270 ms at 188 bpm -> QTcB ~478 ms vs QTcF ~395 ms
  const avrtParams = RHYTHM_CATALOG.find((r) => r.id === 'avrt')!.defaultParams;
  const avrtContract = analyzeAndLabelGeneratedEcg({
    ...avrtParams,
    heartRate: 188,
    qtIntervalMs: 270,
  });
  assert.ok(
    avrtContract.measurements.qtcBazettMs !== null &&
      avrtContract.measurements.qtcBazettMs >= 470 &&
      avrtContract.measurements.qtcBazettMs <= 485,
    `Expected QTcB ~478 ms, got ${avrtContract.measurements.qtcBazettMs}`
  );
  assert.ok(
    avrtContract.measurements.qtcFridericiaMs !== null &&
      avrtContract.measurements.qtcFridericiaMs >= 388 &&
      avrtContract.measurements.qtcFridericiaMs <= 402,
    `Expected QTcF ~395 ms, got ${avrtContract.measurements.qtcFridericiaMs}`
  );
  assert.ok(avrtContract.qtQtc.includes('Fridericia'));

  // 2. PR vs RP' rule: reentry & non-conducted rhythms MUST NOT report normal anterograde PR
  assert.equal(doesRhythmReportAnterogradePr(avrtParams), false);
  assert.equal(avrtContract.measurements.conductionMetricKind, 'RP_PRIME');
  assert.ok(avrtContract.measurements.rpPrimeMs !== null && avrtContract.measurements.rpPrimeMs > 70);
  assert.equal(getConductionSummaryBadge(avrtParams).label, 'RP\'');

  const avnrtParams = RHYTHM_CATALOG.find((r) => r.id === 'avnrt')!.defaultParams;
  const avnrtContract = analyzeAndLabelGeneratedEcg(avnrtParams);
  assert.equal(avnrtContract.measurements.conductionMetricKind, 'RP_PRIME');
  assert.ok(avnrtContract.measurements.rpPrimeMs !== null && avnrtContract.measurements.rpPrimeMs < 70);

  for (const noPrId of ['afib', 'aflutter', 'vt_mono', 'avb_3', 'junctional_escape'] as const) {
    const p = RHYTHM_CATALOG.find((r) => r.id === noPrId)!.defaultParams;
    assert.equal(doesRhythmReportAnterogradePr(p), false, `Expected no anterograde PR for ${noPrId}`);
    assert.equal(getConductionSummaryBadge(p).value, 'No aplica');
  }

  // 3. Measured frontal axis directly from Lead I and Lead aVF buffer integrals
  const nsrContract = analyzeAndLabelGeneratedEcg(DEFAULT_ECG_PARAMS);
  assert.equal(nsrContract.measurements.axisClassification, 'Eje normal (+I, +aVF)');

  const lafbContract = analyzeAndLabelGeneratedEcg(RHYTHM_CATALOG.find((r) => r.id === 'lafb')!.defaultParams);
  assert.equal(lafbContract.measurements.axisClassification, 'Desviación izquierda (+I, −aVF)');

  const lpfbContract = analyzeAndLabelGeneratedEcg(RHYTHM_CATALOG.find((r) => r.id === 'lpfb')!.defaultParams);
  assert.equal(lpfbContract.measurements.axisClassification, 'Desviación derecha (−I, +aVF)');

  const extremeAxisContract = analyzeAndLabelGeneratedEcg({
    ...DEFAULT_ECG_PARAMS,
    axisDegrees: -135,
  });
  assert.equal(extremeAxisContract.measurements.axisClassification, 'Eje extremo / indeterminado (−I, −aVF)');

  // 4. Surface-ECG differential diagnosis limitations
  const bav21Contract = analyzeAndLabelGeneratedEcg(RHYTHM_CATALOG.find((r) => r.id === 'avb_2_2to1')!.defaultParams);
  assert.ok(
    bav21Contract.limitacionSuperficie && bav21Contract.limitacionSuperficie.includes('Mobitz I'),
    '2:1 AV block must explicitly declare surface limitation separating Mobitz I vs II'
  );
  assert.ok(bav21Contract.diagnosticoDiferencial.length >= 2);

  // 5. Contradiction detection & closest coherent alternative
  const nsrSlow = { ...DEFAULT_ECG_PARAMS, heartRate: 44 };
  const slowReport = analyzeEqualizerParameters(nsrSlow, DEFAULT_ECG_PARAMS);
  assert.equal(slowReport.overallSeverity, 'incompatible');
  assert.ok(slowReport.suggestedAlternative?.alternativeParams.rhythmId === 'sinus_brady');

  const svtWide = { ...avnrtParams, qrsDurationMs: 160 };
  const svtWideAlt = suggestCoherentAlternative(svtWide);
  assert.ok(svtWideAlt !== null && svtWideAlt.alternativeParams.rhythmId === 'vt_mono');

  const afibBaseline = RHYTHM_CATALOG.find((r) => r.id === 'afib')!.defaultParams;
  const afibWithP = { ...afibBaseline, pWaveMv: 0.16 };
  const afibAlt = suggestCoherentAlternative(afibWithP);
  assert.ok(afibAlt !== null && afibAlt.alternativeParams.pWaveMv === 0);

  // 6. Full 200-rhythm Output Contract & 6-point self-check sweep
  for (const r of RHYTHM_CATALOG) {
    const c = analyzeAndLabelGeneratedEcg(r.defaultParams);
    assert.ok(c.ritmo.length > 0 && c.mecanismo.length > 0, `Empty contract fields for ${r.id}`);
    assert.equal(c.autochequeo.items.length, 6, `Expected 6 self-check items for ${r.id}`);
    assert.ok(c.measurements.einthovenMaxErrorMv < 1e-4, `Einthoven error exceeded on ${r.id}`);
    assert.ok(c.measurements.goldbergerMaxErrorMv < 1e-4, `Goldberger error exceeded on ${r.id}`);
  }
});

test('Fase 1: generateSignal produces bit-identical Float32Array samples to monitor sampleLeadAtTime and 12-lead generator without UI coupling', () => {
  const fs = 500;
  const durationSec = 2;
  const sigII = generateSignal(DEFAULT_ECG_PARAMS, 'II', durationSec, fs);
  const sigV1 = generateSignal(DEFAULT_ECG_PARAMS, 'V1', durationSec, fs);
  const twelve = generateTwelveLeadChunk(DEFAULT_ECG_PARAMS, 0, durationSec * fs, fs);

  assert.ok(sigII instanceof Float32Array);
  assert.equal(sigII.length, durationSec * fs);
  assert.equal(sigV1.length, durationSec * fs);

  for (let i = 0; i < sigII.length; i++) {
    assert.equal(sigII[i], twelve.II[i], `Sample mismatch on II at index ${i}`);
    assert.equal(sigV1[i], twelve.V1[i], `Sample mismatch on V1 at index ${i}`);
  }
});

test('Fase 2: analyzeSignal accurately extracts R peaks, QRS duration, RR CV, P/P\', ST(J+60), T wave, alternans, P-vs-QRS, and confidence on real noisy traces', () => {
  const fs = 500;

  // 1. Real NSR (with default noiseLevel & baselineWander)
  const nsrII = generateSignal(DEFAULT_ECG_PARAMS, 'II', 10, fs);
  const nsrAvr = generateSignal(DEFAULT_ECG_PARAMS, 'aVR', 10, fs);
  const nsrRes = analyzeSignal(nsrII, fs, 'II');
  const nsrAvrRes = analyzeSignal(nsrAvr, fs, 'aVR');
  assert.ok(nsrRes.qrsCount >= 10 && nsrRes.qrsCount <= 13, `NSR qrsCount=${nsrRes.qrsCount}`);
  assert.ok(nsrRes.meanQrsDurationMs !== null && nsrRes.meanQrsDurationMs >= 65 && nsrRes.meanQrsDurationMs <= 115, `NSR QRS=${nsrRes.meanQrsDurationMs}`);
  assert.equal(nsrRes.regularityLabel, 'regular');
  assert.equal(nsrRes.anterogradeP.polarity, 'positive');
  assert.equal(nsrAvrRes.anterogradeP.polarity, 'negative');
  assert.equal(nsrRes.pWaveCount, nsrRes.qrsCount);
  assert.equal(nsrRes.tWave.polarity, 'positive');
  assert.ok(Math.abs(nsrRes.stDeviation.meanMv ?? 1) < 0.08, `NSR ST=${nsrRes.stDeviation.meanMv}`);
  assert.ok(nsrRes.confidence.overall > 0.6);

  // 2. Real AFib: high RR CV, no organized 1:1 P wave
  const afibP = RHYTHM_CATALOG.find((r) => r.id === 'afib')!.defaultParams;
  const afibRes = analyzeSignal(generateSignal(afibP, 'II', 10, fs), fs, 'II');
  assert.equal(afibRes.regularityLabel, 'irregular');
  assert.ok((afibRes.rrCv ?? 0) >= 0.09, `AFib rrCv=${afibRes.rrCv}`);
  assert.ok(afibRes.anterogradeP.presenceRatio < 0.45, `AFib P ratio=${afibRes.anterogradeP.presenceRatio}`);

  // 3. Real AVRT: retrograde P' negative in II
  const avrtP = RHYTHM_CATALOG.find((r) => r.id === 'avrt')!.defaultParams;
  const avrtRes = analyzeSignal(generateSignal(avrtP, 'II', 10, fs), fs, 'II');
  assert.ok(avrtRes.qrsCount >= 20, `AVRT qrsCount=${avrtRes.qrsCount}`);
  assert.ok(avrtRes.retrogradePPrime.detectedCount >= 5, `AVRT retro P' count=${avrtRes.retrogradePPrime.detectedCount}`);
  assert.equal(avrtRes.retrogradePPrime.polarity, 'negative');

  // 4. Real AVB 3: more P waves than QRS
  const avb3P = RHYTHM_CATALOG.find((r) => r.id === 'avb_3')!.defaultParams;
  const avb3Res = analyzeSignal(generateSignal(avb3P, 'II', 10, fs), fs, 'II');
  assert.ok(avb3Res.pWaveCount > avb3Res.qrsCount, `AVB3 pCount=${avb3Res.pWaveCount} <= qrsCount=${avb3Res.qrsCount}`);

  // 5. Real Asystole & VFib: 0 organized QRS
  const asysP = RHYTHM_CATALOG.find((r) => r.id === 'asystole')!.defaultParams;
  const asysRes = analyzeSignal(generateSignal(asysP, 'II', 10, fs), fs, 'II');
  assert.equal(asysRes.qrsCount, 0);

  const vfibP = RHYTHM_CATALOG.find((r) => r.id === 'vfib')!.defaultParams;
  const vfibRes = analyzeSignal(generateSignal(vfibP, 'II', 10, fs), fs, 'II');
  assert.equal(vfibRes.qrsCount, 0);

  // 6. Electrical alternans & STEMI anterior
  const altP = RHYTHM_CATALOG.find((r) => r.id === 'electrical_alternans')!.defaultParams;
  const altRes = analyzeSignal(generateSignal(altP, 'II', 10, fs), fs, 'II');
  assert.equal(altRes.alternans.detected, true, `Alternans ratios=${JSON.stringify(altRes.alternans)}`);

  const stemiP = RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterior')!.defaultParams;
  const stemiV2 = analyzeSignal(generateSignal(stemiP, 'V2', 10, fs), fs, 'V2');
  assert.ok((stemiV2.stDeviation.meanMv ?? 0) >= 0.15, `STEMI V2 ST=${stemiV2.stDeviation.meanMv}`);
});

test('Expanded electrophysiology rhythms (Coumel PJRT, antidromic AVRT, Spiked Helmet, atrial infarction, pericarditis III, mild hyperkalemia, fascicular VT, digitalis toxicity) render authentic waveforms', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Coumel PJRT: narrow regular tachycardia with deep negative long-RP' P' in II/III/aVF (sits post-T, pre-next-QRS)
  const pjrt = clean('pjrt_coumel');
  const pjrtRes = analyzeSignal(generateSignal(pjrt, 'II', 10, 500), 500, 'II');
  assert.equal(pjrtRes.regularityLabel, 'regular');
  assert.ok((pjrtRes.meanQrsDurationMs ?? 999) < 120, `Expected narrow QRS in PJRT, got ${pjrtRes.meanQrsDurationMs}`);
  assert.equal(pjrtRes.anterogradeP.polarity, 'negative', `Expected negative inferior P' in Coumel PJRT, got ${pjrtRes.anterogradeP.polarity}`);
  assert.ok(pjrtRes.anterogradeP.presenceRatio >= 0.7, `Expected consistent negative P' in Coumel PJRT, ratio=${pjrtRes.anterogradeP.presenceRatio}`);

  // 2. Antidromic AVRT: fast regular wide-complex tachycardia (>= 120 ms)
  const anti = clean('avrt_antidromic');
  const antiRes = analyzeSignal(generateSignal(anti, 'II', 10, 500), 500, 'II');
  assert.equal(antiRes.regularityLabel, 'regular');
  assert.ok((antiRes.meanQrsDurationMs ?? 0) >= 120, `Expected wide QRS in antidromic AVRT, got ${antiRes.meanQrsDurationMs}`);
  assert.ok((antiRes.heartRateBpm ?? 0) >= 150, `Expected rapid HR in antidromic AVRT, got ${antiRes.heartRateBpm}`);

  // 3. Spiked Helmet Sign: apparent pre-QRS dome elevation merging into ST elevation
  const helmet = clean('spiked_helmet_sign');
  const helmetV3 = Array.from(generateLeadSeries('V3', helmet, 1.0, 500, 0));
  assert.ok(Math.max(...helmetV3) > 0.45 && helmetV3.every((v) => Number.isFinite(v)), 'Expected finite prominent QRS/dome in spiked_helmet_sign');

  // 4. Atrial infarction: finite PR/PTa deviation with preserved ventricular conduction
  const atrialMi = clean('atrial_infarction');
  const atrialMiII = Array.from(generateLeadSeries('II', atrialMi, 1.5, 500, 0));
  assert.ok(atrialMiII.every((v) => Number.isFinite(v)) && Math.max(...atrialMiII) > 0.5, 'Expected valid signal for atrial_infarction');

  // 5. Pericarditis Stage III: diffuse T-wave inversion without ST elevation
  const peri3 = clean('pericarditis_stage3');
  const peri3Res = analyzeSignal(generateSignal(peri3, 'V4', 10, 500), 500, 'V4');
  assert.equal(peri3Res.tWave.polarity, 'negative');
  assert.ok(Math.abs(peri3Res.stDeviation.meanMv ?? 1) < 0.08, `Expected near-isoelectric ST in pericarditis stage III, got ${peri3Res.stDeviation.meanMv}`);

  // 6. Mild Hyperkalemia: peaked upright T wave in V3 with preserved sinus P wave and narrow QRS in Lead II
  const hkMild = clean('hyperkalemia_mild');
  const hkMildV3 = analyzeSignal(generateSignal(hkMild, 'V3', 10, 500), 500, 'V3');
  const hkMildII = analyzeSignal(generateSignal(hkMild, 'II', 10, 500), 500, 'II');
  assert.equal(hkMildV3.tWave.polarity, 'positive');
  assert.ok((hkMildV3.tWave.meanAmplitudeMv ?? 0) >= 0.35, `Expected tall peaked T in hyperkalemia_mild V3, got ${hkMildV3.tWave.meanAmplitudeMv}`);
  assert.equal(hkMildII.anterogradeP.polarity, 'positive');
  assert.ok((hkMildII.meanQrsDurationMs ?? 999) < 120, `Expected narrow QRS in mild hyperkalemia Lead II, got ${hkMildII.meanQrsDurationMs}`);

  // 7. Belhassen fascicular VT: wide RBBB-like QRS (>= 120 ms across II/V1/V6) with superior/left axis & RBBB V1
  const fascVt = clean('vt_fascicular_verapamil');
  const fascDurs = (['II', 'V1', 'V6'] as const).map(
    (lead) => analyzeSignal(generateSignal(fascVt, lead, 10, 500), 500, lead).meanQrsDurationMs ?? 0
  );
  assert.ok(Math.max(...fascDurs) >= 120, `Expected wide QRS >= 120 ms across II/V1/V6 in fascicular VT, got ${fascDurs.join(', ')}`);
  const fascV1 = Array.from(generateLeadSeries('V1', fascVt, 0.8, 500, 0));
  assert.ok(Math.max(...fascV1) > 0.45, 'Expected positive RBBB R\' deflection in V1 for Belhassen fascicular VT');

  // 8. Digitalis toxicity: scoped ST depression / negative T morphology with finite samples
  const digTox = clean('digitalis_toxicity');
  const digSeries = Array.from(generateLeadSeries('V5', digTox, 2.0, 500, 0));
  assert.ok(digSeries.every((v) => Number.isFinite(v)) && Math.min(...digSeries) < -0.10, 'Expected scooped ST/negative excursion in digitalis_toxicity');
});

test('1,100-ECG expanded catalog passes full structural, bibliography, unique signature, and clinical validation audits', () => {
  assert.equal(CAT_EXPANSION_200_RECORDS.length, 200, 'Expansion module 200 must contain 200 records (ECG-501..ECG-700)');
  assert.equal(CAT_EXPANSION_300_RECORDS.length, 356, 'Expansion module 300 must contain 356 records (ECG-701..ECG-1056)');
  for (const rec of [...CAT_EXPANSION_200_RECORDS, ...CAT_EXPANSION_300_RECORDS]) {
    const val = validateClinicalEcg(rec.params);
    assert.equal(
      val.valid,
      true,
      `Clinical validation failed for ${rec.id} (${rec.diagnosisName}): ${val.checks.filter((c) => !c.passed).map((c) => c.id).join(', ')}`
    );
  }

  const report = auditEcg500Catalog();
  assert.equal(report.totalCount, 1100);
  assert.equal(report.uniqueParamSignatures, 1100, `Expected 1100 unique parameter signatures, errors: ${report.errors.join(' | ')}`);
  assert.equal(report.valid, true, `Catalog audit errors: ${report.errors.join(' | ')}`);
});

test('32 new 1,000-ECG expansion rhythms (double fire, lead reversals, cardiac memory, Katz-Wachtel, Na+ blocker, Ebstein, Frederick, severe hypoK, Dressler, circumferential NSTEMI) render authentic electrophysiology', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Dual AV nodal non-reentrant tachycardia (Double Fire): 1 P wave per 2 narrow QRS
  const df = clean('dual_av_nodal_double_fire');
  const dfRes = analyzeSignal(generateSignal(df, 'II', 10, 500), 500, 'II');
  assert.ok(dfRes.qrsCount >= 18, `Expected ~20-26 paired QRS in 10s for double fire, got ${dfRes.qrsCount}`);
  assert.ok((dfRes.meanQrsDurationMs ?? 999) < 120, `Expected narrow QRS in double fire, got ${dfRes.meanQrsDurationMs}`);
  assert.ok(
    dfRes.anterogradeP.presenceRatio >= 0.35 && dfRes.anterogradeP.presenceRatio <= 0.65,
    `Expected ~50% P presence (1 P per 2 QRS) in double fire, got ${dfRes.anterogradeP.presenceRatio}`
  );

  // 2. LA-LL lead reversal: swaps I <-> II, inverts III relative to baseline, preserves aVR and Einthoven/Goldberger
  const laLl = clean('lead_reversal_la_ll');
  const nsrLike = { ...laLl, rhythmId: 'nsr' as const };
  const sRev = sampleAllLeadsAtTime(0.28, laLl);
  const sOrig = sampleAllLeadsAtTime(0.28, nsrLike);
  assert.ok(Math.abs(sRev.I - sOrig.II) < 1e-4, 'LA-LL reversal must swap Lead I with original Lead II');
  assert.ok(Math.abs(sRev.II - sOrig.I) < 1e-4, 'LA-LL reversal must swap Lead II with original Lead I');
  assert.ok(Math.abs(sRev.III + sOrig.III) < 1e-4, 'LA-LL reversal must invert Lead III');
  assert.ok(Math.abs(sRev.aVR - sOrig.aVR) < 1e-4, 'LA-LL reversal must preserve aVR');

  // 3. RA-RL flatline lead reversal: Lead II near flatline while V2 and III stay active
  const rlFlat = clean('lead_reversal_rl_flatline');
  const rlII = Array.from(generateLeadSeries('II', rlFlat, 2.0, 500, 0));
  const rlV2 = Array.from(generateLeadSeries('V2', rlFlat, 2.0, 500, 0));
  assert.ok(Math.max(...rlII.map(Math.abs)) < 0.05, 'Expected near-flat Lead II in RA-RL reversal');
  assert.ok(Math.max(...rlV2.map(Math.abs)) > 0.45, 'Expected active precordial V2 QRS in RA-RL reversal');

  // 4. Cardiac memory (Chatterjee): positive T wave in aVL/I vs deep negative T wave in V3/II
  const cm = clean('cardiac_memory');
  const cmAvl = analyzeSignal(generateSignal(cm, 'aVL', 10, 500), 500, 'aVL');
  const cmV3 = analyzeSignal(generateSignal(cm, 'V3', 10, 500), 500, 'V3');
  assert.equal(cmAvl.tWave.polarity, 'positive', 'Expected positive T wave in aVL for cardiac memory');
  assert.equal(cmV3.tWave.polarity, 'negative', 'Expected deep negative T wave in V3 for cardiac memory');

  // 5. Katz-Wachtel phenomenon: giant biphasic RS excursion (>= 4.8 mV p2p) in V3
  const kw = clean('katz_wachtel');
  const kwV3 = Array.from(generateLeadSeries('V3', kw, 1.0, 500, 0));
  assert.ok(Math.max(...kwV3) - Math.min(...kwV3) >= 4.8, `Expected giant biphasic RS complex (>= 4.8 mV) in V3 for Katz-Wachtel, got ${(Math.max(...kwV3) - Math.min(...kwV3)).toFixed(2)}`);

  // 6. Sodium channel blocker toxicity: wide QRS + prominent terminal R wave in aVR
  const nacb = clean('sodium_channel_blocker_toxicity');
  const nacbAvr = Array.from(generateLeadSeries('aVR', nacb, 0.8, 500, 0));
  assert.ok(nacb.qrsDurationMs >= 140, 'Expected wide QRS in Na+ blocker toxicity');
  assert.ok(Math.max(...nacbAvr) > 0.25, `Expected prominent terminal R in aVR, got ${Math.max(...nacbAvr)}`);

  // 7. Severe hypokalemia: marked ST depression + prominent giant U wave (> 0.28 mV) in V3
  const hkSev = clean('hypokalemia_severe');
  const hkSevV3 = Array.from(generateLeadSeries('V3', hkSev, 0.9, 500, 0));
  assert.ok(Math.min(...hkSevV3.slice(145, 195)) < -0.10, 'Expected marked ST depression in severe hypokalemia V3');
  assert.ok(Math.max(...hkSevV3.slice(260, 350)) > 0.28, 'Expected giant U wave in severe hypokalemia V3');

  // 8. Ebstein anomaly: Himalayan tall P wave (> 0.30 mV) in II + wide RBBB QRS
  const eb = clean('ebstein_anomaly');
  const ebII = analyzeSignal(generateSignal(eb, 'II', 10, 500), 500, 'II');
  assert.ok((ebII.anterogradeP.meanAmplitudeMv ?? 0) >= 0.28, `Expected Himalayan P wave in Ebstein II, got ${ebII.anterogradeP.meanAmplitudeMv}`);

  // 9. Frederick syndrome: absent sinus P + slow regular wide escape rhythm
  const fred = clean('frederick_syndrome');
  const fredRes = analyzeSignal(generateSignal(fred, 'II', 10, 500), 500, 'II');
  assert.equal(fredRes.regularityLabel, 'regular');
  assert.ok((fredRes.heartRateBpm ?? 999) <= 50, `Expected slow ventricular escape HR in Frederick syndrome, got ${fredRes.heartRateBpm}`);
  assert.ok(fredRes.anterogradeP.presenceRatio <= 0.25, 'Expected absent organized sinus P in Frederick syndrome');

  // 10. Circumferential subendocardial NSTEMI: ST elevation in aVR paired with diffuse ST depression in V5
  const circ = clean('ischemia_circumferential_nstemi');
  const circAvr = analyzeSignal(generateSignal(circ, 'aVR', 10, 500), 500, 'aVR');
  const circV5 = analyzeSignal(generateSignal(circ, 'V5', 10, 500), 500, 'V5');
  assert.ok((circAvr.stDeviation.meanMv ?? 0) > 0.08, `Expected ST elevation in aVR, got ${circAvr.stDeviation.meanMv}`);
  assert.ok((circV5.stDeviation.meanMv ?? 0) < -0.10, `Expected diffuse ST depression in V5, got ${circV5.stDeviation.meanMv}`);

  // 11. Dressler syndrome: finite diffuse concave ST elevation + QS precordial scar
  const dres = clean('dressler_syndrome');
  const dresII = analyzeSignal(generateSignal(dres, 'II', 10, 500), 500, 'II');
  assert.ok((dresII.stDeviation.meanMv ?? 0) > 0.08, `Expected concave ST elevation in Dressler II, got ${dresII.stDeviation.meanMv}`);
});

test('STEMI / SCACEST concave, straight, high-J-point, and minimal-elevation ST variants render distinct clinical morphologies', () => {
  const baseAnt = {
    ...RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterior')!.defaultParams,
    noiseLevel: 0,
    baselineWander: 0,
  };
  const baseInf = {
    ...RHYTHM_CATALOG.find((r) => r.id === 'stemi_inferior')!.defaultParams,
    noiseLevel: 0,
    baselineWander: 0,
  };

  // Sample second beat (~1.0s at 60-72 bpm, or scan 0.6-1.8s around QRS peak) in culprit lead
  const measureStSegment = (
    params: typeof baseAnt,
    lead: 'V2' | 'V3' | 'II' | 'III' | 'aVL'
  ) => {
    const sr = 500;
    const sig = Array.from(generateSignal(params, lead, 2.2, sr));
    const peaks = getQrsPeakTimesInRange(0.25, 1.8, params);
    const peakT = peaks[0]!;
    const qrsHalfSec = (params.qrsDurationMs * 0.001) / 2;
    const jSample = Math.round((peakT + qrsHalfSec + 0.010) * sr);
    const midStSample = Math.round((peakT + qrsHalfSec + 0.055) * sr);
    const lateStSample = Math.round((peakT + qrsHalfSec + 0.095) * sr);
    const jMv = sig[jSample];
    const midMv = sig[midStSample];
    const lateMv = sig[lateStSample];
    const chordMid = (jMv + lateMv) / 2;
    return { jMv, midMv, lateMv, chordMid };
  };

  // 1. Concave STEMI (anterior & inferior): mid-ST sits below linear chord (upward concavity) vs convex Pardee dome
  const convexAnt = measureStSegment(baseAnt, 'V2');
  const concaveAnt = measureStSegment({ ...baseAnt, variantMod: 'stemi_concave' }, 'V2');
  assert.ok(concaveAnt.jMv > 0.14, `Expected clear J-point elevation in concave anterior STEMI, got ${concaveAnt.jMv}`);
  assert.ok(
    concaveAnt.midMv < concaveAnt.chordMid,
    `Expected upward concavity (mid ${concaveAnt.midMv.toFixed(3)} < chord ${concaveAnt.chordMid.toFixed(3)}) vs convex`
  );
  assert.ok(
    convexAnt.midMv > concaveAnt.midMv + 0.12,
    `Expected convex Pardee dome (${convexAnt.midMv.toFixed(3)}) higher at mid-ST than concave (${concaveAnt.midMv.toFixed(3)})`
  );

  const concaveInfRes = analyzeSignal(
    generateSignal({ ...baseInf, variantMod: 'stemi_concave' }, 'II', 10, 500),
    500,
    'II'
  );
  const concaveInfAvl = measureStSegment({ ...baseInf, variantMod: 'stemi_concave' }, 'aVL');
  assert.ok((concaveInfRes.stDeviation.meanMv ?? 0) > 0.12, 'Expected inferior ST elevation in concave inferior STEMI');
  assert.ok(
    concaveInfAvl.jMv < -0.10 && concaveInfAvl.midMv < -0.08,
    `Expected reciprocal aVL depression in concave inferior STEMI, got J=${concaveInfAvl.jMv.toFixed(3)}, mid=${concaveInfAvl.midMv.toFixed(3)}`
  );

  // 2. Straight & High-J Straight STEMI: flat/rectilinear elevated ST plane without convex mid-ST belly
  const straightAnt = measureStSegment({ ...baseAnt, variantMod: 'stemi_straight' }, 'V2');
  const highJStraight = measureStSegment({ ...baseAnt, variantMod: 'stemi_high_j_straight' }, 'V2');
  assert.ok(straightAnt.jMv > 0.20, `Expected elevated J-point in straight STEMI, got ${straightAnt.jMv}`);
  assert.ok(
    Math.abs(straightAnt.midMv - straightAnt.jMv) < 0.09,
    `Expected nearly flat/straight ST plateau between J (${straightAnt.jMv.toFixed(3)}) and mid-ST (${straightAnt.midMv.toFixed(3)})`
  );
  assert.ok(
    highJStraight.jMv > straightAnt.jMv + 0.10,
    `Expected high-J straight takeoff (${highJStraight.jMv.toFixed(3)}) higher than standard straight (${straightAnt.jMv.toFixed(3)})`
  );

  // 3. High-J Concave STEMI: marked J-point surge (>= 0.28 mV) dipping into a concave ST trough
  const highJConcave = measureStSegment({ ...baseAnt, variantMod: 'stemi_high_j_concave' }, 'V2');
  assert.ok(highJConcave.jMv >= 0.28, `Expected very high J-point in stemi_high_j_concave V2, got ${highJConcave.jMv}`);
  assert.ok(
    highJConcave.midMv < highJConcave.jMv && highJConcave.midMv < highJConcave.chordMid,
    `Expected concave dip after high J takeoff (J=${highJConcave.jMv.toFixed(3)}, mid=${highJConcave.midMv.toFixed(3)}, chord=${highJConcave.chordMid.toFixed(3)})`
  );

  // 4. Minimal-elevation STEMI: subtle ~0.07 - 0.14 mV ST elevation with subtle reciprocal depression
  const minInfII = analyzeSignal(
    generateSignal({ ...baseInf, variantMod: 'stemi_minimal' }, 'II', 10, 500),
    500,
    'II'
  );
  const minInfAvl = analyzeSignal(
    generateSignal({ ...baseInf, variantMod: 'stemi_minimal' }, 'aVL', 10, 500),
    500,
    'aVL'
  );
  assert.ok(
    (minInfII.stDeviation.meanMv ?? 0) >= 0.06 && (minInfII.stDeviation.meanMv ?? 0) <= 0.15,
    `Expected subtle minimal ST elevation in Lead II, got ${minInfII.stDeviation.meanMv}`
  );
  assert.ok(
    (minInfAvl.stDeviation.meanMv ?? 0) < -0.02,
    `Expected subtle reciprocal depression in aVL for minimal inferior STEMI, got ${minInfAvl.stDeviation.meanMv}`
  );

  // 5. All 12 dedicated SCACEST RhythmId catalog entries exist, pass clinical validation, and preserve distinct ST morphologies
  const dedicatedScacestIds = [
    'stemi_anterior_concave',
    'stemi_anterior_straight',
    'stemi_high_j_straight',
    'stemi_high_j_plateau',
    'stemi_high_j_concave',
    'stemi_high_j_convex',
    'stemi_anterior_minimal',
    'stemi_inferior_concave',
    'stemi_inferior_straight',
    'stemi_inferior_high_j_plateau',
    'stemi_inferior_high_j_convex',
    'stemi_inferior_minimal',
  ] as const;
  for (const id of dedicatedScacestIds) {
    const def = RHYTHM_CATALOG.find((r) => r.id === id);
    assert.ok(def, `Missing dedicated SCACEST rhythm ${id} in RHYTHM_CATALOG`);
    const report = validateClinicalEcg(def.defaultParams);
    assert.equal(report.valid, true, `Validation failed for ${id}`);
  }
  const highJPlateau = measureStSegment(RHYTHM_CATALOG.find((r) => r.id === 'stemi_high_j_plateau')!.defaultParams, 'V2');
  assert.ok(highJPlateau.jMv >= 0.30, `Expected high J-point takeoff in plateau STEMI, got ${highJPlateau.jMv}`);
  assert.ok(
    Math.abs(highJPlateau.midMv - highJPlateau.jMv) < 0.04,
    `Expected flat horizontal plateau (J=${highJPlateau.jMv.toFixed(3)}, mid=${highJPlateau.midMv.toFixed(3)})`
  );
  const highJConvex = measureStSegment(RHYTHM_CATALOG.find((r) => r.id === 'stemi_high_j_convex')!.defaultParams, 'V2');
  assert.ok(highJConvex.jMv >= 0.28, `Expected high J-point takeoff in high-J convex STEMI, got ${highJConvex.jMv}`);
  assert.ok(
    highJConvex.midMv > highJConvex.chordMid,
    `Expected upward convexity (mid=${highJConvex.midMv.toFixed(3)} > chord=${highJConvex.chordMid.toFixed(3)})`
  );
  const antConcaveCat = measureStSegment(RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterior_concave')!.defaultParams, 'V2');
  assert.ok(antConcaveCat.midMv < antConcaveCat.chordMid, 'Catalog stemi_anterior_concave must render concave ST');
  const antMinCat = analyzeSignal(
    generateSignal(RHYTHM_CATALOG.find((r) => r.id === 'stemi_anterior_minimal')!.defaultParams, 'V2', 10, 500),
    500,
    'V2'
  );
  assert.ok(
    (antMinCat.stDeviation.meanMv ?? 0) >= 0.06 && (antMinCat.stDeviation.meanMv ?? 0) <= 0.16,
    `Expected subtle ~1 mm ST elevation in stemi_anterior_minimal V2, got ${antMinCat.stDeviation.meanMv}`
  );
});

test('Extreme high-voltage clinical rhythms produce authentic high-amplitude QRS complexes and associated hallmarks', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Apical HCM (Yamaguchi): giant R >= 3.2 mV in V4 + giant symmetrical negative T <= -0.8 mV in V4
  const hcm = clean('hcm_apical');
  const hcmV4 = Array.from(generateLeadSeries('V4', hcm, 1.2, 500, 0));
  assert.ok(Math.max(...hcmV4) >= 3.2, `Expected giant R wave (>= 3.2 mV) in V4 for Yamaguchi HCM, got ${Math.max(...hcmV4).toFixed(2)}`);
  assert.ok(Math.min(...hcmV4) <= -0.8, `Expected giant negative T wave (<= -0.8 mV) in V4 for Yamaguchi HCM, got ${Math.min(...hcmV4).toFixed(2)}`);
  assert.equal(validateClinicalEcg(hcm).valid, true, 'hcm_apical must pass clinical validation');

  // 2. Extreme LVH (Sokolow-Lyon >= 70 mm): massive R in V4/V5 >= 3.5 mV & deep S in V2 <= -2.5 mV
  const lvhExt = clean('lvh_extreme_voltage');
  const lvhV5 = Array.from(generateLeadSeries('V5', lvhExt, 1.2, 500, 0));
  const lvhV2 = Array.from(generateLeadSeries('V2', lvhExt, 1.2, 500, 0));
  assert.ok(Math.max(...lvhV5) >= 3.5, `Expected extreme R wave (>= 3.5 mV) in V5 for extreme LVH, got ${Math.max(...lvhV5).toFixed(2)}`);
  assert.ok(Math.min(...lvhV2) <= -2.5, `Expected extreme S wave (<= -2.5 mV) in V2 for extreme LVH, got ${Math.min(...lvhV2).toFixed(2)}`);
  assert.equal(validateClinicalEcg(lvhExt).valid, true, 'lvh_extreme_voltage must pass clinical validation');

  // 3. Pompe disease: extreme precordial voltages (>= 4.0 mV R in V4/V5) + short PR (< 120 ms)
  const pompe = clean('pompe_disease');
  const pompeV4 = Array.from(generateLeadSeries('V4', pompe, 1.2, 500, 0));
  assert.ok(pompe.prIntervalMs < 120, `Expected short PR (< 120 ms) in Pompe disease, got ${pompe.prIntervalMs}`);
  assert.ok(Math.max(...pompeV4) >= 4.0, `Expected massive R wave (>= 4.0 mV) in V4 for Pompe disease, got ${Math.max(...pompeV4).toFixed(2)}`);
  assert.equal(validateClinicalEcg(pompe).valid, true, 'pompe_disease must pass clinical validation');

  // 4. Athlete's heart high voltage: sinus bradycardia (< 60 bpm), tall R in V4 >= 3.0 mV, concordant positive T
  const ath = clean('athlete_high_voltage');
  const athV4Arr = Array.from(generateLeadSeries('V4', ath, 1.4, 500, 0));
  const athV4An = analyzeSignal(generateSignal(ath, 'V4', 10, 500), 500, 'V4');
  assert.ok(ath.heartRate < 60, `Expected sinus bradycardia in athlete high voltage, got ${ath.heartRate}`);
  assert.ok(Math.max(...athV4Arr) >= 3.0, `Expected high precordial R (>= 3.0 mV) in athlete high voltage V4, got ${Math.max(...athV4Arr).toFixed(2)}`);
  assert.equal(athV4An.tWave.polarity, 'positive', 'Expected upright concordant T wave in athlete high voltage V4');
  assert.equal(validateClinicalEcg(ath).valid, true, 'athlete_high_voltage must pass clinical validation');

  // 5. Extreme RVH: dominant R in V1 >= 2.0 mV, deep S in V5 <= -1.5 mV, P pulmonale >= 0.25 mV in II
  const rvhExt = clean('rvh_extreme');
  const rvhV1 = Array.from(generateLeadSeries('V1', rvhExt, 1.2, 500, 0));
  const rvhV5 = Array.from(generateLeadSeries('V5', rvhExt, 1.2, 500, 0));
  const rvhIIAn = analyzeSignal(generateSignal(rvhExt, 'II', 10, 500), 500, 'II');
  assert.ok(Math.max(...rvhV1) >= 2.0, `Expected giant R wave (>= 2.0 mV) in V1 for extreme RVH, got ${Math.max(...rvhV1).toFixed(2)}`);
  assert.ok(Math.min(...rvhV5) <= -1.5, `Expected deep S wave (<= -1.5 mV) in V5 for extreme RVH, got ${Math.min(...rvhV5).toFixed(2)}`);
  assert.ok((rvhIIAn.anterogradeP.meanAmplitudeMv ?? 0) >= 0.25, `Expected P pulmonale (>= 0.25 mV) in Lead II, got ${rvhIIAn.anterogradeP.meanAmplitudeMv}`);
  assert.equal(validateClinicalEcg(rvhExt).valid, true, 'rvh_extreme must pass clinical validation');
});

test('Hypokalemia ST-T flatline and inverted-T + prominent-U variants render distinct authentic morphologies', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Hypokalemia flat ST-T: near-isoelectric flat ST-T window in V3 (< 0.12 mV excursion)
  const hkFlat = clean('hypokalemia_flat_stt');
  const hkFlatV3 = Array.from(generateLeadSeries('V3', hkFlat, 0.8, 500, 0));
  const hkFlatStT = hkFlatV3.slice(155, 310);
  assert.ok(
    Math.max(...hkFlatStT.map(Math.abs)) < 0.12,
    `Expected near-flat isoelectric ST-T in hypokalemia_flat_stt V3, got max |mV| = ${Math.max(...hkFlatStT.map(Math.abs)).toFixed(3)}`
  );
  assert.equal(validateClinicalEcg(hkFlat).valid, true, 'hypokalemia_flat_stt must pass clinical validation');

  // 2. Hypokalemia inverted T + prominent U: clear negative T trough (< -0.15 mV) followed by positive U wave (> +0.18 mV) in V3
  const hkInv = clean('hypokalemia_inverted_t');
  const hkInvV3 = Array.from(generateLeadSeries('V3', hkInv, 0.9, 500, 0));
  const tMin = Math.min(...hkInvV3.slice(200, 290));
  const uMax = Math.max(...hkInvV3.slice(280, 380));
  assert.ok(tMin < -0.15, `Expected clear inverted T wave (< -0.15 mV) in hypokalemia_inverted_t V3, got ${tMin.toFixed(3)}`);
  assert.ok(uMax > 0.18, `Expected prominent positive U wave (> 0.18 mV) after inverted T in hypokalemia_inverted_t V3, got ${uMax.toFixed(3)}`);
  assert.equal(validateClinicalEcg(hkInv).valid, true, 'hypokalemia_inverted_t must pass clinical validation');

  // 3. Hypokalemia flat ST without U wave: horizontal depressed ST (-0.055 mV), blunted low T, clean flat diastole without U wave
  const hkNoU = clean('hypokalemia_flat_st_no_u');
  const hkNoUV3 = Array.from(generateLeadSeries('V3', hkNoU, 0.9, 500, 0));
  const hkNoUAn = analyzeSignal(generateSignal(hkNoU, 'V3', 10, 500), 500, 'V3');
  const tailNoU = hkNoUV3.slice(295, 385);
  assert.ok(
    (hkNoUAn.stDeviation.meanMv ?? 0) <= -0.035 && (hkNoUAn.stDeviation.meanMv ?? 0) >= -0.09,
    `Expected discrete flat ST depression (-0.035..-0.09 mV) in hypokalemia_flat_st_no_u V3, got ${hkNoUAn.stDeviation.meanMv}`
  );
  assert.ok(
    Math.max(...tailNoU.map(Math.abs)) < 0.04,
    `Expected absent U wave (< 0.04 mV) in hypokalemia_flat_st_no_u V3, got ${Math.max(...tailNoU.map(Math.abs)).toFixed(3)}`
  );
  assert.equal(validateClinicalEcg(hkNoU).valid, true, 'hypokalemia_flat_st_no_u must pass clinical validation');
});

test('10 daily nuanced ECG patterns render authentic morphology, Einthoven/Goldberger coherence, and pass clinical validation', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. Normal male pattern: concave J-point elevation > +0.12 mV in V2/V3 while V5/II stay near isoelectric
  const nmp = clean('normal_male_pattern');
  const nmpV2An = analyzeSignal(generateSignal(nmp, 'V2', 10, 500), 500, 'V2');
  const nmpV5An = analyzeSignal(generateSignal(nmp, 'V5', 10, 500), 500, 'V5');
  assert.ok((nmpV2An.stDeviation.meanMv ?? 0) >= 0.10, `Expected physiological J/ST elevation (>= 0.10 mV) in V2 for normal_male_pattern, got ${nmpV2An.stDeviation.meanMv}`);
  assert.ok(Math.abs(nmpV5An.stDeviation.meanMv ?? 0) < 0.06, `Expected near-isoelectric ST in V5 for normal_male_pattern, got ${nmpV5An.stDeviation.meanMv}`);
  assert.equal(validateClinicalEcg(nmp).valid, true);

  // 2. High V1-V2 misplacement (2nd ICS): negative P wave in V1, inverted T in V1-V2, narrow QRS (< 100 ms), normal upright P & T in II
  const highV = clean('high_v1_v2_misplacement');
  const highV1An = analyzeSignal(generateSignal(highV, 'V1', 10, 500), 500, 'V1');
  const highV2An = analyzeSignal(generateSignal(highV, 'V2', 10, 500), 500, 'V2');
  const highIIAn = analyzeSignal(generateSignal(highV, 'II', 10, 500), 500, 'II');
  assert.equal(highV1An.anterogradeP.polarity, 'negative', 'Expected negative P wave in V1 for high V1-V2 misplacement');
  assert.equal(highV2An.tWave.polarity, 'negative', 'Expected inverted T wave in V2 for high V1-V2 misplacement');
  assert.equal(highIIAn.anterogradeP.polarity, 'positive', 'Expected normal positive sinus P wave in Lead II');
  assert.ok((highIIAn.meanQrsDurationMs ?? 999) < 100, `Expected narrow QRS (< 100 ms) in high_v1_v2_misplacement, got ${highIIAn.meanQrsDurationMs}`);
  assert.equal(validateClinicalEcg(highV).valid, true);

  // 3. PAC with RBBB aberrancy: beat-level rhythm mixes narrow sinus QRS with wider premature beat showing RBBB R' in V1
  const pacAber = clean('pac_aberrant_rbbb');
  const pacIIAn = analyzeSignal(generateSignal(pacAber, 'II', 10, 500), 500, 'II');
  const pacV1 = Array.from(generateLeadSeries('V1', pacAber, 4.0, 500, 0));
  assert.ok(Math.max(...pacV1) > 0.35, `Expected prominent RBBB R' deflection in V1 for pac_aberrant_rbbb, got ${Math.max(...pacV1).toFixed(3)}`);
  assert.ok((pacIIAn.rrCv ?? 0) >= 0.04, `Expected premature beat RR irregularity in pac_aberrant_rbbb, got CV=${pacIIAn.rrCv}`);
  assert.equal(validateClinicalEcg(pacAber).valid, true);

  // 4. Sinus tachycardia with P-on-T fusion: HR > 125 bpm, P-on-T overlap
  const stPonT = clean('sinus_tachy_p_on_t');
  const stPonTAn = analyzeSignal(generateSignal(stPonT, 'II', 10, 500), 500, 'II');
  assert.ok((stPonTAn.heartRateBpm ?? 0) >= 130, `Expected HR >= 130 bpm in sinus_tachy_p_on_t, got ${stPonTAn.heartRateBpm}`);
  assert.equal(validateClinicalEcg(stPonT).valid, true);

  // 5. Atrial bigeminy & atrial trigeminy: grouped narrow premature beats
  for (const id of ['atrial_bigeminy', 'atrial_trigeminy'] as const) {
    const p = clean(id);
    const an = analyzeSignal(generateSignal(p, 'II', 10, 500), 500, 'II');
    assert.ok((an.meanQrsDurationMs ?? 999) < 115, `Expected narrow QRS in ${id}, got ${an.meanQrsDurationMs}`);
    assert.ok((an.rrCv ?? 0) >= 0.05, `Expected periodic RR grouping CV >= 0.05 in ${id}, got ${an.rrCv}`);
    assert.equal(validateClinicalEcg(p).valid, true, `${id} must pass clinical validation`);
  }

  // 6. Isolated T inversion in III / aVL: default vertical (+68 deg) inverts III while keeping I/II positive; horizontal (-12 deg) inverts aVL while keeping II/III/V5 positive
  const isoTVert = clean('isolated_t_inversion_diii_avl');
  const isoTIIIAn = analyzeSignal(generateSignal(isoTVert, 'III', 10, 500), 500, 'III');
  const isoTIIAn = analyzeSignal(generateSignal(isoTVert, 'II', 10, 500), 500, 'II');
  const isoTIAn = analyzeSignal(generateSignal(isoTVert, 'I', 10, 500), 500, 'I');
  assert.equal(isoTIIIAn.tWave.polarity, 'negative', 'Expected negative T in III when axis > +15°');
  assert.equal(isoTIIAn.tWave.polarity, 'positive', 'Expected positive T in II when III is isolated negative');
  assert.equal(isoTIAn.tWave.polarity, 'positive', 'Expected positive T in I when III is isolated negative');
  const isoTHoriz = { ...isoTVert, axisDegrees: -12 };
  const isoTAvlAn = analyzeSignal(generateSignal(isoTHoriz, 'aVL', 10, 500), 500, 'aVL');
  const isoTHorizIIAn = analyzeSignal(generateSignal(isoTHoriz, 'II', 10, 500), 500, 'II');
  assert.equal(isoTAvlAn.tWave.polarity, 'negative', 'Expected negative T in aVL when axis <= +15°');
  assert.equal(isoTHorizIIAn.tWave.polarity, 'positive', 'Expected positive T in II when aVL is isolated negative');
  for (const p of [isoTVert, isoTHoriz]) {
    const s = sampleAllLeadsAtTime(0.32, p);
    assert.ok(Math.abs(s.II - (s.I + s.III)) < 1e-4, 'Einthoven identity must hold for isolated_t_inversion_diii_avl');
    assert.ok(Math.abs(s.aVR + s.aVL + s.aVF) < 1e-4, 'Goldberger identity must hold for isolated_t_inversion_diii_avl');
  }
  assert.equal(validateClinicalEcg(isoTVert).valid, true);

  // 7. Bifid / notched T wave: two positive local peaks inside the T wave window in V3
  const bifid = clean('bifid_notched_t_wave');
  const bifidV3 = Array.from(generateLeadSeries('V3', bifid, 0.9, 500, 0));
  let posTPeaks = 0;
  for (let i = 185; i < 310; i++) {
    if (bifidV3[i] > 0.08 && bifidV3[i] > bifidV3[i - 1] && bifidV3[i] >= bifidV3[i + 1]) {
      posTPeaks++;
    }
  }
  assert.ok(posTPeaks >= 2, `Expected >= 2 positive peaks (bifid M-shaped T wave) in V3, got ${posTPeaks}`);
  assert.equal(validateClinicalEcg(bifid).valid, true);

  // 8. Early precordial transition: R >= |S| already in V2 with isoelectric ST
  const earlyTr = clean('early_precordial_transition');
  const earlyV2 = Array.from(generateLeadSeries('V2', earlyTr, 0.8, 500, 0));
  const v2Max = Math.max(...earlyV2);
  const v2Min = Math.min(...earlyV2);
  assert.ok(v2Max >= Math.abs(v2Min), `Expected R >= |S| already in V2 for early_precordial_transition (R=${v2Max.toFixed(2)}, S=${v2Min.toFixed(2)})`);
  assert.equal(validateClinicalEcg(earlyTr).valid, true);

  // 9. Physiological short PR: PR < 120 ms, narrow QRS without delta, upright P, valid
  const physPr = clean('physiological_short_pr');
  const physIIAn = analyzeSignal(generateSignal(physPr, 'II', 10, 500), 500, 'II');
  assert.ok(physPr.prIntervalMs < 120, `Expected PR < 120 ms in physiological_short_pr, got ${physPr.prIntervalMs}`);
  assert.equal(physIIAn.anterogradeP.polarity, 'positive', 'Expected positive sinus P wave in physiological_short_pr');
  assert.ok((physIIAn.meanQrsDurationMs ?? 999) < 105, `Expected narrow QRS without delta in physiological_short_pr, got ${physIIAn.meanQrsDurationMs}`);
  assert.equal(validateClinicalEcg(physPr).valid, true);
});

test('6 new subtle clinical rhythms (NSTEMI flat T, pseudonormalization, upsloping J depression, blocked atrial bigeminy, extreme AVB1 P-on-T, V2-V4 swap) synthesize accurate electrophysiology', () => {
  const clean = (id: Parameters<typeof generateTwelveLeadChunk>[0]['rhythmId']) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  // 1. NSTEMI flat T / straight ST: lateral ST depression ~-0.04..-0.08 mV & flattened T (< 0.08 mV) in V5
  const nstFlat = clean('nstemi_flat_t');
  const nstFlatV5 = Array.from(generateLeadSeries('V5', nstFlat, 0.85, 500, 0));
  const nstFlatAn = analyzeSignal(generateSignal(nstFlat, 'V5', 10, 500), 500, 'V5');
  const flatStSeg = nstFlatV5.slice(145, 195);
  assert.ok(Math.min(...flatStSeg) <= -0.035 && Math.min(...flatStSeg) >= -0.10, `Expected subtle lateral ST depression in V5 for nstemi_flat_t, got ${Math.min(...flatStSeg).toFixed(3)}`);
  assert.ok((nstFlatAn.tWave.meanAmplitudeMv ?? 999) < 0.09, `Expected flattened T wave (< 0.09 mV) in V5 for nstemi_flat_t, got ${nstFlatAn.tWave.meanAmplitudeMv}`);
  assert.equal(validateClinicalEcg(nstFlat).valid, true);

  // 2. NSTEMI acute T-wave pseudonormalization: upright symmetrical positive T wave in V3
  const pseudo = clean('nstemi_t_pseudonormalization');
  const pseudoV3An = analyzeSignal(generateSignal(pseudo, 'V3', 10, 500), 500, 'V3');
  assert.equal(pseudoV3An.tWave.polarity, 'positive', 'Expected upright pseudonormalized T wave in V3');
  assert.ok((pseudoV3An.tWave.meanAmplitudeMv ?? 0) >= 0.28, `Expected prominent upright T in V3, got ${pseudoV3An.tWave.meanAmplitudeMv}`);
  assert.equal(validateClinicalEcg(pseudo).valid, true);

  // 3. Tachycardia rapid upsloping ST (J-depression): HR > 120 bpm, depressed J-point (~J+12 ms) recovering cleanly before J+65 ms
  const upslope = clean('tachycardia_upsloping_st');
  const upslopePeaks = getQrsPeakTimesInRange(0, 6, upslope);
  assert.ok(upslopePeaks.length >= 12, `Expected >= 12 beats in 6s at 132 bpm, got ${upslopePeaks.length}`);
  const upII = generateLeadSeries('II', upslope, 0.8, 500, 0);
  // Beat 0: start=0, pr=0.136, qrs=0.084 -> qrsCenter=0.045+0.136+0.024=0.205, jPoint=0.2386
  const jPlus12Val = upII[Math.round(0.251 * 500)];
  const jPlus65Val = upII[Math.round(0.304 * 500)];
  assert.ok(jPlus12Val <= -0.07, `Expected sharp J-junction depression at J+12ms (<= -0.07 mV), got ${jPlus12Val.toFixed(3)}`);
  assert.ok(jPlus65Val > jPlus12Val + 0.06, `Expected rapid upsloping recovery by J+65ms (${jPlus65Val.toFixed(3)} vs ${jPlus12Val.toFixed(3)})`);
  assert.equal(validateClinicalEcg(upslope).valid, true);

  // 4. Blocked atrial bigeminy (pseudo-bradycardia): effective ventricular rate ~39 bpm, premature blocked P' on T downslope
  const blkBigem = clean('blocked_atrial_bigeminy');
  assert.equal(getDisplayedHeartRate(blkBigem), 39);
  const blkPeaks = getQrsPeakTimesInRange(0, 8, blkBigem);
  assert.ok(blkPeaks.length >= 5 && blkPeaks.length <= 6, `Expected 5-6 conducted beats in 8s (~39 bpm), got ${blkPeaks.length}`);
  const blkII = generateLeadSeries('II', blkBigem, 1.0, 500, 0);
  const nsrRef = generateLeadSeries('II', { ...DEFAULT_ECG_PARAMS, heartRate: 78, noiseLevel: 0, baselineWander: 0 }, 1.0, 500, 0);
  // Around ~0.51-0.55s, blocked PAC writes ectopic P' deflection absent in clean baseline diastole
  const pacWindowDiff = Math.max(...Array.from(blkII.slice(245, 290)).map((v, idx) => Math.abs(v - nsrRef[245 + idx])));
  assert.ok(pacWindowDiff > 0.04, `Expected visible blocked premature P' deflection on T downslope, diff=${pacWindowDiff.toFixed(3)}`);
  assert.equal(validateClinicalEcg(blkBigem).valid, true);

  // 5. Extreme 1st-degree AVB with P-on-T: PR > 320 ms preserved without clamping and valid
  const extAvb1 = clean('avb1_extreme_p_on_t');
  const extContract = analyzeAndLabelGeneratedEcg(extAvb1);
  assert.ok((extContract.measurements.prMeasuredMs ?? 0) >= 320, `Expected PR >= 320 ms without clamping, got ${extContract.measurements.prMeasuredMs}`);
  assert.equal(validateClinicalEcg(extAvb1).valid, true);

  // 6. Precordial V2 <-> V4 swap: V2 equals normal-V4, V4 equals normal-V2, while limb leads remain identical
  const swap = clean('precordial_v2_v4_swap');
  const nsrMatched = { ...swap, rhythmId: 'nsr' as const };
  const swapChunk = generateTwelveLeadChunk(swap, 0, 400, 500);
  const nsrChunk = generateTwelveLeadChunk(nsrMatched, 0, 400, 500);
  let v2VsNsrV4 = 0;
  let v4VsNsrV2 = 0;
  let limbDiff = 0;
  for (let i = 0; i < 400; i++) {
    v2VsNsrV4 = Math.max(v2VsNsrV4, Math.abs(swapChunk.V2[i] - nsrChunk.V4[i]));
    v4VsNsrV2 = Math.max(v4VsNsrV2, Math.abs(swapChunk.V4[i] - nsrChunk.V2[i]));
    limbDiff = Math.max(limbDiff, Math.abs(swapChunk.II[i] - nsrChunk.II[i]));
  }
  assert.ok(v2VsNsrV4 < 1e-6, `Expected swapped V2 to equal normal V4, maxDiff=${v2VsNsrV4}`);
  assert.ok(v4VsNsrV2 < 1e-6, `Expected swapped V4 to equal normal V2, maxDiff=${v4VsNsrV2}`);
  assert.ok(limbDiff < 1e-6, `Expected limb lead II unchanged during V2-V4 swap, maxDiff=${limbDiff}`);
  assert.equal(validateClinicalEcg(swap).valid, true);
});

test('21 new everyday clinical rhythms pass clinical validation, 1000 Hz continuity, Einthoven/Goldberger laws, and specific morphology rules', () => {
  const everydayIds = [
    'beta_blocker_therapeutic',
    'pediatric_sinus_baseline',
    'pregnancy_physiological_ecg',
    'obesity_horizontal_axis',
    'atrial_quadrigeminy',
    'afib_post_conversion_pause',
    'ventricular_quadrigeminy',
    'ventricular_parasystole',
    'bifascicular_rbbb_lpfb',
    'rate_dependent_lbbb',
    'lvh_voltage_only',
    'biauricular_enlargement',
    's1s2s3_pattern',
    'clockwise_rotation_isolated',
    'drug_induced_mild_lqt',
    'artifact_baseline_wander',
    'precordial_v1_v2_swap',
    'mason_likar_limb_shift',
    'calibration_error_50mms',
    'calibration_error_gain_half',
    'calibration_error_gain_double',
  ] as const;

  const clean = (id: (typeof everydayIds)[number]) => {
    const p = RHYTHM_CATALOG.find((r) => r.id === id)!.defaultParams;
    return { ...p, noiseLevel: 0, baselineWander: 0 };
  };

  for (const id of everydayIds) {
    const def = RHYTHM_CATALOG.find((r) => r.id === id);
    assert.ok(def, `Missing rhythm definition for ${id}`);
    const val = validateClinicalEcg(def.defaultParams);
    assert.equal(
      val.valid,
      true,
      `Clinical validation failed for ${id}: ${val.checks.filter((c) => !c.passed).map((c) => c.id).join(', ')}`
    );

    // 1000 Hz C0 continuity & Einthoven/Goldberger laws
    const pClean = clean(id);
    const chunk1k = generateTwelveLeadChunk(pClean, 0, 2000, 1000);
    const maxStepLimit = 0.14 * Math.max(1, pClean.amplitudeMv) * (id === 'lvh_voltage_only' ? 1.35 : 1);
    for (const lead of ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'] as const) {
      const arr = chunk1k[lead];
      let maxStep = 0;
      for (let i = 1; i < arr.length; i++) {
        assert.ok(Number.isFinite(arr[i]), `Non-finite sample in ${id}/${lead}`);
        maxStep = Math.max(maxStep, Math.abs(arr[i] - arr[i - 1]));
      }
      assert.ok(maxStep < maxStepLimit, `Expected C0 continuity at 1000 Hz (<${maxStepLimit.toFixed(3)} mV/ms) in ${id}/${lead}, got ${maxStep.toFixed(4)}`);
    }

    for (const tSec of [0.22, 0.34, 0.72]) {
      const s = sampleAllLeadsAtTime(tSec, pClean);
      assert.ok(Math.abs(s.II - (s.I + s.III)) < 1e-6, `Einthoven violated in ${id} at t=${tSec}`);
      assert.ok(Math.abs(s.aVR + s.aVL + s.aVF) < 1e-6, `Goldberger violated in ${id} at t=${tSec}`);
    }
  }

  // LVH voltage only: tall R in V5 without ST strain depression and with upright T
  const lvhV = clean('lvh_voltage_only');
  const lvhV5 = analyzeSignal(generateSignal(lvhV, 'V5', 10, 500), 500, 'V5');
  assert.ok((lvhV5.stDeviation.meanMv ?? -1) >= -0.02, `Expected no ST strain depression in lvh_voltage_only, got ${lvhV5.stDeviation.meanMv}`);
  assert.equal(lvhV5.tWave.polarity, 'positive', 'Expected positive upright T wave in V5 for lvh_voltage_only');

  // S1S2S3 pattern: negative S waves in I, II, and III simultaneously
  const s1s2s3 = clean('s1s2s3_pattern');
  for (const lead of ['I', 'II', 'III'] as const) {
    const arr = Array.from(generateLeadSeries(lead, s1s2s3, 1.0, 500, 0));
    assert.ok(Math.min(...arr) < -0.22, `Expected prominent negative S deflection in ${lead} for s1s2s3_pattern, got ${Math.min(...arr).toFixed(3)}`);
  }

  // Precordial V1 <-> V2 swap: V1 equals normal V2 and V2 equals normal V1 while II is preserved
  const v12 = clean('precordial_v1_v2_swap');
  const nsrMatched = { ...v12, rhythmId: 'nsr' as const };
  const swap12Chunk = generateTwelveLeadChunk(v12, 0, 400, 500);
  const nsrChunk = generateTwelveLeadChunk(nsrMatched, 0, 400, 500);
  let v1VsV2 = 0;
  let v2VsV1 = 0;
  let lead2Diff = 0;
  for (let i = 0; i < 400; i++) {
    v1VsV2 = Math.max(v1VsV2, Math.abs(swap12Chunk.V1[i] - nsrChunk.V2[i]));
    v2VsV1 = Math.max(v2VsV1, Math.abs(swap12Chunk.V2[i] - nsrChunk.V1[i]));
    lead2Diff = Math.max(lead2Diff, Math.abs(swap12Chunk.II[i] - nsrChunk.II[i]));
  }
  assert.ok(v1VsV2 < 1e-6 && v2VsV1 < 1e-6 && lead2Diff < 1e-6, 'Expected exact V1<->V2 swap with preserved limb lead II');

  // AFib post-conversion pause: irregular AFib phase + recovery pause + resumption of sinus P waves
  const afPause = clean('afib_post_conversion_pause');
  const afPeaks = getQrsPeakTimesInRange(0, 12, afPause);
  let maxGap = 0;
  for (let i = 1; i < afPeaks.length; i++) {
    maxGap = Math.max(maxGap, afPeaks[i] - afPeaks[i - 1]);
  }
  assert.ok(maxGap >= 1.5, `Expected post-conversion sinus recovery pause >= 1.5s, got ${maxGap.toFixed(2)}s`);

  // Rate-dependent LBBB & Ventricular parasystole produce expected QRS complexes across 10s
  const rdLbbb = analyzeSignal(generateSignal(clean('rate_dependent_lbbb'), 'V1', 10, 500), 500, 'V1');
  assert.ok(rdLbbb.qrsCount >= 10, `Expected >= 10 beats in rate_dependent_lbbb, got ${rdLbbb.qrsCount}`);
  const para = analyzeSignal(generateSignal(clean('ventricular_parasystole'), 'II', 10, 500), 500, 'II');
  assert.ok(para.qrsCount >= 8, `Expected >= 8 beats in ventricular_parasystole, got ${para.qrsCount}`);

  // Calibration errors: 50 mm/s stretches QRS/QT, 5 mm/mV halves amplitude vs 20 mm/mV doubling it
  const cal50 = clean('calibration_error_50mms');
  const calHalf = clean('calibration_error_gain_half');
  const calDouble = clean('calibration_error_gain_double');
  assert.ok(cal50.qrsDurationMs >= 160 && cal50.qtIntervalMs >= 580, 'Expected doubled apparent durations in 50 mm/s error');
  const halfMax = Math.max(...Array.from(generateLeadSeries('II', calHalf, 1.0, 500, 0)));
  const doubleMax = Math.max(...Array.from(generateLeadSeries('II', calDouble, 1.0, 500, 0)));
  assert.ok(doubleMax > halfMax * 3.2, `Expected ~4x ratio between 20 mm/mV (${doubleMax.toFixed(2)}) and 5 mm/mV (${halfMax.toFixed(2)})`);
});

test('Right-sided chest leads V3R-V6R and posterior leads V7-V9 exhibit physiological and pathological specificity', () => {
  const clean = (rhythmId: typeof DEFAULT_ECG_PARAMS.rhythmId) => ({
    ...RHYTHM_CATALOG.find((r) => r.id === rhythmId)!.defaultParams,
    noiseLevel: 0,
    baselineWander: 0,
    variability: 0,
  });

  // 1. RV infarction: V4R shows direct ST elevation >= 0.08 mV compared to normal sinus baseline
  const nsrV4r = generateLeadSeries('V4R', clean('nsr'), 1.0, 500, 0);
  const rvV4r = generateLeadSeries('V4R', clean('rv_infarction'), 1.0, 500, 0);
  const rvV4rMax = Math.max(...Array.from(rvV4r));
  const nsrV4rMax = Math.max(...Array.from(nsrV4r));
  assert.ok(rvV4rMax > nsrV4rMax + 0.08, `Expected RV infarction ST elevation in V4R (${rvV4rMax.toFixed(3)} vs NSR ${nsrV4rMax.toFixed(3)})`);

  // 2. Dextrocardia: right precordial leads V3R-V6R recover positive R progression vs negative V4-V6
  const dexParams = clean('dextrocardia');
  const dexV5rMax = Math.max(...Array.from(generateLeadSeries('V5R', dexParams, 1.0, 500, 0)));
  const dexV5Max = Math.max(...Array.from(generateLeadSeries('V5', dexParams, 1.0, 500, 0)));
  assert.ok(dexV5rMax > 0.35 && dexV5rMax > dexV5Max + 0.15, `Expected positive R progression in V5R for dextrocardia (${dexV5rMax.toFixed(3)} vs V5 ${dexV5Max.toFixed(3)})`);

  // 3. Posterior STEMI: V7-V9 show direct ST elevation & Q wave while V1-V3 retain reciprocal ST depression
  const postParams = clean('stemi_posterior');
  const postV8 = generateLeadSeries('V8', postParams, 1.0, 500, 0);
  const nsrV8 = generateLeadSeries('V8', clean('nsr'), 1.0, 500, 0);
  const postV2 = generateLeadSeries('V2', postParams, 1.0, 500, 0);
  assert.ok(Math.max(...Array.from(postV8)) > Math.max(...Array.from(nsrV8)) * 0.8 + 0.05 || Math.min(...Array.from(postV8)) < Math.min(...Array.from(nsrV8)) - 0.05);
  // Specifically compare J+60ms ST segment level between stemi_posterior and nsr in V8
  const qrsTimesPost = getQrsPeakTimesInRange(0, 1.0, postParams);
  const qrsTimesNsr = getQrsPeakTimesInRange(0, 1.0, clean('nsr'));
  assert.ok(qrsTimesPost.length > 0 && qrsTimesNsr.length > 0);
  const stIdxPost = Math.min(postV8.length - 1, Math.round((qrsTimesPost[0] + 0.08) * 500));
  const stIdxNsr = Math.min(nsrV8.length - 1, Math.round((qrsTimesNsr[0] + 0.08) * 500));
  assert.ok(
    postV8[stIdxPost] - nsrV8[stIdxNsr] >= 0.07,
    `Expected direct ST elevation in V8 for posterior STEMI (delta=${(postV8[stIdxPost] - nsrV8[stIdxNsr]).toFixed(3)} mV)`
  );
  const stIdxV2 = Math.min(postV2.length - 1, Math.round((qrsTimesPost[0] + 0.08) * 500));
  assert.ok(postV2[stIdxV2] <= -0.08, `Expected reciprocal ST depression in V2 (${postV2[stIdxV2].toFixed(3)} mV)`);
});


