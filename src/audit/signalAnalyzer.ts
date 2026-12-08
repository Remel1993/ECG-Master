import { LeadName } from '../types/ecg';
import {
  DEFAULT_MORPHOLOGY_CONFIG,
  MorphologyThresholdsConfig,
} from './morphologyConfig';

export type WavePolarity = 'positive' | 'negative' | 'biphasic' | 'none';

export interface BeatPWaveMeasurement {
  present: boolean;
  polarity: WavePolarity;
  amplitudeMv: number;
  onsetTimeSec: number | null;
  peakTimeSec: number | null;
  offsetTimeSec: number | null;
  prMs: number | null;
  confidence: number;
}

export interface BeatRetrogradePPrimeMeasurement {
  present: boolean;
  polarity: WavePolarity;
  amplitudeMv: number;
  peakTimeSec: number | null;
  rpFromQrsOnsetMs: number | null;
  rpFromJMs: number | null;
  confidence: number;
}

export interface BeatTWaveMeasurement {
  present: boolean;
  polarity: WavePolarity;
  amplitudeMv: number;
  onsetTimeSec: number | null;
  peakTimeSec: number | null;
  endTimeSec: number | null;
  confidence: number;
}

export interface BeatAnalysis {
  beatIndex: number;
  rSample: number;
  rTimeSec: number;
  /** Signed peak QRS amplitude relative to beat baseline (positive for upright R, negative for QS/rS) */
  rAmplitudeMv: number;
  /** Total QRS peak-to-peak amplitude (max - min) */
  qrsPeakToPeakMv: number;
  qrsOnsetSample: number;
  qrsOnsetTimeSec: number;
  /** J-point sample */
  qrsOffsetSample: number;
  /** J-point time in seconds */
  qrsOffsetTimeSec: number;
  qrsDurationMs: number;
  baselineMv: number;
  anterogradeP: BeatPWaveMeasurement;
  retrogradePPrime: BeatRetrogradePPrimeMeasurement;
  /** ST deviation (mV) measured at J + 60 ms relative to beat baseline */
  stDeviationMv: number;
  tWave: BeatTWaveMeasurement;
  beatConfidence: number;
}

export interface ExtraDiastolicPWave {
  peakSample: number;
  peakTimeSec: number;
  polarity: WavePolarity;
  amplitudeMv: number;
  confidence: number;
}

export interface SignalConfidenceReport {
  qrsDetection: number;
  qrsDuration: number;
  rrRegularity: number;
  anterogradeP: number;
  retrogradePPrime: number;
  stDeviation: number;
  tWave: number;
  alternans: number;
  pCountVsQrs: number;
  overall: number;
}

export interface SignalAnalysisResult {
  lead: LeadName;
  fs: number;
  durationSec: number;
  signalStats: {
    peakToPeakMv: number;
    rmsMv: number;
    estimatedNoiseRmsMv: number;
    baselineWanderMv: number;
  };
  rPeaks: BeatAnalysis[];
  qrsCount: number;
  meanQrsDurationMs: number | null;
  rrIntervalsMs: number[];
  meanRrMs: number | null;
  rrCv: number | null;
  regularityLabel: 'regular' | 'irregular' | 'indeterminate' | 'none';
  heartRateBpm: number | null;
  anterogradeP: {
    detectedCount: number;
    presenceRatio: number;
    polarity: WavePolarity;
    meanAmplitudeMv: number | null;
    meanPrMs: number | null;
    prIntervalsMs: number[];
    ppIntervalsMs: number[];
    ppCv: number | null;
    confidence: number;
  };
  retrogradePPrime: {
    detectedCount: number;
    presenceRatio: number;
    polarity: WavePolarity;
    meanAmplitudeMv: number | null;
    meanRpFromQrsOnsetMs: number | null;
    meanRpFromJMs: number | null;
    confidence: number;
  };
  pWaveCount: number;
  pToQrsRatio: number | null;
  extraDiastolicPWaves: ExtraDiastolicPWave[];
  stDeviation: {
    meanMv: number | null;
    maxMv: number | null;
    minMv: number | null;
    atJPlus60Ms: boolean;
    confidence: number;
  };
  tWave: {
    polarity: WavePolarity;
    meanAmplitudeMv: number | null;
    maxAbsAmplitudeMv: number | null;
    confidence: number;
  };
  alternans: {
    consecutiveRatios: number[];
    meanRatio: number | null;
    minRatio: number | null;
    alternationIndex: number;
    detected: boolean;
    confidence: number;
  };
  atrialBaseline: {
    dominantFreqHz: number | null;
    ratePerMin: number | null;
    peakToPeakMv: number;
    negativeFraction: number;
  };
  qrsOrganizationScore: number;
  confidence: SignalConfidenceReport;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  return sum / values.length;
}

function stdDev(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  let sumSq = 0;
  for (let i = 0; i < values.length; i++) {
    const d = values[i] - avg;
    sumSq += d * d;
  }
  return Math.sqrt(sumSq / values.length);
}

/**
 * Zero-phase symmetric boxcar smoother using prefix sums (O(N), zero lag).
 */
function smoothBoxcarZeroPhase(src: Float32Array, windowSamples: number): Float32Array {
  const n = src.length;
  const w = Math.max(1, Math.floor(windowSamples));
  if (w <= 1 || n === 0) return new Float32Array(src);
  const half = Math.floor(w / 2);
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    prefix[i + 1] = prefix[i] + src[i];
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - half);
    const hi = Math.min(n - 1, i + half);
    out[i] = (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
  }
  return out;
}

function estimateHighFreqNoiseRms(raw: Float32Array, clean: Float32Array): number {
  const n = raw.length;
  if (n < 8) return 0;
  // Median absolute deviation of residual (raw - clean) avoids QRS spikes biasing noise
  const step = Math.max(1, Math.floor(n / 1500));
  const absDiffs: number[] = [];
  for (let i = 0; i < n; i += step) {
    absDiffs.push(Math.abs(raw[i] - clean[i]));
  }
  const mad = median(absDiffs);
  return mad * 1.4826;
}

function estimateSlope(arr: Float32Array, idx: number, fs: number): number {
  const prev = Math.max(0, idx - 1);
  const next = Math.min(arr.length - 1, idx + 1);
  const dt = Math.max(1e-6, (next - prev) / fs);
  return (arr[next] - arr[prev]) / dt;
}

function dominantPolarity(polarities: WavePolarity[]): WavePolarity {
  const counts: Record<WavePolarity, number> = {
    positive: 0,
    negative: 0,
    biphasic: 0,
    none: 0,
  };
  for (const p of polarities) {
    if (p !== 'none') counts[p]++;
  }
  const totalNonZero = counts.positive + counts.negative + counts.biphasic;
  if (totalNonZero === 0) return 'none';
  if (counts.biphasic >= counts.positive && counts.biphasic >= counts.negative && counts.biphasic > 0) {
    return 'biphasic';
  }
  if (counts.positive > 0 && counts.negative > 0 && Math.abs(counts.positive - counts.negative) <= 1) {
    return 'biphasic';
  }
  return counts.positive >= counts.negative ? 'positive' : 'negative';
}

function classifyDeflectionPolarity(posPeak: number, negPeak: number, threshold: number): WavePolarity {
  const hasPos = posPeak >= threshold;
  const hasNeg = Math.abs(negPeak) >= threshold;
  if (hasPos && hasNeg) {
    const ratio = Math.min(posPeak, Math.abs(negPeak)) / Math.max(posPeak, Math.abs(negPeak));
    if (ratio >= 0.45) return 'biphasic';
    return posPeak >= Math.abs(negPeak) ? 'positive' : 'negative';
  }
  if (hasPos) return 'positive';
  if (hasNeg) return 'negative';
  return 'none';
}

function pearsonCorrelation(a: Float32Array, b: Float32Array): number {
  const n = Math.min(a.length, b.length);
  if (n < 4) return 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < n; i++) {
    sumA += a[i];
    sumB += b[i];
  }
  const meanA = sumA / n;
  const meanB = sumB / n;
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  return den > 1e-9 ? num / den : 0;
}

/**
 * Pure DSP ECG waveform analyzer operating strictly on raw sample arrays (Float32Array)
 * without reading parameters, rhythm labels, or UI headers.
 */
export function analyzeSignal(
  signal: Float32Array,
  fs: number,
  lead: LeadName,
  config: MorphologyThresholdsConfig = DEFAULT_MORPHOLOGY_CONFIG
): SignalAnalysisResult {
  const n = signal.length;
  const durationSec = n / Math.max(1, fs);

  if (n < Math.max(16, Math.round(fs * 0.2))) {
    return buildEmptyAnalysis(lead, fs, durationSec, 0, 0, 0, 0);
  }

  // 1. Multi-band signal conditioning (zero-phase -> exact temporal preservation)
  // Two-pass clean signal suppresses 60 Hz AC + muscle noise while keeping P/QRS/J/T intact
  const clean60Hz = smoothBoxcarZeroPhase(signal, Math.max(3, Math.round((config.dsp.cleanLowpassMs / 1000) * fs)));
  const cleanWave = smoothBoxcarZeroPhase(clean60Hz, Math.max(3, Math.round(0.010 * fs)));
  const qrsSmooth = smoothBoxcarZeroPhase(signal, Math.max(1, Math.round((config.dsp.qrsLowpassWindowMs / 1000) * fs)));
  const slowHpRef = smoothBoxcarZeroPhase(signal, Math.max(5, Math.round((config.dsp.qrsHighpassWindowMs / 1000) * fs)));
  const wanderCurve = smoothBoxcarZeroPhase(cleanWave, Math.max(15, Math.round((config.dsp.baselineWanderWindowMs / 1000) * fs)));

  // Global stats
  let minClean = Infinity;
  let maxClean = -Infinity;
  let sumSq = 0;
  let minWander = Infinity;
  let maxWander = -Infinity;
  for (let i = 0; i < n; i++) {
    const c = cleanWave[i];
    if (c < minClean) minClean = c;
    if (c > maxClean) maxClean = c;
    sumSq += c * c;
    const w = wanderCurve[i];
    if (w < minWander) minWander = w;
    if (w > maxWander) maxWander = w;
  }
  const peakToPeakMv = Number.isFinite(maxClean - minClean) ? maxClean - minClean : 0;
  const rmsMv = Math.sqrt(sumSq / n);
  const estimatedNoiseRmsMv = estimateHighFreqNoiseRms(signal, cleanWave);
  const baselineWanderMv = Number.isFinite(maxWander - minWander) ? maxWander - minWander : 0;

  // Check asystole / flatline
  if (peakToPeakMv < config.qrs.asystoleMaxPeakToPeakMv) {
    return buildEmptyAnalysis(
      lead,
      fs,
      durationSec,
      peakToPeakMv,
      rmsMv,
      estimatedNoiseRmsMv,
      baselineWanderMv
    );
  }

  // 2. QRS Bandpass Energy Envelope (polarity-agnostic: detects upright R and inverted QS/rS)
  const qrsBand = new Float32Array(n);
  const qrsEnergy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const bp = qrsSmooth[i] - slowHpRef[i];
    qrsBand[i] = bp;
    qrsEnergy[i] = Math.abs(bp);
  }
  const mwi = smoothBoxcarZeroPhase(qrsEnergy, Math.max(5, Math.round((config.dsp.mwiWindowMs / 1000) * fs)));

  // Reference 96th percentile of MWI (avoid single artifact spike dominating)
  const sampleStride = Math.max(1, Math.floor(n / 1200));
  const mwiSamples: number[] = [];
  for (let i = 0; i < n; i += sampleStride) {
    mwiSamples.push(mwi[i]);
  }
  mwiSamples.sort((a, b) => a - b);
  const refMwi = mwiSamples[Math.min(mwiSamples.length - 1, Math.floor(mwiSamples.length * 0.96))] ?? 0;
  const p25Mwi = mwiSamples[Math.floor(mwiSamples.length * 0.25)] ?? 0;
  const mwiThreshold = Math.max(refMwi * config.qrs.minMwiRatioOfRef, p25Mwi * 2.1, 0.004);

  // Peak picking with refractory distance
  const refractorySamples = Math.max(1, Math.round((config.qrs.refractoryMs / 1000) * fs));
  const mwiPeakIndices: number[] = [];
  let lastAccepted = -refractorySamples;

  for (let i = 2; i < n - 2; i++) {
    const val = mwi[i];
    if (val < mwiThreshold) continue;
    if (val >= mwi[i - 1] && val >= mwi[i + 1] && val >= mwi[i - 2] && val >= mwi[i + 2]) {
      if (i - lastAccepted >= refractorySamples) {
        mwiPeakIndices.push(i);
        lastAccepted = i;
      } else if (mwiPeakIndices.length > 0 && val > mwi[mwiPeakIndices[mwiPeakIndices.length - 1]]) {
        mwiPeakIndices[mwiPeakIndices.length - 1] = i;
        lastAccepted = i;
      }
    }
  }

  // Filter weak candidates & assess QRS organization (to reject chaotic VFib undulations)
  const searchHalfSamples = Math.round(0.065 * fs);
  const prelimBeats: Array<{ rSample: number; qrsPtp: number; rSignedAmp: number; baseMv: number }> = [];

  for (const mwiIdx of mwiPeakIndices) {
    const lo = Math.max(0, mwiIdx - searchHalfSamples);
    const hi = Math.min(n - 1, mwiIdx + searchHalfSamples);

    // Anchor R/QS peak using bandpass |qrsBand| so ST-elevation domes never hijack dominantIdx
    let bpMaxAbs = -1;
    let dominantIdx = mwiIdx;
    for (let k = lo; k <= hi; k++) {
      const abp = Math.abs(qrsBand[k]);
      if (abp > bpMaxAbs) {
        bpMaxAbs = abp;
        dominantIdx = k;
      }
    }

    // Refine local quiet baseline using the flattest 20 ms sub-window in [dominantIdx - 115ms .. dominantIdx - 28ms]
    // (immune to previous beat T-wave at 188 bpm and anterograde P wave)
    const winSearchLo = Math.max(0, dominantIdx - Math.round(0.115 * fs));
    const winSearchHi = Math.max(winSearchLo + 4, dominantIdx - Math.round(0.028 * fs));
    const subWinLen = Math.max(4, Math.round(0.020 * fs));
    let baseMv = wanderCurve[dominantIdx];
    let bestFlatRange = Infinity;
    for (let wStart = winSearchLo; wStart + subWinLen <= winSearchHi; wStart += 2) {
      let sMin = Infinity;
      let sMax = -Infinity;
      for (let k = wStart; k < wStart + subWinLen; k++) {
        const v = cleanWave[k];
        if (v < sMin) sMin = v;
        if (v > sMax) sMax = v;
      }
      const range = sMax - sMin;
      if (range < bestFlatRange) {
        bestFlatRange = range;
        const subVals: number[] = [];
        for (let k = wStart; k < wStart + subWinLen; k++) subVals.push(cleanWave[k]);
        baseMv = median(subVals);
      }
    }

    let maxPos = -Infinity;
    let minNeg = Infinity;
    const ampLo = Math.max(0, dominantIdx - searchHalfSamples);
    const ampHi = Math.min(n - 1, dominantIdx + searchHalfSamples);
    for (let k = ampLo; k <= ampHi; k++) {
      const v = qrsSmooth[k] - baseMv;
      if (v > maxPos) maxPos = v;
      if (v < minNeg) minNeg = v;
    }

    const qrsPtp = maxPos - minNeg;
    const rSignedAmp = qrsSmooth[dominantIdx] - baseMv;
    let peakLocalSlope = 0;
    for (let k = Math.max(1, ampLo); k <= Math.min(n - 2, ampHi); k++) {
      peakLocalSlope = Math.max(peakLocalSlope, Math.abs(estimateSlope(cleanWave, k, fs)));
    }

    if (qrsPtp >= Math.max(config.qrs.minQrsAmplitudeMv, estimatedNoiseRmsMv * 4.5)) {
      // Avoid near-duplicate R peaks if MWI had a double hump
      const prev = prelimBeats[prelimBeats.length - 1];
      if (prev && dominantIdx - prev.rSample < refractorySamples) {
        if (qrsPtp > prev.qrsPtp) {
          prelimBeats[prelimBeats.length - 1] = {
            rSample: dominantIdx,
            qrsPtp,
            rSignedAmp,
            baseMv,
            peakSlope: peakLocalSlope,
          } as typeof prelimBeats[number] & { peakSlope?: number };
        }
      } else {
        prelimBeats.push({
          rSample: dominantIdx,
          qrsPtp,
          rSignedAmp,
          baseMv,
          peakSlope: peakLocalSlope,
        } as typeof prelimBeats[number] & { peakSlope?: number });
      }
    }
  }

  // Filter out broad low-slope T-wave candidates when sharp QRS complexes exist
  if (prelimBeats.length >= 3) {
    const slopes = prelimBeats
      .map((b) => (b as typeof b & { peakSlope?: number }).peakSlope ?? 0)
      .filter((s) => s > 0);
    const medSlope = slopes.length > 0 ? median(slopes) : 0;
    if (medSlope > 0) {
      for (let idx = prelimBeats.length - 1; idx >= 0; idx--) {
        const ps = (prelimBeats[idx] as typeof prelimBeats[number] & { peakSlope?: number }).peakSlope ?? medSlope;
        if (ps < medSlope * 0.42) {
          prelimBeats.splice(idx, 1);
        }
      }
    }
  }

  // QRS Organization Score: impulsive sharpness + template correlation + non-chaotic interbeat ratio
  const templateHalf = Math.round(0.060 * fs);
  const correlations: number[] = [];
  if (prelimBeats.length >= 2) {
    for (let b = 1; b < prelimBeats.length; b++) {
      const a0 = prelimBeats[b - 1].rSample;
      const a1 = prelimBeats[b].rSample;
      if (
        a0 - templateHalf >= 0 &&
        a0 + templateHalf < n &&
        a1 - templateHalf >= 0 &&
        a1 + templateHalf < n
      ) {
        const sA = qrsBand.subarray(a0 - templateHalf, a0 + templateHalf + 1);
        const sB = qrsBand.subarray(a1 - templateHalf, a1 + templateHalf + 1);
        correlations.push(pearsonCorrelation(sA, sB));
      }
    }
  }

  const meanTemplateCorr = correlations.length > 0 ? mean(correlations) : 0.7;
  const maxQrsBandPeak = prelimBeats.length > 0 ? mean(prelimBeats.map((b) => b.qrsPtp)) : 0;
  // Energy concentration: MWI 95th pct vs 35th pct (sinusoidal/chaotic VFib stays elevated continuously)
  const mwiP35 = mwiSamples[Math.floor(mwiSamples.length * 0.35)] ?? 0;
  const mwiP95 = mwiSamples[Math.floor(mwiSamples.length * 0.95)] ?? 0;
  const mwiBurstContrast = mwiP95 > 1e-6 ? clamp01(1 - mwiP35 / (mwiP95 * 0.55)) : 0;

  // Check if beat-to-beat amplitudes & intervals are chaotic AND templates uncorrelated AND high continuous baseline energy
  const prelimRr = prelimBeats.slice(1).map((b, idx) => ((b.rSample - prelimBeats[idx].rSample) / fs) * 1000);
  const prelimRrMean = prelimRr.length > 0 ? mean(prelimRr) : 0;
  const prelimRrCv = prelimRr.length >= 2 && prelimRrMean > 0 ? stdDev(prelimRr, prelimRrMean) / prelimRrMean : 0;

  const qrsOrganizationScore = clamp01(
    0.45 * clamp01((meanTemplateCorr + 0.2) / 1.1) +
      0.35 * mwiBurstContrast +
      0.20 * (prelimRrCv < 0.35 ? 1 : 0.4)
  );

  // Scan baseline atrial dominant frequency (4–6 Hz sawtooth F-waves in flutter)
  const atrialBaseline = measureAtrialBaselineActivity(
    cleanWave,
    wanderCurve,
    prelimBeats,
    fs,
    config
  );

  // Reject unorganized chaotic undulations (VFib)
  if (
    prelimBeats.length === 0 ||
    (qrsOrganizationScore < config.qrs.minOrganizationScore && mwiBurstContrast < 0.42 && meanTemplateCorr < 0.50)
  ) {
    return buildChaoticAnalysis(
      lead,
      fs,
      durationSec,
      peakToPeakMv,
      rmsMv,
      estimatedNoiseRmsMv,
      baselineWanderMv,
      atrialBaseline,
      qrsOrganizationScore,
      maxQrsBandPeak
    );
  }

  // 3. Per-beat delineation: QRS onset/offset (J), Beat baseline, T wave, P wave, P' wave, ST (J+60 ms)
  const rPeaks: BeatAnalysis[] = [];
  const onsetSearchBack = Math.round((config.qrs.searchOnsetBackMs / 1000) * fs);
  const offsetSearchFwd = Math.round((config.qrs.searchOffsetForwardMs / 1000) * fs);
  const sustainFlatSamples = Math.max(2, Math.round((config.qrs.sustainFlatMs / 1000) * fs));

  const lookAheadOnsetSamples = Math.max(3, Math.round(0.014 * fs));
  const lookAheadOffsetSamples = Math.max(3, Math.round(0.012 * fs));
  const elbowLookAheadSamples = Math.max(4, Math.round(0.022 * fs));

  // First pass: find QRS onset & offset for every beat so adjacent beat boundaries are known
  const beatGeom = prelimBeats.map((pb) => {
    const r = pb.rSample;

    // Max absolute slope on cleanWave in QRS core (±55 ms around peak)
    let maxSlope = 0;
    for (let k = Math.max(1, r - Math.round(0.055 * fs)); k <= Math.min(n - 2, r + Math.round(0.055 * fs)); k++) {
      maxSlope = Math.max(maxSlope, Math.abs(estimateSlope(cleanWave, k, fs)));
    }
    const slopeStop = Math.max(0.25, maxSlope * config.qrs.slopeStopRatio);
    const futureSlopeCeil = Math.max(0.45, maxSlope * 0.14);
    const ampNearBase = Math.min(0.06, Math.max(0.032, pb.qrsPtp * config.qrs.ampReturnRatio));

    // Walk backward from r - 15 ms to QRS onset, skipping any Q-wave peak via 14 ms look-ahead
    const startBackIdx = Math.max(0, r - Math.round(0.015 * fs));
    const minOnsetIdx = Math.max(0, r - onsetSearchBack);
    let onset = Math.max(minOnsetIdx, r - Math.round(0.044 * fs));
    let flatRun = 0;
    for (let k = startBackIdx; k >= minOnsetIdx; k--) {
      const sl = Math.abs(estimateSlope(cleanWave, k, fs));
      const amp = Math.abs(cleanWave[k] - pb.baseMv);
      if (sl <= slopeStop && amp <= ampNearBase) {
        let qWaveAhead = false;
        const laLo = Math.max(minOnsetIdx, k - lookAheadOnsetSamples);
        for (let j = k - 1; j >= laLo; j--) {
          if (Math.abs(estimateSlope(cleanWave, j, fs)) > futureSlopeCeil) {
            qWaveAhead = true;
            break;
          }
        }
        if (!qWaveAhead) {
          flatRun++;
          if (flatRun >= sustainFlatSamples) {
            onset = Math.min(startBackIdx, k + sustainFlatSamples - 1);
            break;
          }
        } else {
          flatRun = 0;
        }
      } else {
        flatRun = 0;
      }
      if (k === minOnsetIdx) onset = minOnsetIdx;
    }

    // Walk forward from r + 18 ms to J-point:
    // 1) Normal baseline return: slope <= slopeStop with 12 ms lookahead past S-wave
    // 2) ST-elevation/depression elbow (STEMI): terminal QRS slope bends down <= 40% of peak terminal slope with no steep rebound
    const startFwdIdx = Math.min(n - 1, r + Math.round(0.018 * fs));
    const maxOffsetIdx = Math.min(n - 1, r + offsetSearchFwd);
    let offset = Math.min(maxOffsetIdx, r + Math.round(0.050 * fs));
    flatRun = 0;
    let peakTermSlope = 0;
    for (let k = startFwdIdx; k <= maxOffsetIdx; k++) {
      const slSigned = estimateSlope(cleanWave, k, fs);
      const sl = Math.abs(slSigned);
      peakTermSlope = Math.max(peakTermSlope, sl);
      const amp = Math.abs(cleanWave[k] - pb.baseMv);
      const isBaselineFlat = sl <= slopeStop * 1.4 && amp <= ampNearBase;
      const isStTakeoffElbow =
        k >= r + Math.round(0.032 * fs) &&
        amp > ampNearBase * 2.2 &&
        peakTermSlope > slopeStop * 3 &&
        sl <= Math.max(slopeStop * 2.5, peakTermSlope * 0.42);

      if (isBaselineFlat) {
        let qrsLimbAhead = false;
        const laHi = Math.min(n - 2, k + lookAheadOffsetSamples);
        for (let j = k + 1; j <= laHi; j++) {
          if (Math.abs(estimateSlope(cleanWave, j, fs)) > futureSlopeCeil) {
            qrsLimbAhead = true;
            break;
          }
        }
        if (!qrsLimbAhead) {
          flatRun++;
          if (flatRun >= Math.max(2, Math.floor(sustainFlatSamples * 0.67))) {
            offset = Math.max(startFwdIdx, k - flatRun + 1);
            break;
          }
        } else {
          flatRun = 0;
        }
      } else if (isStTakeoffElbow) {
        let steepRebound = false;
        const laHi = Math.min(n - 2, k + elbowLookAheadSamples);
        for (let j = k + 1; j <= laHi; j++) {
          const fSl = Math.abs(estimateSlope(cleanWave, j, fs));
          if (fSl > Math.max(futureSlopeCeil, sl * 1.18 + 1.5)) {
            steepRebound = true;
            break;
          }
        }
        if (!steepRebound) {
          offset = k;
          break;
        }
        flatRun = 0;
      } else {
        flatRun = 0;
      }
      if (k === maxOffsetIdx) offset = maxOffsetIdx;
    }

    // Refine local beat baseline right before QRS onset or TP segment
    const preOnsetLo = Math.max(0, onset - Math.round(0.022 * fs));
    const preOnsetHi = Math.max(preOnsetLo + 1, onset - Math.round(0.004 * fs));
    const preSamples: number[] = [];
    for (let k = preOnsetLo; k <= preOnsetHi; k++) preSamples.push(cleanWave[k]);
    const refinedBaseMv = preSamples.length >= 2 ? median(preSamples) : pb.baseMv;

    return {
      ...pb,
      onset,
      offset,
      refinedBaseMv,
    };
  });

  // Second pass: per-beat T wave, ST (J+60 ms), anterograde P wave, retrograde P' wave
  const occupiedIntervals: Array<{ start: number; end: number }> = [];

  for (let i = 0; i < beatGeom.length; i++) {
    const g = beatGeom[i];
    const prevG = i > 0 ? beatGeom[i - 1] : null;
    const nextG = i + 1 < beatGeom.length ? beatGeom[i + 1] : null;
    const qrsDurationMs = round1(((g.offset - g.onset) / fs) * 1000);

    // Next QRS safe ceiling
    const nextBeatCeiling = nextG ? nextG.onset - Math.round(0.03 * fs) : n - 1;

    // 3a. T-wave measurement (needed first so T onset bounds the retrograde P' window!)
    const tSearchStart = Math.min(
      nextBeatCeiling,
      g.offset + Math.round((config.repolarization.tSearchAfterJMs / 1000) * fs)
    );
    const tSearchEnd = Math.min(
      nextBeatCeiling,
      g.onset + Math.round((config.repolarization.tSearchMaxAfterQrsOnsetMs / 1000) * fs)
    );

    let tPeakIdx: number | null = null;
    let tPeakAmp = 0;
    let tPosMax = 0;
    let tNegMin = 0;

    if (tSearchEnd > tSearchStart + 4) {
      for (let k = tSearchStart; k <= tSearchEnd; k++) {
        const v = cleanWave[k] - g.refinedBaseMv;
        if (v > tPosMax) tPosMax = v;
        if (v < tNegMin) tNegMin = v;
        if (Math.abs(v) > Math.abs(tPeakAmp)) {
          tPeakAmp = v;
          tPeakIdx = k;
        }
      }
    }

    const tAmpThreshold = Math.max(
      config.repolarization.tMinAmplitudeMv,
      g.qrsPtp * config.repolarization.tMinPercentOfQrs,
      estimatedNoiseRmsMv * 2.2
    );
    const tPolarity = classifyDeflectionPolarity(tPosMax, tNegMin, tAmpThreshold);
    const tPresent = tPolarity !== 'none' && tPeakIdx !== null;

    let tOnsetIdx: number | null = null;
    let tEndIdx: number | null = null;
    if (tPresent && tPeakIdx !== null) {
      // Walk backward from T peak to find T onset (valley or 18% of T amplitude or inflection)
      const tStopAmp = Math.max(0.025, Math.abs(tPeakAmp) * 0.18);
      const tSign = Math.sign(tPeakAmp) || 1;
      tOnsetIdx = Math.max(g.offset + 2, tPeakIdx - Math.round(0.11 * fs));
      for (let k = tPeakIdx - 1; k >= g.offset + 2; k--) {
        const v = cleanWave[k] - g.refinedBaseMv;
        const sl = estimateSlope(cleanWave, k, fs) * tSign;
        if (Math.abs(v) <= tStopAmp || v * tSign < -0.02 || (k < tPeakIdx - Math.round(0.03 * fs) && sl <= 0)) {
          tOnsetIdx = k;
          break;
        }
      }

      // Walk forward from T peak to T end
      tEndIdx = Math.min(nextBeatCeiling, tPeakIdx + Math.round(0.13 * fs));
      for (let k = tPeakIdx + 1; k <= Math.min(nextBeatCeiling, tPeakIdx + Math.round(0.22 * fs)); k++) {
        const v = cleanWave[k] - g.refinedBaseMv;
        if (Math.abs(v) <= tStopAmp || v * tSign < -0.02) {
          tEndIdx = k;
          break;
        }
      }
    }

    const tConfidence = tPresent
      ? clamp01((Math.abs(tPeakAmp) / Math.max(tAmpThreshold, 0.01)) * 0.45)
      : 0.55;

    // Track occupied ventricular+repolarization region so diastolic P-wave scan ignores QRS/T
    occupiedIntervals.push({
      start: Math.max(0, g.onset - Math.round(0.015 * fs)),
      end: tEndIdx ? Math.min(n - 1, tEndIdx + Math.round(0.015 * fs)) : Math.min(n - 1, g.offset + Math.round(0.28 * fs)),
    });

    // 3b. ST Deviation at exact J + 60 ms
    const jPlus60Sample = Math.min(
      nextBeatCeiling,
      g.offset + Math.round((config.repolarization.stPointAfterJMs / 1000) * fs)
    );
    const stHalf = Math.max(1, Math.round((config.repolarization.stHalfWindowMs / 1000) * fs));
    let stSum = 0;
    let stCount = 0;
    for (let k = Math.max(0, jPlus60Sample - stHalf); k <= Math.min(n - 1, jPlus60Sample + stHalf); k++) {
      stSum += cleanWave[k] - g.refinedBaseMv;
      stCount++;
    }
    const stDeviationMv = stCount > 0 ? round3(stSum / stCount) : 0;

    // 3c. Retrograde P' wave in window between J-point and T-wave onset
    const pPrimeStart = Math.max(
      g.onset + Math.round(0.055 * fs),
      g.offset + Math.round((config.pPrime.searchStartAfterJMs / 1000) * fs)
    );
    const pPrimeEnd = tOnsetIdx
      ? Math.max(pPrimeStart + 3, Math.min(tOnsetIdx - Math.round(0.005 * fs), g.onset + Math.round((config.pPrime.searchMaxAfterQrsOnsetMs / 1000) * fs)))
      : Math.min(nextBeatCeiling, g.onset + Math.round((config.pPrime.searchMaxAfterQrsOnsetMs / 1000) * fs));

    const retroResult = detectRetrogradePPrimeInWindow(
      cleanWave,
      pPrimeStart,
      pPrimeEnd,
      g.onset,
      g.offset,
      g.qrsPtp,
      estimatedNoiseRmsMv,
      fs,
      config
    );

    // 3d. Anterograde P wave in window before QRS onset (bounded by previous T-end)
    const prevSafeFloor =
      i > 0
        ? Math.max(
            beatGeom[i - 1].offset + Math.round(0.08 * fs),
            rPeaks[i - 1]?.tWave.endTimeSec !== null && rPeaks[i - 1]?.tWave.endTimeSec !== undefined
              ? Math.round((rPeaks[i - 1].tWave.endTimeSec as number) * fs) + Math.round(0.015 * fs)
              : beatGeom[i - 1].offset + Math.round(0.18 * fs)
          )
        : 0;
    const pWinStart = Math.max(
      prevSafeFloor,
      g.onset - Math.round((config.pWave.searchStartBeforeQrsOnsetMs / 1000) * fs)
    );
    const pWinEnd = Math.max(
      pWinStart + 1,
      g.onset - Math.round((config.pWave.searchEndBeforeQrsOnsetMs / 1000) * fs)
    );

    const antPResult = detectAnterogradePInWindow(
      cleanWave,
      pWinStart,
      pWinEnd,
      g.onset,
      g.refinedBaseMv,
      g.qrsPtp,
      estimatedNoiseRmsMv,
      fs,
      config
    );

    if (antPResult.present && antPResult.onsetTimeSec !== null && antPResult.offsetTimeSec !== null) {
      occupiedIntervals.push({
        start: Math.max(0, Math.round(antPResult.onsetTimeSec * fs) - 2),
        end: Math.min(n - 1, Math.round(antPResult.offsetTimeSec * fs) + 2),
      });
    }

    const beatConf = clamp01(
      0.5 * qrsOrganizationScore +
        0.3 * clamp01(g.qrsPtp / Math.max(estimatedNoiseRmsMv * 8, 0.25)) +
        0.2 * (prevG || nextG ? 1 : 0.7)
    );

    rPeaks.push({
      beatIndex: i,
      rSample: g.rSample,
      rTimeSec: round3(g.rSample / fs),
      rAmplitudeMv: round3(g.rSignedAmp),
      qrsPeakToPeakMv: round3(g.qrsPtp),
      qrsOnsetSample: g.onset,
      qrsOnsetTimeSec: round3(g.onset / fs),
      qrsOffsetSample: g.offset,
      qrsOffsetTimeSec: round3(g.offset / fs),
      qrsDurationMs,
      baselineMv: round3(g.refinedBaseMv),
      anterogradeP: antPResult,
      retrogradePPrime: retroResult,
      stDeviationMv,
      tWave: {
        present: tPresent,
        polarity: tPolarity,
        amplitudeMv: round3(tPeakAmp),
        onsetTimeSec: tOnsetIdx !== null ? round3(tOnsetIdx / fs) : null,
        peakTimeSec: tPeakIdx !== null ? round3(tPeakIdx / fs) : null,
        endTimeSec: tEndIdx !== null ? round3(tEndIdx / fs) : null,
        confidence: round3(tConfidence),
      },
      beatConfidence: round3(beatConf),
    });
  }

  // 4. Scan remaining diastoles for extra blocked/dissociated P waves (AVB2 / AVB3 / VT dissociation)
  const typicalQrsPtp = mean(rPeaks.map((b) => b.qrsPeakToPeakMv));
  const extraDiastolicPWaves = scanExtraDiastolicPWaves(
    cleanWave,
    wanderCurve,
    occupiedIntervals,
    typicalQrsPtp,
    estimatedNoiseRmsMv,
    fs,
    config
  );

  // Merge all detected P waves chronologically for PP-interval & P-vs-QRS counting
  const allPWaveEvents: Array<{ timeSec: number; polarity: WavePolarity; amplitudeMv: number; confidence: number }> = [];
  for (const b of rPeaks) {
    if (b.anterogradeP.present && b.anterogradeP.peakTimeSec !== null) {
      allPWaveEvents.push({
        timeSec: b.anterogradeP.peakTimeSec,
        polarity: b.anterogradeP.polarity,
        amplitudeMv: b.anterogradeP.amplitudeMv,
        confidence: b.anterogradeP.confidence,
      });
    }
  }
  for (const ep of extraDiastolicPWaves) {
    allPWaveEvents.push({
      timeSec: ep.peakTimeSec,
      polarity: ep.polarity,
      amplitudeMv: ep.amplitudeMv,
      confidence: ep.confidence,
    });
  }
  allPWaveEvents.sort((a, b) => a.timeSec - b.timeSec);

  // Deduplicate P events closer than 180 ms
  const dedupedP: typeof allPWaveEvents = [];
  for (const ev of allPWaveEvents) {
    const last = dedupedP[dedupedP.length - 1];
    if (!last || ev.timeSec - last.timeSec >= 0.18) {
      dedupedP.push(ev);
    } else if (Math.abs(ev.amplitudeMv) > Math.abs(last.amplitudeMv)) {
      dedupedP[dedupedP.length - 1] = ev;
    }
  }

  const ppIntervalsMs: number[] = [];
  for (let i = 1; i < dedupedP.length; i++) {
    ppIntervalsMs.push(round1((dedupedP[i].timeSec - dedupedP[i - 1].timeSec) * 1000));
  }
  const ppMean = ppIntervalsMs.length > 0 ? mean(ppIntervalsMs) : 0;
  const ppCv =
    ppIntervalsMs.length >= 2 && ppMean > 0
      ? round3(stdDev(ppIntervalsMs, ppMean) / ppMean)
      : null;

  // 5. RR & Heart Rate metrics
  const rrIntervalsMs: number[] = [];
  for (let i = 1; i < rPeaks.length; i++) {
    rrIntervalsMs.push(round1((rPeaks[i].rTimeSec - rPeaks[i - 1].rTimeSec) * 1000));
  }
  const meanRrMs = rrIntervalsMs.length > 0 ? round1(mean(rrIntervalsMs)) : null;
  const rrCv =
    rrIntervalsMs.length >= 2 && meanRrMs && meanRrMs > 0
      ? round3(stdDev(rrIntervalsMs, meanRrMs) / meanRrMs)
      : null;
  const regularityLabel: SignalAnalysisResult['regularityLabel'] =
    rrCv === null
      ? 'indeterminate'
      : rrCv <= config.rhythm.regularMaxRrCv
      ? 'regular'
      : 'irregular';
  const heartRateBpm = meanRrMs && meanRrMs > 0 ? Math.round(60000 / meanRrMs) : null;
  const meanQrsDurationMs = rPeaks.length > 0 ? round1(mean(rPeaks.map((b) => b.qrsDurationMs))) : null;

  // 6. Electrical Alternans (beat-to-beat QRS peak-to-peak ratios + alternating sign check)
  const consecutiveRatios: number[] = [];
  let signFlips = 0;
  let validFlipPairs = 0;
  for (let i = 1; i < rPeaks.length; i++) {
    const prevAmp = Math.max(0.05, rPeaks[i - 1].qrsPeakToPeakMv);
    const currAmp = rPeaks[i].qrsPeakToPeakMv;
    consecutiveRatios.push(round3(currAmp / prevAmp));
    if (i >= 2) {
      const d1 = rPeaks[i - 1].qrsPeakToPeakMv - rPeaks[i - 2].qrsPeakToPeakMv;
      const d2 = currAmp - rPeaks[i - 1].qrsPeakToPeakMv;
      const minSwing = Math.min(Math.abs(d1), Math.abs(d2)) / Math.max(0.05, typicalQrsPtp);
      if (minSwing >= config.rhythm.alternansMinDeltaRatio * 0.5) {
        validFlipPairs++;
        if (d1 * d2 < 0) signFlips++;
      }
    }
  }
  const minRatio =
    consecutiveRatios.length > 0
      ? round3(Math.min(...consecutiveRatios.map((r) => (r > 1 ? 1 / r : r))))
      : null;
  const meanRatio = consecutiveRatios.length > 0 ? round3(mean(consecutiveRatios)) : null;
  const maxSwingRatio =
    consecutiveRatios.length > 0
      ? Math.max(...consecutiveRatios.map((r) => Math.abs(1 - (r > 1 ? 1 / r : r))))
      : 0;
  const flipConsistency = validFlipPairs > 0 ? signFlips / validFlipPairs : 0;
  const alternationIndex = round3(maxSwingRatio * flipConsistency);
  const alternansDetected =
    rPeaks.length >= 4 &&
    maxSwingRatio >= config.rhythm.alternansMinDeltaRatio &&
    flipConsistency >= config.rhythm.alternansMinSignFlipRatio;

  // 7. Aggregate P, P', ST, T, and per-measurement confidences
  const antPBeats = rPeaks.filter((b) => b.anterogradeP.present);
  const retroPBeats = rPeaks.filter((b) => b.retrogradePPrime.present);
  const prIntervals = antPBeats
    .map((b) => b.anterogradeP.prMs)
    .filter((v): v is number => v !== null);
  const rpOnsets = retroPBeats
    .map((b) => b.retrogradePPrime.rpFromQrsOnsetMs)
    .filter((v): v is number => v !== null);
  const rpJs = retroPBeats
    .map((b) => b.retrogradePPrime.rpFromJMs)
    .filter((v): v is number => v !== null);

  const stVals = rPeaks.map((b) => b.stDeviationMv);
  const tPresentBeats = rPeaks.filter((b) => b.tWave.present);

  const pWaveCount = dedupedP.length;
  const qrsCount = rPeaks.length;
  const pToQrsRatio = qrsCount > 0 ? round3(pWaveCount / qrsCount) : null;

  const antPConf =
    antPBeats.length > 0
      ? round3(mean(antPBeats.map((b) => b.anterogradeP.confidence)))
      : round3(clamp01(0.78 - estimatedNoiseRmsMv * 4));
  const retroPConf =
    retroPBeats.length > 0
      ? round3(mean(retroPBeats.map((b) => b.retrogradePPrime.confidence)))
      : round3(clamp01(0.75 - estimatedNoiseRmsMv * 4));
  const tConf =
    tPresentBeats.length > 0
      ? round3(mean(tPresentBeats.map((b) => b.tWave.confidence)))
      : 0.55;
  const stConf = round3(
    clamp01(
      (meanRrMs !== null && meanRrMs < 350 ? 0.65 : 0.92) -
        estimatedNoiseRmsMv * 3.5 -
        Math.min(0.25, baselineWanderMv * 0.4)
    )
  );
  const qrsDetConf = round3(clamp01(qrsOrganizationScore * (qrsCount >= 3 ? 1 : 0.75)));
  const qrsDurConf = round3(clamp01(0.92 - estimatedNoiseRmsMv * 3));
  const rrConf = round3(rrIntervalsMs.length >= 3 ? 0.96 : rrIntervalsMs.length >= 1 ? 0.68 : 0.2);
  const altConf = round3(rPeaks.length >= 4 ? 0.9 - estimatedNoiseRmsMv * 2 : 0.4);
  const pVsQrsConf = round3(clamp01(0.45 * qrsDetConf + 0.55 * antPConf));
  const overallConf = round3(
    mean([qrsDetConf, qrsDurConf, rrConf, antPConf, retroPConf, stConf, tConf, altConf, pVsQrsConf])
  );

  return {
    lead,
    fs,
    durationSec: round3(durationSec),
    signalStats: {
      peakToPeakMv: round3(peakToPeakMv),
      rmsMv: round3(rmsMv),
      estimatedNoiseRmsMv: round3(estimatedNoiseRmsMv),
      baselineWanderMv: round3(baselineWanderMv),
    },
    rPeaks,
    qrsCount,
    meanQrsDurationMs,
    rrIntervalsMs,
    meanRrMs,
    rrCv,
    regularityLabel,
    heartRateBpm,
    anterogradeP: {
      detectedCount: antPBeats.length,
      presenceRatio: qrsCount > 0 ? round3(antPBeats.length / qrsCount) : 0,
      polarity: dominantPolarity(antPBeats.map((b) => b.anterogradeP.polarity)),
      meanAmplitudeMv:
        antPBeats.length > 0 ? round3(mean(antPBeats.map((b) => b.anterogradeP.amplitudeMv))) : null,
      meanPrMs: prIntervals.length > 0 ? round1(mean(prIntervals)) : null,
      prIntervalsMs: prIntervals,
      ppIntervalsMs,
      ppCv,
      confidence: antPConf,
    },
    retrogradePPrime: {
      detectedCount: retroPBeats.length,
      presenceRatio: qrsCount > 0 ? round3(retroPBeats.length / qrsCount) : 0,
      polarity: dominantPolarity(retroPBeats.map((b) => b.retrogradePPrime.polarity)),
      meanAmplitudeMv:
        retroPBeats.length > 0
          ? round3(mean(retroPBeats.map((b) => b.retrogradePPrime.amplitudeMv)))
          : null,
      meanRpFromQrsOnsetMs: rpOnsets.length > 0 ? round1(mean(rpOnsets)) : null,
      meanRpFromJMs: rpJs.length > 0 ? round1(mean(rpJs)) : null,
      confidence: retroPConf,
    },
    pWaveCount,
    pToQrsRatio,
    extraDiastolicPWaves,
    stDeviation: {
      meanMv: stVals.length > 0 ? round3(mean(stVals)) : null,
      maxMv: stVals.length > 0 ? round3(Math.max(...stVals)) : null,
      minMv: stVals.length > 0 ? round3(Math.min(...stVals)) : null,
      atJPlus60Ms: true,
      confidence: stConf,
    },
    tWave: {
      polarity: dominantPolarity(tPresentBeats.map((b) => b.tWave.polarity)),
      meanAmplitudeMv:
        tPresentBeats.length > 0
          ? round3(mean(tPresentBeats.map((b) => b.tWave.amplitudeMv)))
          : null,
      maxAbsAmplitudeMv:
        tPresentBeats.length > 0
          ? round3(Math.max(...tPresentBeats.map((b) => Math.abs(b.tWave.amplitudeMv))))
          : null,
      confidence: tConf,
    },
    alternans: {
      consecutiveRatios,
      meanRatio,
      minRatio,
      alternationIndex,
      detected: alternansDetected,
      confidence: altConf,
    },
    atrialBaseline,
    qrsOrganizationScore: round3(qrsOrganizationScore),
    confidence: {
      qrsDetection: qrsDetConf,
      qrsDuration: qrsDurConf,
      rrRegularity: rrConf,
      anterogradeP: antPConf,
      retrogradePPrime: retroPConf,
      stDeviation: stConf,
      tWave: tConf,
      alternans: altConf,
      pCountVsQrs: pVsQrsConf,
      overall: overallConf,
    },
  };
}

function detectAnterogradePInWindow(
  cleanWave: Float32Array,
  winStart: number,
  winEnd: number,
  qrsOnsetSample: number,
  beatBaseMv: number,
  qrsPtpMv: number,
  noiseRmsMv: number,
  fs: number,
  config: MorphologyThresholdsConfig
): BeatPWaveMeasurement {
  if (winEnd - winStart < Math.round(0.035 * fs)) {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      onsetTimeSec: null,
      peakTimeSec: null,
      offsetTimeSec: null,
      prMs: null,
      confidence: 0.35,
    };
  }

  // Linear baseline between window edges removes slow drift/Ta residual
  const leftEdge = cleanWave[winStart];
  const rightEdge = cleanWave[winEnd];
  const span = Math.max(1, winEnd - winStart);
  const edgeBase = (idx: number) => leftEdge + ((rightEdge - leftEdge) * (idx - winStart)) / span;
  const refBase = (idx: number) => 0.5 * beatBaseMv + 0.5 * edgeBase(idx);

  let posMax = -Infinity;
  let posIdx = winStart;
  let negMin = Infinity;
  let negIdx = winStart;
  for (let k = winStart + 2; k <= winEnd - 2; k++) {
    const v = cleanWave[k] - refBase(k);
    if (v > posMax) {
      posMax = v;
      posIdx = k;
    }
    if (v < negMin) {
      negMin = v;
      negIdx = k;
    }
  }

  const threshold = Math.max(
    config.pWave.minAmplitudeMv,
    qrsPtpMv * config.pWave.minPercentOfQrs,
    noiseRmsMv * config.pWave.minSnrOverNoise
  );

  const polarity = classifyDeflectionPolarity(posMax, negMin, threshold);
  if (polarity === 'none') {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      onsetTimeSec: null,
      peakTimeSec: null,
      offsetTimeSec: null,
      prMs: null,
      confidence: clamp01(0.78 - noiseRmsMv * 4),
    };
  }

  const peakIdx = Math.abs(posMax) >= Math.abs(negMin) ? posIdx : negIdx;
  const peakAmp = Math.abs(posMax) >= Math.abs(negMin) ? posMax : negMin;

  // Estimate P onset & offset (width check rejects baseline ramps)
  const halfLevel = Math.abs(peakAmp) * 0.22;
  let pOnset = winStart;
  for (let k = peakIdx - 1; k >= winStart; k--) {
    if (Math.abs(cleanWave[k] - refBase(k)) <= halfLevel) {
      pOnset = k;
      break;
    }
  }
  let pOffset = winEnd;
  for (let k = peakIdx + 1; k <= winEnd; k++) {
    if (Math.abs(cleanWave[k] - refBase(k)) <= halfLevel) {
      pOffset = k;
      break;
    }
  }
  const pWidthMs = ((pOffset - pOnset) / fs) * 1000;
  if (pWidthMs < config.pWave.minWidthMs || pWidthMs > config.pWave.maxWidthMs) {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      onsetTimeSec: null,
      peakTimeSec: null,
      offsetTimeSec: null,
      prMs: null,
      confidence: 0.42,
    };
  }

  const prMs = round1(((qrsOnsetSample - pOnset) / fs) * 1000);
  const snr = Math.abs(peakAmp) / Math.max(threshold, 0.01);

  return {
    present: true,
    polarity,
    amplitudeMv: round3(peakAmp),
    onsetTimeSec: round3(pOnset / fs),
    peakTimeSec: round3(peakIdx / fs),
    offsetTimeSec: round3(pOffset / fs),
    prMs,
    confidence: round3(clamp01(0.42 + 0.25 * snr)),
  };
}

function detectRetrogradePPrimeInWindow(
  cleanWave: Float32Array,
  winStart: number,
  winEnd: number,
  qrsOnsetSample: number,
  jPointSample: number,
  qrsPtpMv: number,
  noiseRmsMv: number,
  fs: number,
  config: MorphologyThresholdsConfig
): BeatRetrogradePPrimeMeasurement {
  if (winEnd - winStart < Math.max(4, Math.round(0.018 * fs))) {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      peakTimeSec: null,
      rpFromQrsOnsetMs: null,
      rpFromJMs: null,
      confidence: 0.35,
    };
  }

  // Detrend ST ramp cleanly between window endpoints so a small retrograde P' pops out even on sloped ST
  const leftVal = cleanWave[winStart];
  const rightVal = cleanWave[winEnd];
  const span = Math.max(1, winEnd - winStart);

  let posMax = -Infinity;
  let posIdx = winStart;
  let negMin = Infinity;
  let negIdx = winStart;

  for (let k = winStart + 1; k <= winEnd - 1; k++) {
    const ramp = leftVal + ((rightVal - leftVal) * (k - winStart)) / span;
    const residual = cleanWave[k] - ramp;
    if (residual > posMax) {
      posMax = residual;
      posIdx = k;
    }
    if (residual < negMin) {
      negMin = residual;
      negIdx = k;
    }
  }

  const threshold = Math.max(
    config.pPrime.minAmplitudeMv,
    qrsPtpMv * config.pPrime.minPercentOfQrs,
    noiseRmsMv * config.pPrime.minSnrOverNoise
  );

  const polarity = classifyDeflectionPolarity(posMax, negMin, threshold);
  if (polarity === 'none') {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      peakTimeSec: null,
      rpFromQrsOnsetMs: null,
      rpFromJMs: null,
      confidence: clamp01(0.75 - noiseRmsMv * 4),
    };
  }

  // Check interior local extremum prominence above/below flanking baseline to reject J-point/T-onset ramps
  const peakIdx = Math.abs(posMax) >= Math.abs(negMin) ? posIdx : negIdx;
  const peakAmp = Math.abs(posMax) >= Math.abs(negMin) ? posMax : negMin;
  const edgeMargin = Math.max(2, Math.round(0.006 * fs));
  if (peakIdx <= winStart + edgeMargin || peakIdx >= winEnd - edgeMargin) {
    return {
      present: false,
      polarity: 'none',
      amplitudeMv: 0,
      peakTimeSec: null,
      rpFromQrsOnsetMs: null,
      rpFromJMs: null,
      confidence: clamp01(0.75 - noiseRmsMv * 4),
    };
  }

  const rpFromQrsOnsetMs = round1(((peakIdx - qrsOnsetSample) / fs) * 1000);
  const rpFromJMs = round1(((peakIdx - jPointSample) / fs) * 1000);
  const snr = Math.abs(peakAmp) / Math.max(threshold, 0.01);

  return {
    present: true,
    polarity,
    amplitudeMv: round3(peakAmp),
    peakTimeSec: round3(peakIdx / fs),
    rpFromQrsOnsetMs,
    rpFromJMs,
    confidence: round3(clamp01(0.45 + 0.25 * snr)),
  };
}

function scanExtraDiastolicPWaves(
  cleanWave: Float32Array,
  _wanderCurve: Float32Array,
  occupied: Array<{ start: number; end: number }>,
  typicalQrsPtpMv: number,
  noiseRmsMv: number,
  fs: number,
  config: MorphologyThresholdsConfig
): ExtraDiastolicPWave[] {
  const n = cleanWave.length;
  const isOccupied = new Uint8Array(n);
  for (const iv of occupied) {
    const lo = Math.max(0, iv.start);
    const hi = Math.min(n - 1, iv.end);
    for (let k = lo; k <= hi; k++) isOccupied[k] = 1;
  }

  const extras: ExtraDiastolicPWave[] = [];
  const threshold = Math.max(
    config.pWave.minAmplitudeMv * 1.15,
    typicalQrsPtpMv * config.pWave.minPercentOfQrs,
    noiseRmsMv * config.pWave.minSnrOverNoise
  );
  const minWidthSamples = Math.max(4, Math.round((config.pWave.minWidthMs / 1000) * fs));
  const maxWidthSamples = Math.round((config.pWave.maxWidthMs / 1000) * fs);
  const shoulderSamples = Math.round(0.068 * fs);
  const minSpacingSamples = Math.round(0.24 * fs);

  let i = 4;
  while (i < n - 4) {
    if (isOccupied[i]) {
      i++;
      continue;
    }
    // Find contiguous free diastole segment
    const segStart = i;
    while (i < n - 4 && !isOccupied[i]) i++;
    const segEnd = i - 1;
    if (segEnd - segStart < minWidthSamples * 2) continue;

    // Scan local discrete bumps relative to flanking diastolic shoulders (cancels wander & T-wave bias)
    let k = segStart + Math.round(0.025 * fs);
    const kMax = segEnd - Math.round(0.025 * fs);
    while (k <= kMax) {
      const leftAnchor = Math.max(segStart, k - shoulderSamples);
      const rightAnchor = Math.min(segEnd, k + shoulderSamples);
      const span = Math.max(1, rightAnchor - leftAnchor);
      const localBaseAt = (idx: number) =>
        cleanWave[leftAnchor] + ((cleanWave[rightAnchor] - cleanWave[leftAnchor]) * (idx - leftAnchor)) / span;

      const val = cleanWave[k] - localBaseAt(k);
      const valPrev = cleanWave[k - 1] - localBaseAt(k - 1);
      const valNext = cleanWave[k + 1] - localBaseAt(k + 1);
      const isLocalExtreme =
        (val >= threshold && val >= valPrev && val >= valNext) ||
        (val <= -threshold && val <= valPrev && val <= valNext);

      if (isLocalExtreme) {
        // Verify P-wave width (30..155 ms) to reject slow baseline curvature
        const halfLevel = Math.abs(val) * 0.25;
        let wLeft = leftAnchor;
        for (let p = k - 1; p >= leftAnchor; p--) {
          if (Math.abs(cleanWave[p] - localBaseAt(p)) <= halfLevel) {
            wLeft = p;
            break;
          }
        }
        let wRight = rightAnchor;
        for (let p = k + 1; p <= rightAnchor; p++) {
          if (Math.abs(cleanWave[p] - localBaseAt(p)) <= halfLevel) {
            wRight = p;
            break;
          }
        }
        const widthSamples = wRight - wLeft;
        if (widthSamples >= minWidthSamples && widthSamples <= maxWidthSamples) {
          extras.push({
            peakSample: k,
            peakTimeSec: round3(k / fs),
            polarity: val >= 0 ? 'positive' : 'negative',
            amplitudeMv: round3(val),
            confidence: round3(clamp01(0.45 + 0.25 * (Math.abs(val) / Math.max(threshold, 0.01)))),
          });
          k += minSpacingSamples;
          continue;
        }
      }
      k++;
    }
  }
  return extras;
}

function measureAtrialBaselineActivity(
  cleanWave: Float32Array,
  wanderCurve: Float32Array,
  prelimBeats: Array<{ rSample: number }>,
  fs: number,
  config: MorphologyThresholdsConfig
): SignalAnalysisResult['atrialBaseline'] {
  const n = cleanWave.length;
  // Build mask excluding QRS±90 ms so rapid ventricular spikes don't distort atrial baseline frequency
  const mask = new Uint8Array(n);
  const maskHalf = Math.round(0.095 * fs);
  for (const b of prelimBeats) {
    const lo = Math.max(0, b.rSample - maskHalf);
    const hi = Math.min(n - 1, b.rSample + maskHalf);
    for (let k = lo; k <= hi; k++) mask[k] = 1;
  }

  let posCount = 0;
  let negCount = 0;
  let minVal = Infinity;
  let maxVal = -Infinity;
  const residual = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = mask[i] ? 0 : cleanWave[i] - wanderCurve[i];
    residual[i] = v;
    if (!mask[i]) {
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
      if (v > 0.015) posCount++;
      else if (v < -0.015) negCount++;
    }
  }

  const ptp = Number.isFinite(maxVal - minVal) ? maxVal - minVal : 0;
  const negRatio = posCount + negCount > 0 ? negCount / (posCount + negCount) : 0;

  // Estimate dominant frequency in flutter band (e.g. 4.0–6.0 Hz -> 240–360/min) via DFT scan
  let bestFreq = 0;
  let bestPower = 0;
  const stepN = Math.min(n, Math.round(fs * 6));
  for (let f = config.atrialActivity.flutterMinHz; f <= config.atrialActivity.flutterMaxHz; f += 0.1) {
    let re = 0;
    let im = 0;
    const w = (2 * Math.PI * f) / fs;
    for (let i = 0; i < stepN; i += 2) {
      const v = residual[i];
      re += v * Math.cos(w * i);
      im -= v * Math.sin(w * i);
    }
    const power = re * re + im * im;
    if (power > bestPower) {
      bestPower = power;
      bestFreq = f;
    }
  }

  const avgPowerPerSample = bestPower / Math.max(1, (stepN * stepN) / 8);
  const hasSignificantFlutterBand =
    ptp >= config.atrialActivity.flutterMinPeakToPeakMv && avgPowerPerSample > 0.0008;

  return {
    dominantFreqHz: hasSignificantFlutterBand ? round3(bestFreq) : null,
    ratePerMin: hasSignificantFlutterBand ? Math.round(bestFreq * 60) : null,
    peakToPeakMv: round3(ptp),
    negativeFraction: round3(negRatio),
  };
}

function buildEmptyAnalysis(
  lead: LeadName,
  fs: number,
  durationSec: number,
  peakToPeakMv: number,
  rmsMv: number,
  estimatedNoiseRmsMv: number,
  baselineWanderMv: number
): SignalAnalysisResult {
  return {
    lead,
    fs,
    durationSec: round3(durationSec),
    signalStats: {
      peakToPeakMv: round3(peakToPeakMv),
      rmsMv: round3(rmsMv),
      estimatedNoiseRmsMv: round3(estimatedNoiseRmsMv),
      baselineWanderMv: round3(baselineWanderMv),
    },
    rPeaks: [],
    qrsCount: 0,
    meanQrsDurationMs: null,
    rrIntervalsMs: [],
    meanRrMs: null,
    rrCv: null,
    regularityLabel: 'none',
    heartRateBpm: 0,
    anterogradeP: {
      detectedCount: 0,
      presenceRatio: 0,
      polarity: 'none',
      meanAmplitudeMv: null,
      meanPrMs: null,
      prIntervalsMs: [],
      ppIntervalsMs: [],
      ppCv: null,
      confidence: 0.9,
    },
    retrogradePPrime: {
      detectedCount: 0,
      presenceRatio: 0,
      polarity: 'none',
      meanAmplitudeMv: null,
      meanRpFromQrsOnsetMs: null,
      meanRpFromJMs: null,
      confidence: 0.9,
    },
    pWaveCount: 0,
    pToQrsRatio: null,
    extraDiastolicPWaves: [],
    stDeviation: {
      meanMv: null,
      maxMv: null,
      minMv: null,
      atJPlus60Ms: true,
      confidence: 0.9,
    },
    tWave: {
      polarity: 'none',
      meanAmplitudeMv: null,
      maxAbsAmplitudeMv: null,
      confidence: 0.9,
    },
    alternans: {
      consecutiveRatios: [],
      meanRatio: null,
      minRatio: null,
      alternationIndex: 0,
      detected: false,
      confidence: 0.9,
    },
    atrialBaseline: {
      dominantFreqHz: null,
      ratePerMin: null,
      peakToPeakMv: round3(peakToPeakMv),
      negativeFraction: 0,
    },
    qrsOrganizationScore: 0,
    confidence: {
      qrsDetection: 0.95,
      qrsDuration: 0.95,
      rrRegularity: 0.95,
      anterogradeP: 0.9,
      retrogradePPrime: 0.9,
      stDeviation: 0.9,
      tWave: 0.9,
      alternans: 0.9,
      pCountVsQrs: 0.95,
      overall: 0.93,
    },
  };
}

function buildChaoticAnalysis(
  lead: LeadName,
  fs: number,
  durationSec: number,
  peakToPeakMv: number,
  rmsMv: number,
  estimatedNoiseRmsMv: number,
  baselineWanderMv: number,
  atrialBaseline: SignalAnalysisResult['atrialBaseline'],
  qrsOrganizationScore: number,
  meanUndulationPtpMv: number
): SignalAnalysisResult {
  const empty = buildEmptyAnalysis(
    lead,
    fs,
    durationSec,
    peakToPeakMv,
    rmsMv,
    estimatedNoiseRmsMv,
    baselineWanderMv
  );
  return {
    ...empty,
    regularityLabel: 'irregular',
    heartRateBpm: null,
    atrialBaseline,
    qrsOrganizationScore: round3(qrsOrganizationScore),
    alternans: {
      consecutiveRatios: [],
      meanRatio: null,
      minRatio: null,
      alternationIndex: round3(meanUndulationPtpMv),
      detected: false,
      confidence: 0.4,
    },
    confidence: {
      qrsDetection: 0.85,
      qrsDuration: 0.2,
      rrRegularity: 0.8,
      anterogradeP: 0.75,
      retrogradePPrime: 0.75,
      stDeviation: 0.15,
      tWave: 0.15,
      alternans: 0.3,
      pCountVsQrs: 0.8,
      overall: 0.53,
    },
  };
}
