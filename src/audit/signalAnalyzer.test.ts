import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSignal } from './signalAnalyzer';
import { DEFAULT_MORPHOLOGY_CONFIG } from './morphologyConfig';

function gaussian(t: number, center: number, sigma: number, amp: number): number {
  const z = (t - center) / sigma;
  return amp * Math.exp(-0.5 * z * z);
}

/**
 * Generates a pure synthetic ECG signal (independent of WaveformEngine)
 * using explicit Gaussian P, Q, R, S, retrograde P', ST plateau, and T waves.
 */
interface SyntheticBeatSpec {
  rTimeSec: number;
  qrsScale?: number;
  qAmpMv?: number;
  rAmpMv?: number;
  sAmpMv?: number;
  qrsHalfWidthScale?: number;
  anterogradeP?: { offsetBeforeRS: number; ampMv: number; sigmaS?: number };
  retrogradePPrime?: { offsetAfterRS: number; ampMv: number; sigmaS?: number };
  stShiftMv?: number;
  tWave?: { offsetAfterRS: number; ampMv: number; sigmaS?: number };
}

function buildSyntheticSignal(
  durationSec: number,
  fs: number,
  beats: SyntheticBeatSpec[],
  baselineFn?: (t: number) => number
): Float32Array {
  const n = Math.round(durationSec * fs);
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / fs;
    let v = baselineFn ? baselineFn(t) : 0;

    for (const b of beats) {
      const dt = t - b.rTimeSec;
      if (Math.abs(dt) > 0.65) continue;

      const qrsScale = b.qrsScale ?? 1;
      const wScale = b.qrsHalfWidthScale ?? 1;

      // Anterograde P wave
      if (b.anterogradeP) {
        v += gaussian(
          t,
          b.rTimeSec - b.anterogradeP.offsetBeforeRS,
          b.anterogradeP.sigmaS ?? 0.018,
          b.anterogradeP.ampMv
        );
      }

      // Narrow/wide QRS (Q + R + S)
      v += gaussian(t, b.rTimeSec - 0.024 * wScale, 0.0055 * wScale, (b.qAmpMv ?? -0.09) * qrsScale);
      v += gaussian(t, b.rTimeSec, 0.0095 * wScale, (b.rAmpMv ?? 1.2) * qrsScale);
      v += gaussian(t, b.rTimeSec + 0.023 * wScale, 0.0065 * wScale, (b.sAmpMv ?? -0.22) * qrsScale);

      // Retrograde P' wave
      if (b.retrogradePPrime) {
        v += gaussian(
          t,
          b.rTimeSec + b.retrogradePPrime.offsetAfterRS,
          b.retrogradePPrime.sigmaS ?? 0.012,
          b.retrogradePPrime.ampMv
        );
      }

      // ST plateau centered around J + 60 ms
      if (b.stShiftMv && Math.abs(b.stShiftMv) > 1e-6) {
        const jTime = b.rTimeSec + 0.036 * wScale;
        const stCenter = jTime + 0.060;
        const stWidth = 0.048;
        if (dt > 0.025 * wScale && dt < 0.22) {
          const rise = 1 / (1 + Math.exp(-(t - (jTime + 0.008)) / 0.006));
          const fall = 1 / (1 + Math.exp((t - (stCenter + stWidth)) / 0.016));
          v += b.stShiftMv * rise * fall;
        }
      }

      // T wave
      if (b.tWave) {
        v += gaussian(
          t,
          b.rTimeSec + b.tWave.offsetAfterRS,
          b.tWave.sigmaS ?? 0.040,
          b.tWave.ampMv
        );
      }
    }

    out[i] = v;
  }

  return out;
}

test('Fase 6 - Señal sintética 1: NSR limpio mide R, QRS, RR regular, P anterógrada 1:1, ST isoeléctrico, T positiva y confianza', () => {
  const fs = 500;
  const durationSec = 10;
  // 75 lpm => RR = 800 ms, 12 latidos limpios entre t = 0.6s y t = 9.4s
  const beats: SyntheticBeatSpec[] = [];
  for (let t = 0.6; t <= 9.5; t += 0.8) {
    beats.push({
      rTimeSec: t,
      anterogradeP: { offsetBeforeRS: 0.145, ampMv: 0.15, sigmaS: 0.018 },
      tWave: { offsetAfterRS: 0.235, ampMv: 0.30, sigmaS: 0.040 },
    });
  }

  const sigII = buildSyntheticSignal(durationSec, fs, beats);
  const sigAvr = Float32Array.from(sigII, (v) => -v);

  const resII = analyzeSignal(sigII, fs, 'II');
  const resAvr = analyzeSignal(sigAvr, fs, 'aVR');

  assert.equal(resII.qrsCount, beats.length, `Esperados ${beats.length} QRS, medidos ${resII.qrsCount}`);
  assert.ok(Math.abs((resII.meanRrMs ?? 0) - 800) <= 6, `RR medio=${resII.meanRrMs}`);
  assert.ok((resII.rrCv ?? 1) < 0.015, `RR CV=${resII.rrCv}`);
  assert.equal(resII.regularityLabel, 'regular');
  assert.ok(Math.abs((resII.heartRateBpm ?? 0) - 75) <= 1, `FC=${resII.heartRateBpm}`);

  assert.ok(
    resII.meanQrsDurationMs !== null && resII.meanQrsDurationMs >= 65 && resII.meanQrsDurationMs <= 105,
    `QRS=${resII.meanQrsDurationMs} ms`
  );

  // Onda P anterógrada positiva en II y negativa en aVR, relación 1:1
  assert.equal(resII.anterogradeP.detectedCount, beats.length);
  assert.equal(resII.anterogradeP.presenceRatio, 1);
  assert.equal(resII.anterogradeP.polarity, 'positive');
  assert.ok(
    resII.anterogradeP.meanPrMs !== null &&
      resII.anterogradeP.meanPrMs >= 115 &&
      resII.anterogradeP.meanPrMs <= 185,
    `PR medio=${resII.anterogradeP.meanPrMs} ms`
  );
  assert.equal(resAvr.anterogradeP.polarity, 'negative');
  assert.equal(resII.pWaveCount, beats.length);
  assert.equal(resII.pToQrsRatio, 1);

  // Sin P' retrógrada espuria
  assert.equal(resII.retrogradePPrime.detectedCount, 0);

  // ST isoeléctrico y T positiva
  assert.ok(Math.abs(resII.stDeviation.meanMv ?? 1) < 0.025, `ST=${resII.stDeviation.meanMv} mV`);
  assert.equal(resII.tWave.polarity, 'positive');
  assert.ok(
    resII.tWave.meanAmplitudeMv !== null &&
      resII.tWave.meanAmplitudeMv >= 0.24 &&
      resII.tWave.meanAmplitudeMv <= 0.34,
    `T amp=${resII.tWave.meanAmplitudeMv} mV`
  );

  // Sin alternancia + indicadores de confianza altos
  assert.equal(resII.alternans.detected, false);
  assert.ok((resII.alternans.meanRatio ?? 0) > 0.95 && (resII.alternans.meanRatio ?? 0) < 1.05);
  assert.ok(resII.confidence.qrsDetection > 0.8);
  assert.ok(resII.confidence.anterogradeP > 0.7);
  assert.ok(resII.confidence.overall > 0.75);
});

test('Fase 6 - Señal sintética 2: TSV con P\' retrógrada a 40 ms del inicio del QRS (RP\' corto < 70 ms, oculta/terminal)', () => {
  const fs = 500;
  const durationSec = 10;
  // 180 lpm => RR = 333.33 ms. QRS inicio aprox rTime - 0.036 s, fin aprox rTime + 0.036 s (duración ~72 ms).
  // P' retrógrada centrada a 40 ms del inicio del QRS (= rTime + 0.004 s): queda dentro/terminal del QRS (< 70 ms).
  const beats: SyntheticBeatSpec[] = [];
  for (let t = 0.4; t <= 9.6; t += 1 / 3) {
    beats.push({
      rTimeSec: t,
      retrogradePPrime: { offsetAfterRS: 0.004, ampMv: -0.14, sigmaS: 0.012 },
      tWave: { offsetAfterRS: 0.165, ampMv: 0.24, sigmaS: 0.030 },
    });
  }

  const sig = buildSyntheticSignal(durationSec, fs, beats);
  const res = analyzeSignal(sig, fs, 'II');

  assert.equal(res.qrsCount, beats.length, `Esperados ${beats.length} QRS, medidos ${res.qrsCount}`);
  assert.equal(res.regularityLabel, 'regular');
  assert.ok(Math.abs((res.heartRateBpm ?? 0) - 180) <= 2, `FC=${res.heartRateBpm}`);
  assert.ok((res.meanQrsDurationMs ?? 999) < 115, `QRS=${res.meanQrsDurationMs} ms`);
  assert.ok(res.anterogradeP.presenceRatio <= 0.15, `P anterógrada espuria=${res.anterogradeP.presenceRatio}`);

  // No debe detectarse ninguna P' retrógrada visible más allá de 70 ms desde el inicio del QRS
  const retroBeyond70 = res.rPeaks.filter(
    (b) =>
      b.retrogradePPrime.present &&
      b.retrogradePPrime.rpFromQrsOnsetMs !== null &&
      b.retrogradePPrime.rpFromQrsOnsetMs > 70
  );
  assert.equal(
    retroBeyond70.length,
    0,
    `No debe haber P' > 70 ms cuando está a 40 ms; detectadas=${JSON.stringify(
      retroBeyond70.map((b) => b.retrogradePPrime.rpFromQrsOnsetMs)
    )}`
  );
});

test('Fase 6 - Señal sintética 3: TSV con P\' retrógrada a 110 ms del inicio del QRS (RP\' > 70 ms, claramente separada)', () => {
  const fs = 500;
  const durationSec = 10;
  // 180 lpm => RR = 333.33 ms. QRS inicio aprox rTime - 0.036 s (duración ~72 ms, J en rTime + 0.036 s).
  // P' retrógrada negativa colocada exactamente a 110 ms del inicio del QRS => rTime + 0.074 s (38 ms tras J).
  const beats: SyntheticBeatSpec[] = [];
  for (let t = 0.4; t <= 9.6; t += 1 / 3) {
    beats.push({
      rTimeSec: t,
      retrogradePPrime: { offsetAfterRS: 0.074, ampMv: -0.14, sigmaS: 0.011 },
      tWave: { offsetAfterRS: 0.190, ampMv: 0.25, sigmaS: 0.028 },
    });
  }

  const sig = buildSyntheticSignal(durationSec, fs, beats);
  const res = analyzeSignal(sig, fs, 'II');

  assert.equal(res.qrsCount, beats.length, `Esperados ${beats.length} QRS, medidos ${res.qrsCount}`);
  assert.equal(res.regularityLabel, 'regular');
  assert.ok(Math.abs((res.heartRateBpm ?? 0) - 180) <= 2, `FC=${res.heartRateBpm}`);
  assert.ok(res.anterogradeP.presenceRatio <= 0.15, `P anterógrada espuria=${res.anterogradeP.presenceRatio}`);

  // Debe detectar P' retrógrada negativa claramente separada del QRS y con RP' ~ 110 ms (> 70 ms)
  assert.ok(
    res.retrogradePPrime.presenceRatio >= 0.85,
    `Presencia P'=${res.retrogradePPrime.presenceRatio}`
  );
  assert.equal(res.retrogradePPrime.polarity, 'negative');
  assert.ok(
    res.retrogradePPrime.meanRpFromQrsOnsetMs !== null &&
      res.retrogradePPrime.meanRpFromQrsOnsetMs >= 95 &&
      res.retrogradePPrime.meanRpFromQrsOnsetMs <= 125,
    `Esperado RP' ~110 ms desde inicio QRS, medido=${res.retrogradePPrime.meanRpFromQrsOnsetMs} ms`
  );
  assert.ok(
    res.retrogradePPrime.meanRpFromJMs !== null && res.retrogradePPrime.meanRpFromJMs >= 20,
    `Esperado RP' separado del punto J, medido=${res.retrogradePPrime.meanRpFromJMs} ms`
  );
  assert.ok(res.confidence.retrogradePPrime > 0.65);
});

test('Fase 6 - Señal sintética 4: Fibrilación Auricular (FA) con RR irregularmente irregular y sin P organizada', () => {
  const fs = 500;
  const durationSec = 10;
  // Secuencia RR caótica (entre 370 ms y 1020 ms -> CV > 0.30)
  const rrSeqSec = [0.44, 0.86, 0.38, 0.98, 0.52, 0.84, 0.41, 0.74, 1.02, 0.46, 0.69, 0.91, 0.49];
  const beats: SyntheticBeatSpec[] = [];
  let cursor = 0.45;
  for (const rr of rrSeqSec) {
    if (cursor > durationSec - 0.4) break;
    beats.push({
      rTimeSec: cursor,
      // Sin onda P anterógrada
      tWave: { offsetAfterRS: 0.21, ampMv: 0.24, sigmaS: 0.036 },
    });
    cursor += rr;
  }

  // Ondas f auriculares continuas (~0.035 mV pico, mezcla de frecuencias no organizadas)
  const fWaves = (t: number) =>
    0.018 * Math.sin(2 * Math.PI * 5.7 * t) +
    0.014 * Math.sin(2 * Math.PI * 7.9 * t + 1.1) +
    0.009 * Math.sin(2 * Math.PI * 10.3 * t + 2.3);

  const sig = buildSyntheticSignal(durationSec, fs, beats, fWaves);
  const res = analyzeSignal(sig, fs, 'II');

  assert.equal(res.qrsCount, beats.length, `Esperados ${beats.length} QRS, medidos ${res.qrsCount}`);
  assert.equal(res.regularityLabel, 'irregular');
  assert.ok(
    (res.rrCv ?? 0) >= DEFAULT_MORPHOLOGY_CONFIG.spec.afib.minRrCv * 2,
    `Esperado CV RR alto en FA, medido=${res.rrCv}`
  );
  assert.ok(
    res.anterogradeP.presenceRatio <= DEFAULT_MORPHOLOGY_CONFIG.spec.afib.maxOrganizedPPresenceRatio,
    `Esperado sin P organizada en FA, presencia=${res.anterogradeP.presenceRatio}`
  );
});

test('Fase 6 - Señal sintética 5: Asistolia isoeléctrica (0 QRS, 0 ondas P, amplitud bajo umbral)', () => {
  const fs = 500;
  const durationSec = 10;

  // 5a. Línea plana perfecta
  const flat = new Float32Array(durationSec * fs);
  const resFlat = analyzeSignal(flat, fs, 'II');
  assert.equal(resFlat.qrsCount, 0);
  assert.equal(resFlat.rPeaks.length, 0);
  assert.equal(resFlat.heartRateBpm, 0);
  assert.equal(resFlat.pWaveCount, 0);
  assert.equal(resFlat.regularityLabel, 'none');
  assert.equal(resFlat.signalStats.peakToPeakMv, 0);

  // 5b. Asistolia con deriva respiratoria mínima y micro-ruido (< 0.03 mV)
  const drift = new Float32Array(durationSec * fs);
  for (let i = 0; i < drift.length; i++) {
    const t = i / fs;
    drift[i] = 0.012 * Math.sin(2 * Math.PI * 0.25 * t) + 0.006 * Math.sin(2 * Math.PI * 17.3 * t);
  }
  const resDrift = analyzeSignal(drift, fs, 'II');
  assert.equal(resDrift.qrsCount, 0);
  assert.equal(resDrift.pWaveCount, 0);
  assert.ok(resDrift.signalStats.peakToPeakMv < DEFAULT_MORPHOLOGY_CONFIG.spec.asystole.maxPeakToPeakMv);
});

test('Fase 6 - Señal sintética adicional: alternancia eléctrica, descenso del ST en J+60 ms, T invertida y disociación AV', () => {
  const fs = 500;
  const durationSec = 10;

  // 6a. Alternancia QRS (1.40 mV vs 0.78 mV) + descenso ST (-0.14 mV en J+60 ms) + T negativa (-0.28 mV)
  const altBeats: SyntheticBeatSpec[] = [];
  let idx = 0;
  for (let t = 0.6; t <= 9.2; t += 0.75) {
    altBeats.push({
      rTimeSec: t,
      qrsScale: idx % 2 === 0 ? 1.15 : 0.62,
      anterogradeP: { offsetBeforeRS: 0.145, ampMv: 0.13, sigmaS: 0.017 },
      stShiftMv: -0.14,
      tWave: { offsetAfterRS: 0.245, ampMv: -0.28, sigmaS: 0.038 },
    });
    idx++;
  }
  const sigAlt = buildSyntheticSignal(durationSec, fs, altBeats);
  const resAlt = analyzeSignal(sigAlt, fs, 'V4');

  assert.equal(resAlt.qrsCount, altBeats.length);
  assert.equal(resAlt.alternans.detected, true, `Alternans=${JSON.stringify(resAlt.alternans)}`);
  assert.ok((resAlt.alternans.minRatio ?? 1) < 0.65, `minRatio=${resAlt.alternans.minRatio}`);
  assert.ok(
    resAlt.stDeviation.meanMv !== null &&
      resAlt.stDeviation.meanMv <= -0.10 &&
      resAlt.stDeviation.meanMv >= -0.19,
    `Esperado descenso ST ~ -0.14 mV en J+60, medido=${resAlt.stDeviation.meanMv}`
  );
  assert.equal(resAlt.tWave.polarity, 'negative');

  // 6b. Disociación AV sintética (P regulares a 80 lpm = 750 ms, QRS lentos a 36 lpm = 1667 ms)
  const qrsTimes: number[] = [];
  for (let t = 0.8; t <= 9.3; t += 1.667) qrsTimes.push(t);
  const slowBeats: SyntheticBeatSpec[] = qrsTimes.map((t) => ({
    rTimeSec: t,
    qrsHalfWidthScale: 1.4,
    tWave: { offsetAfterRS: 0.26, ampMv: 0.26, sigmaS: 0.042 },
  }));

  const pTimes: number[] = [];
  for (let t = 0.45; t <= 9.6; t += 0.75) pTimes.push(t);

  const sigAvb3 = buildSyntheticSignal(durationSec, fs, slowBeats, (t) => {
    let pSum = 0;
    for (const pt of pTimes) {
      if (Math.abs(t - pt) < 0.12) {
        pSum += gaussian(t, pt, 0.020, 0.16);
      }
    }
    return pSum;
  });
  const resAvb3 = analyzeSignal(sigAvb3, fs, 'II');
  assert.equal(resAvb3.qrsCount, slowBeats.length);
  assert.ok(
    resAvb3.pWaveCount > resAvb3.qrsCount,
    `Esperadas más ondas P (${resAvb3.pWaveCount}) que QRS (${resAvb3.qrsCount})`
  );
  assert.ok((resAvb3.pToQrsRatio ?? 0) >= 1.5, `P:QRS=${resAvb3.pToQrsRatio}`);
});
