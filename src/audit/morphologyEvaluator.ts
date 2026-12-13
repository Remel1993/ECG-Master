import { generateSignal, generateTwelveLeadChunk } from '../engine/WaveformEngine';
import { ALL_LEADS, EcgParameters, LeadName, RhythmId, StandardLeadName } from '../types/ecg';
import {
  DEFAULT_MORPHOLOGY_CONFIG,
  MorphologyThresholdsConfig,
} from './morphologyConfig';
import {
  Expectation,
  ExpectationSeverity,
  MORPHOLOGY_SPEC,
  MORPHOLOGY_SPEC_META,
  RhythmSpecStatus,
  buildMorphologySpec,
} from './morphologySpec';
import {
  SignalAnalysisResult,
  WavePolarity,
  analyzeSignal,
} from './signalAnalyzer';

export interface ExpectationEvaluation {
  expectationId: string;
  category: 'specific' | 'common';
  leadGroupLabel: string;
  leads: LeadName[];
  failedLeads: LeadName[];
  measure: Expectation['measure'];
  severity: ExpectationSeverity;
  applicable: boolean;
  passed: boolean;
  expectedSummary: string;
  measuredSummary: string;
  confidence: number;
  description: string;
}

export interface FrontalAxisMeasurement {
  measuredAxisDeg: number | null;
  expectedAxisDeg: number;
  netQrsByFrontalLeadMv: Record<'I' | 'II' | 'III' | 'aVR' | 'aVL' | 'aVF', number>;
  einthovenMaxResidualMv: number;
  goldbergerMaxResidualMv: number;
  angularDiffDeg: number | null;
}

export interface MorphologyEvaluationResult {
  rhythmId: RhythmId;
  specStatus: RhythmSpecStatus;
  durationSec: number;
  fs: number;
  passed: boolean;
  errorCount: number;
  warningCount: number;
  expectations: ExpectationEvaluation[];
  axisMeasurement: FrontalAxisMeasurement;
  analysesByLead: Record<StandardLeadName, SignalAnalysisResult>;
}

const FRONTAL_LEAD_ANGLES_DEG: Record<'I' | 'II' | 'III' | 'aVR' | 'aVL' | 'aVF', number> = {
  I: 0,
  II: 60,
  III: 120,
  aVR: -150,
  aVL: -30,
  aVF: 90,
};

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < values.length; i++) s += values[i];
  return s / values.length;
}

function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  let ss = 0;
  for (let i = 0; i < values.length; i++) {
    const d = values[i] - m;
    ss += d * d;
  }
  return Math.sqrt(ss / values.length);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) * 0.5;
}

function normalizeDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d <= -180) d += 360;
  return d;
}

function angularDiffDeg(a: number, b: number): number {
  return Math.abs(normalizeDeg(a - b));
}

function computeNetQrsAmplitudeMv(
  signal: Float32Array,
  analysis: SignalAnalysisResult
): number {
  if (analysis.rPeaks.length === 0) return 0;
  const beatNets: number[] = [];
  for (const b of analysis.rPeaks) {
    const lo = Math.max(0, b.qrsOnsetSample);
    const hi = Math.min(signal.length - 1, b.qrsOffsetSample);
    if (hi <= lo) continue;
    let posMax = 0;
    let negMin = 0;
    for (let i = lo; i <= hi; i++) {
      const v = signal[i] - b.baselineMv;
      if (v > posMax) posMax = v;
      if (v < negMin) negMin = v;
    }
    // Dominant algebraic excursion (R - |Q/S|): matches clinical R+S net QRS polarity
    beatNets.push(posMax + negMin);
  }
  return beatNets.length > 0 ? round3(median(beatNets)) : 0;
}

function computeFrontalAxisMeasurement(
  signals: Record<StandardLeadName, Float32Array>,
  analyses: Record<StandardLeadName, SignalAnalysisResult>,
  params: EcgParameters
): FrontalAxisMeasurement {
  const frontal: Array<'I' | 'II' | 'III' | 'aVR' | 'aVL' | 'aVF'> = [
    'I',
    'II',
    'III',
    'aVR',
    'aVL',
    'aVF',
  ];
  const netQrsByFrontalLeadMv = {} as FrontalAxisMeasurement['netQrsByFrontalLeadMv'];
  for (const lead of frontal) {
    netQrsByFrontalLeadMv[lead] = computeNetQrsAmplitudeMv(signals[lead], analyses[lead]);
  }

  const netI = netQrsByFrontalLeadMv.I;
  const netAvf = netQrsByFrontalLeadMv.aVF;
  const mag = Math.hypot(netI, netAvf / (Math.sqrt(3) / 2));
  const measuredAxisDeg =
    mag >= 0.04
      ? round1((Math.atan2(netAvf / (Math.sqrt(3) / 2), netI) * 180) / Math.PI)
      : null;

  let einthovenMax = 0;
  let goldbergerMax = 0;
  const n = signals.I.length;
  const step = Math.max(1, Math.floor(n / 1000));
  for (let i = 0; i < n; i += step) {
    const ein = Math.abs(signals.II[i] - (signals.I[i] + signals.III[i]));
    if (ein > einthovenMax) einthovenMax = ein;
    const gold = Math.abs(signals.aVR[i] + signals.aVL[i] + signals.aVF[i]);
    if (gold > goldbergerMax) goldbergerMax = gold;
  }

  // LA-RA reversal & dextrocardia mirror Lead I across +90° (180 - axis);
  // LA-LL reversal swaps I <-> II, reflecting the frontal axis across +30° (60 - axis).
  const isMirroredLimb =
    params.rhythmId === 'lead_reversal_la_ra' || params.rhythmId === 'dextrocardia';
  const expectedAxisDeg = isMirroredLimb
    ? round1(normalizeDeg(180 - params.axisDegrees))
    : params.rhythmId === 'lead_reversal_la_ll'
    ? round1(normalizeDeg(60 - params.axisDegrees))
    : params.axisDegrees;

  const diff =
    measuredAxisDeg !== null ? round1(angularDiffDeg(measuredAxisDeg, expectedAxisDeg)) : null;

  return {
    measuredAxisDeg,
    expectedAxisDeg,
    netQrsByFrontalLeadMv,
    einthovenMaxResidualMv: round3(einthovenMax),
    goldbergerMaxResidualMv: round3(goldbergerMax),
    angularDiffDeg: diff,
  };
}

function buildMedianAlignedTerminalCurve(
  signal: Float32Array,
  analysis: SignalAnalysisResult,
  fs: number,
  beforeJMs: number,
  afterJMs: number
): Float32Array | null {
  if (analysis.rPeaks.length === 0) return null;
  const preSamples = Math.round((beforeJMs / 1000) * fs);
  const postSamples = Math.round((afterJMs / 1000) * fs);
  const winLen = preSamples + postSamples + 1;
  if (winLen < 4) return null;

  const beatsMatrix: number[][] = [];
  for (const beat of analysis.rPeaks) {
    const jIdx = beat.qrsOffsetSample;
    const lo = jIdx - preSamples;
    const hi = jIdx + postSamples;
    if (lo < 0 || hi >= signal.length) continue;
    const row: number[] = new Array(winLen);
    for (let k = 0; k < winLen; k++) {
      row[k] = signal[lo + k] - beat.baselineMv;
    }
    beatsMatrix.push(row);
  }
  if (beatsMatrix.length === 0) return null;

  const out = new Float32Array(winLen);
  const colVals: number[] = new Array(beatsMatrix.length);
  for (let k = 0; k < winLen; k++) {
    for (let b = 0; b < beatsMatrix.length; b++) {
      colVals[b] = beatsMatrix[b][k];
    }
    out[k] = median(colVals);
  }
  return out;
}

function evaluateAvnrtTerminalDiffVsNsr(
  params: EcgParameters,
  avnrtSignals: Record<StandardLeadName, Float32Array>,
  avnrtAnalyses: Record<StandardLeadName, SignalAnalysisResult>,
  lead: StandardLeadName,
  direction: 'positive' | 'negative',
  durationSec: number,
  fs: number,
  config: MorphologyThresholdsConfig
): { diffMv: number; confidence: number } {
  const nsrParams: EcgParameters = {
    ...params,
    rhythmId: 'nsr',
    heartRate: config.spec.avnrt.nsrReferenceHeartRateBpm,
    rrRegularity: 0.01,
    variability: 0,
    noiseLevel: 0,
    baselineWander: 0,
    ectopicRate: 0,
    ectopicType: 'none',
  };
  const nsrSignal = generateSignal(nsrParams, lead, Math.min(durationSec, 6), fs);
  const nsrAnalysis = analyzeSignal(nsrSignal, fs, lead, config);

  const avnrtCurve = buildMedianAlignedTerminalCurve(
    avnrtSignals[lead],
    avnrtAnalyses[lead],
    fs,
    config.spec.avnrt.terminalWindowStartBeforeJMs,
    config.spec.avnrt.terminalWindowEndAfterJMs
  );
  const nsrCurve = buildMedianAlignedTerminalCurve(
    nsrSignal,
    nsrAnalysis,
    fs,
    config.spec.avnrt.terminalWindowStartBeforeJMs,
    config.spec.avnrt.terminalWindowEndAfterJMs
  );

  if (!avnrtCurve || !nsrCurve) {
    return { diffMv: 0, confidence: 0.25 };
  }

  const len = Math.min(avnrtCurve.length, nsrCurve.length);
  let extreme = 0;
  for (let i = 0; i < len; i++) {
    const delta = avnrtCurve[i] - nsrCurve[i];
    if (direction === 'positive') {
      if (delta > extreme) extreme = delta;
    } else {
      if (-delta > extreme) extreme = -delta;
    }
  }

  const conf = Math.min(
    avnrtAnalyses[lead].confidence.qrsDetection,
    nsrAnalysis.confidence.qrsDetection
  );
  return { diffMv: round3(extreme), confidence: round3(conf) };
}

function evaluateExpectation(
  exp: Expectation,
  params: EcgParameters,
  signals: Record<StandardLeadName, Float32Array>,
  analyses: Record<StandardLeadName, SignalAnalysisResult>,
  axis: FrontalAxisMeasurement,
  durationSec: number,
  fs: number,
  config: MorphologyThresholdsConfig
): ExpectationEvaluation {
  const leadII = analyses.II;
  const failedLeads: LeadName[] = [];

  const makeResult = (
    passed: boolean,
    expectedSummary: string,
    measuredSummary: string,
    confidence: number,
    applicable = true
  ): ExpectationEvaluation => ({
    expectationId: exp.id,
    category: exp.category,
    leadGroupLabel: exp.leadGroupLabel,
    leads: exp.leads,
    failedLeads,
    measure: exp.measure,
    severity: exp.severity,
    applicable,
    passed: applicable ? passed : true,
    expectedSummary,
    measuredSummary,
    confidence: round3(confidence),
    description: exp.description,
  });

  switch (exp.measure) {
    case 'anterograde_p_polarity': {
      const expectedPol = exp.condition.expectedValue as WavePolarity;
      const minPres =
        exp.category === 'specific'
          ? config.spec.nsr.minPPresenceRatio
          : config.common.minSinusPPresenceRatio;
      const details: string[] = [];
      const confs: number[] = [];

      for (const lead of exp.leads) {
        const a = analyses[lead];
        confs.push(a.anterogradeP.confidence);
        const pol = a.anterogradeP.polarity;
        const pres = a.anterogradeP.presenceRatio;
        const ok = pol === expectedPol && pres >= minPres;
        if (!ok) failedLeads.push(lead);
        details.push(
          `${lead}: ${pol} (presencia ${Math.round(pres * 100)}%, amp ${a.anterogradeP.meanAmplitudeMv ?? 0} mV)`
        );
      }

      return makeResult(
        failedLeads.length === 0,
        `P ${expectedPol} con presencia ≥ ${Math.round(minPres * 100)}% en ${exp.leadGroupLabel}`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'p_to_qrs_ratio': {
      const [minR, maxR] = exp.condition.expectedValue as [number, number];
      const ratio = leadII.pToQrsRatio;
      const pres = leadII.anterogradeP.presenceRatio;
      const ok =
        ratio !== null &&
        ratio >= minR &&
        ratio <= maxR &&
        pres >= config.spec.nsr.minPPresenceRatio;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `P:QRS en [${minR}, ${maxR}] y presencia P ≥ ${Math.round(config.spec.nsr.minPPresenceRatio * 100)}%`,
        `P:QRS=${ratio ?? 'N/A'} (${leadII.pWaveCount} P / ${leadII.qrsCount} QRS), presencia=${Math.round(pres * 100)}%`,
        leadII.confidence.pCountVsQrs
      );
    }

    case 'rr_regularity': {
      const maxCv = exp.condition.expectedValue as number;
      const cv = leadII.rrCv;
      const ok = cv !== null && cv <= maxCv;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `CV de RR ≤ ${maxCv}`,
        `CV RR=${cv ?? 'N/A'} (HR ${leadII.heartRateBpm ?? 'N/A'} lpm)`,
        leadII.confidence.rrRegularity
      );
    }

    case 'retrograde_p_prime_absent_beyond_cutoff': {
      const cutoffMs = exp.condition.expectedValue as number;
      const maxPres = config.spec.avnrt.maxRetroPPresenceBeyondCutoff;
      const details: string[] = [];
      const confs: number[] = [];

      for (const lead of exp.leads) {
        const a = analyses[lead];
        confs.push(a.retrogradePPrime.confidence);
        const beyondBeats = a.rPeaks.filter(
          (b) =>
            b.retrogradePPrime.present &&
            b.retrogradePPrime.rpFromQrsOnsetMs !== null &&
            b.retrogradePPrime.rpFromQrsOnsetMs > cutoffMs
        );
        const ratio = a.qrsCount > 0 ? beyondBeats.length / a.qrsCount : 0;
        const ok = ratio <= maxPres;
        if (!ok) failedLeads.push(lead);
        details.push(
          `${lead}: ${beyondBeats.length}/${a.qrsCount} latidos con P' > ${cutoffMs} ms (RP' medio ${a.retrogradePPrime.meanRpFromQrsOnsetMs ?? 'N/A'} ms)`
        );
      }

      return makeResult(
        failedLeads.length === 0,
        `≤ ${Math.round(maxPres * 100)}% de latidos con P' más allá de ${cutoffMs} ms desde inicio QRS`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'terminal_pseudo_r_prime_vs_nsr': {
      const minDiff = exp.condition.expectedValue as number;
      const res = evaluateAvnrtTerminalDiffVsNsr(
        params,
        signals,
        analyses,
        'V1',
        'positive',
        durationSec,
        fs,
        config
      );
      const ok = res.diffMv >= minDiff;
      if (!ok) failedLeads.push('V1');
      return makeResult(
        ok,
        `Deflexión terminal positiva (pseudo-r') en V1 vs NSR ≥ +${minDiff} mV`,
        `V1 diff vs NSR = +${res.diffMv} mV`,
        res.confidence
      );
    }

    case 'terminal_pseudo_s_vs_nsr': {
      const minDiff = exp.condition.expectedValue as number;
      const details: string[] = [];
      const confs: number[] = [];
      for (const lead of exp.leads) {
        const res = evaluateAvnrtTerminalDiffVsNsr(
          params,
          signals,
          analyses,
          lead,
          'negative',
          durationSec,
          fs,
          config
        );
        confs.push(res.confidence);
        const ok = res.diffMv >= minDiff;
        if (!ok) failedLeads.push(lead);
        details.push(`${lead}: -${res.diffMv} mV vs NSR`);
      }
      return makeResult(
        failedLeads.length === 0,
        `Deflexión terminal negativa (pseudo-S) en II, III, aVF vs NSR ≥ ${minDiff} mV`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'retrograde_p_prime_polarity': {
      const expectedPol = exp.condition.expectedValue as WavePolarity;
      const minPres = config.spec.avrt.minRetroPPresenceRatio;
      const details: string[] = [];
      const confs: number[] = [];
      for (const lead of exp.leads) {
        const a = analyses[lead];
        confs.push(a.retrogradePPrime.confidence);
        const ok =
          a.retrogradePPrime.polarity === expectedPol &&
          a.retrogradePPrime.presenceRatio >= minPres;
        if (!ok) failedLeads.push(lead);
        details.push(
          `${lead}: ${a.retrogradePPrime.polarity} (presencia ${Math.round(a.retrogradePPrime.presenceRatio * 100)}%, amp ${a.retrogradePPrime.meanAmplitudeMv ?? 0} mV)`
        );
      }
      return makeResult(
        failedLeads.length === 0,
        `P' ${expectedPol} con presencia ≥ ${Math.round(minPres * 100)}% en II, III, aVF`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'retrograde_p_prime_timing': {
      const minRpQrsMs = config.spec.avrt.minRpFromQrsOnsetMs;
      const minRpJMs = config.spec.avrt.minRpFromJMs;
      const details: string[] = [];
      const confs: number[] = [];
      for (const lead of exp.leads) {
        const a = analyses[lead];
        confs.push(a.retrogradePPrime.confidence);
        const rpQrs = a.retrogradePPrime.meanRpFromQrsOnsetMs;
        const rpJ = a.retrogradePPrime.meanRpFromJMs;
        const ok =
          rpQrs !== null && rpQrs > minRpQrsMs && rpJ !== null && rpJ >= minRpJMs;
        if (!ok) failedLeads.push(lead);
        details.push(`${lead}: RP'(QRS)=${rpQrs ?? 'N/A'} ms, RP'(J)=${rpJ ?? 'N/A'} ms`);
      }
      return makeResult(
        failedLeads.length === 0,
        `RP' > ${minRpQrsMs} ms desde inicio QRS y ≥ ${minRpJMs} ms desde punto J`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'qrs_alternans': {
      const anyAlternans = exp.leads.some((lead) => analyses[lead].alternans.detected);
      const bestIndex = Math.max(...exp.leads.map((l) => analyses[l].alternans.alternationIndex));
      const conf = mean(exp.leads.map((l) => analyses[l].alternans.confidence));
      if (!anyAlternans) failedLeads.push(...exp.leads);
      return makeResult(
        anyAlternans,
        `Alternancia eléctrica QRS detectada en alguna de [${exp.leads.join(', ')}]`,
        `alternansDetected=${anyAlternans}, maxAlternationIndex=${bestIndex}`,
        conf
      );
    }

    case 'st_deviation_high_hr': {
      const hr = leadII.heartRateBpm ?? 0;
      const highHr = config.spec.avrt.highHrThresholdBpm;
      if (hr < highHr) {
        return makeResult(
          true,
          `Descenso ST ≤ ${config.spec.avrt.stDepressionThresholdMv} mV si FC ≥ ${highHr} lpm`,
          `FC=${hr} lpm (< ${highHr} lpm — criterio condicional no aplicable)`,
          leadII.confidence.stDeviation,
          false
        );
      }
      const thresh = config.spec.avrt.stDepressionThresholdMv;
      const stValues = exp.leads.map((l) => analyses[l].stDeviation.meanMv ?? 0);
      const minSt = Math.min(...stValues);
      const ok = minSt <= thresh;
      if (!ok) failedLeads.push(...exp.leads);
      return makeResult(
        ok,
        `Descenso ST ≤ ${thresh} mV en J+60 ms a FC ≥ ${highHr} lpm`,
        exp.leads.map((l, idx) => `${l}: ${stValues[idx]} mV`).join('; '),
        mean(exp.leads.map((l) => analyses[l].confidence.stDeviation))
      );
    }

    case 'rr_irregularity_high': {
      const minCv = exp.condition.expectedValue as number;
      const cv = leadII.rrCv;
      const ok = cv !== null && cv >= minCv;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `CV de RR ≥ ${minCv} (irregularmente irregular)`,
        `CV RR=${cv ?? 'N/A'}`,
        leadII.confidence.rrRegularity
      );
    }

    case 'no_organized_p_wave': {
      const maxPres = exp.condition.expectedValue as number;
      const details: string[] = [];
      const confs: number[] = [];
      for (const lead of exp.leads) {
        const a = analyses[lead];
        confs.push(a.anterogradeP.confidence);
        const ok = a.anterogradeP.presenceRatio <= maxPres;
        if (!ok) failedLeads.push(lead);
        details.push(
          `${lead}: P organizada ${Math.round(a.anterogradeP.presenceRatio * 100)}%`
        );
      }
      return makeResult(
        failedLeads.length === 0,
        `Sin onda P organizada (presencia ≤ ${Math.round(maxPres * 100)}%)`,
        details.join('; '),
        mean(confs)
      );
    }

    case 'flutter_f_wave_rate': {
      const [minRate, maxRate] = exp.condition.expectedValue as [number, number];
      const details: string[] = [];
      let passing = 0;
      for (const lead of exp.leads) {
        const rate = analyses[lead].atrialBaseline.ratePerMin;
        const ok = rate !== null && rate >= minRate && rate <= maxRate;
        if (ok) passing++;
        else failedLeads.push(lead);
        details.push(
          `${lead}: ${rate ?? 'N/A'}/min (ptp ${analyses[lead].atrialBaseline.peakToPeakMv} mV)`
        );
      }
      const req = config.spec.aflutter.minInferiorLeadsPassing;
      const passedAll = passing >= req;
      if (passedAll) failedLeads.length = 0;
      return makeResult(
        passedAll,
        `Ondas F entre ${minRate} y ${maxRate}/min en ≥ ${req} derivaciones inferiores`,
        details.join('; '),
        0.82
      );
    }

    case 'flutter_f_wave_polarity': {
      const minNegFrac = config.spec.aflutter.minNegativeFraction;
      const minPtp = config.atrialActivity.flutterMinPeakToPeakMv;
      const details: string[] = [];
      let passing = 0;
      for (const lead of exp.leads) {
        const ab = analyses[lead].atrialBaseline;
        const ok = ab.peakToPeakMv >= minPtp && ab.negativeFraction >= minNegFrac;
        if (ok) passing++;
        else failedLeads.push(lead);
        details.push(
          `${lead}: fracNeg=${ab.negativeFraction}, ptp=${ab.peakToPeakMv} mV`
        );
      }
      const req = config.spec.aflutter.minInferiorLeadsPassing;
      const passedAll = passing >= req;
      if (passedAll) failedLeads.length = 0;
      return makeResult(
        passedAll,
        `Ondas F negativas en ≥ ${req} de II, III, aVF (fracNeg ≥ ${minNegFrac}, ptp ≥ ${minPtp} mV)`,
        details.join('; '),
        0.8
      );
    }

    case 'flutter_2to1_ventricular_rate': {
      const hr = leadII.heartRateBpm ?? 0;
      const cv = leadII.rrCv;
      const is2to1Candidate =
        cv !== null && cv <= config.spec.aflutter.twoToOneMaxRrCv && hr >= 115;
      if (!is2to1Candidate) {
        return makeResult(
          true,
          `FC ventricular en rango ${config.spec.aflutter.twoToOneTargetHrBpm}±${config.spec.aflutter.twoToOneHrToleranceBpm} lpm si conducción 2:1 regular`,
          `HR=${hr} lpm, CV=${cv ?? 'N/A'} (no es conducción 2:1 regular rápida)`,
          leadII.confidence.rrRegularity,
          false
        );
      }
      const [lo, hi] = exp.condition.expectedValue as [number, number];
      const ok = hr >= lo && hr <= hi;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `FC ventricular 2:1 entre ${lo} y ${hi} lpm`,
        `HR=${hr} lpm`,
        leadII.confidence.rrRegularity
      );
    }

    case 'pp_regularity': {
      const maxPpCv = exp.condition.expectedValue as number;
      const ppCv = leadII.anterogradeP.ppCv;
      const ok = ppCv !== null && ppCv <= maxPpCv;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `CV de intervalos PP ≤ ${maxPpCv}`,
        `ppCv=${ppCv ?? 'N/A'} (P detectadas=${leadII.pWaveCount})`,
        leadII.anterogradeP.confidence
      );
    }

    case 'rr_regular_slower_than_pp': {
      const maxRrCv = exp.condition.expectedValue as number;
      const rrCv = leadII.rrCv;
      const meanRr = leadII.meanRrMs;
      const ppMean =
        leadII.anterogradeP.ppIntervalsMs.length > 0
          ? mean(leadII.anterogradeP.ppIntervalsMs)
          : null;
      const ok =
        rrCv !== null &&
        rrCv <= maxRrCv &&
        meanRr !== null &&
        ppMean !== null &&
        meanRr > ppMean;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `RR regular (CV ≤ ${maxRrCv}) y meanRR > meanPP`,
        `rrCv=${rrCv ?? 'N/A'}, meanRR=${meanRr ?? 'N/A'} ms, meanPP=${ppMean !== null ? round1(ppMean) : 'N/A'} ms`,
        leadII.confidence.rrRegularity
      );
    }

    case 'p_greater_than_qrs': {
      const minRatio = exp.condition.expectedValue as number;
      const ratio = leadII.pToQrsRatio;
      const ok = ratio !== null && ratio >= minRatio && leadII.pWaveCount > leadII.qrsCount;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `Más P que QRS (P:QRS ≥ ${minRatio})`,
        `P=${leadII.pWaveCount}, QRS=${leadII.qrsCount}, ratio=${ratio ?? 'N/A'}`,
        leadII.confidence.pCountVsQrs
      );
    }

    case 'pr_variable_dissociation': {
      const minStd = exp.condition.expectedValue as number;
      const prs = leadII.anterogradeP.prIntervalsMs;
      const prStd = prs.length >= 3 ? round1(stdDev(prs)) : null;
      // In complete AVB, some beats have no anterograde P in the normal PR window (dissociated)
      // or the detected PR intervals vary widely (std >= minStd)
      const ok =
        (prStd !== null && prStd >= minStd) ||
        (leadII.pWaveCount > leadII.qrsCount && leadII.anterogradeP.presenceRatio < 0.7);
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `Sin relación fija PR (std PR ≥ ${minStd} ms o disociación auriculoventricular)`,
        `PRs=[${prs.join(', ')}] ms, std=${prStd ?? 'N/A'} ms, presencia PR=${Math.round(leadII.anterogradeP.presenceRatio * 100)}%`,
        leadII.confidence.anterogradeP
      );
    }

    case 'wenckebach_pr_progression_and_recovery': {
      const beats = leadII.rPeaks;
      if (beats.length < 4 || leadII.rrIntervalsMs.length < 3) {
        failedLeads.push('II');
        return makeResult(
          false,
          'Ciclo Wenckebach (PR progresivo + pausa + recuperación PR)',
          `Insuficientes latidos (${beats.length})`,
          leadII.confidence.anterogradeP
        );
      }

      const sortedRr = [...leadII.rrIntervalsMs].sort((a, b) => a - b);
      const shortMedRr = sortedRr[Math.floor(sortedRr.length * 0.25)] ?? sortedRr[0];
      const pauseThresh = shortMedRr * config.spec.avb2Mobitz1.pauseRrMultiplier;

      let cyclesFound = 0;
      let validWenckebachCycles = 0;
      const cycleNotes: string[] = [];

      for (let i = 1; i < beats.length; i++) {
        const rrMs = (beats[i].rTimeSec - beats[i - 1].rTimeSec) * 1000;
        if (rrMs < pauseThresh) continue;
        cyclesFound++;

        // Walk back through consecutive conducted beats before pause
        let startIdx = i - 1;
        while (startIdx > 0) {
          const prevRr = (beats[startIdx].rTimeSec - beats[startIdx - 1].rTimeSec) * 1000;
          if (prevRr >= pauseThresh) break;
          startIdx--;
        }

        const prBeforePause = beats[i - 1].anterogradeP.prMs;
        const prCycleStart = beats[startIdx].anterogradeP.prMs;
        const prAfterPause = beats[i].anterogradeP.prMs;

        const progOk =
          prBeforePause !== null &&
          prCycleStart !== null &&
          i - 1 > startIdx &&
          prBeforePause - prCycleStart >= config.spec.avb2Mobitz1.minPrIncrementBeforePauseMs;
        const recOk =
          prBeforePause !== null &&
          prAfterPause !== null &&
          prBeforePause - prAfterPause >= config.spec.avb2Mobitz1.minPrRecoveryDropAfterPauseMs;

        if (progOk && recOk) validWenckebachCycles++;
        cycleNotes.push(
          `pausa#${cyclesFound}(RR=${Math.round(rrMs)}ms): PR_ini=${prCycleStart ?? 'N/A'}→PR_pre=${prBeforePause ?? 'N/A'}→PR_post=${prAfterPause ?? 'N/A'}`
        );
      }

      const ok = validWenckebachCycles >= 1;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `Al menos 1 ciclo Wenckebach: ΔPR pre-pausa ≥ +${config.spec.avb2Mobitz1.minPrIncrementBeforePauseMs} ms y caída post-pausa ≥ ${config.spec.avb2Mobitz1.minPrRecoveryDropAfterPauseMs} ms`,
        cycleNotes.length > 0
          ? `${validWenckebachCycles}/${cyclesFound} ciclos válidos (${cycleNotes.join('; ')})`
          : `Sin pausas detectadas (RR med corto=${Math.round(shortMedRr)} ms)`,
        leadII.confidence.anterogradeP
      );
    }

    case 'qrs_duration_wide': {
      const minMs = exp.condition.expectedValue as number;
      const durs = exp.leads
        .map((l) => analyses[l].meanQrsDurationMs)
        .filter((v): v is number => v !== null);
      const maxDur = durs.length > 0 ? Math.max(...durs) : null;
      const ok = maxDur !== null && maxDur >= minMs;
      if (!ok) failedLeads.push(...exp.leads);
      return makeResult(
        ok,
        `Duración QRS ≥ ${minMs} ms`,
        exp.leads.map((l) => `${l}: ${analyses[l].meanQrsDurationMs ?? 'N/A'} ms`).join('; '),
        mean(exp.leads.map((l) => analyses[l].confidence.qrsDuration))
      );
    }

    case 'qrs_duration_narrow': {
      const maxMs = exp.condition.expectedValue as number;
      const dur = leadII.meanQrsDurationMs;
      const ok = dur !== null && dur < maxMs;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `Duración QRS < ${maxMs} ms`,
        `II: ${dur ?? 'N/A'} ms`,
        leadII.confidence.qrsDuration
      );
    }

    case 'heart_rate_above': {
      const minHr = exp.condition.expectedValue as number;
      const hr = leadII.heartRateBpm;
      const ok = hr !== null && hr > minHr;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `FC > ${minHr} lpm`,
        `FC=${hr ?? 'N/A'} lpm`,
        leadII.confidence.rrRegularity
      );
    }

    case 'vt_p_dissociation_when_detectable': {
      const maxRatio = exp.condition.expectedValue as number;
      const hasDetectableP = exp.leads.some((l) => analyses[l].pWaveCount > 0);
      if (!hasDetectableP) {
        return makeResult(
          true,
          `Disociación AV (P:QRS ≤ ${maxRatio} o PR variable) cuando ondas P sean detectables`,
          'Sin ondas P detectables fuera de los complejos QRS anchos (no aplicable)',
          leadII.confidence.pCountVsQrs,
          false
        );
      }
      const bestLead = exp.leads.reduce((best, curr) =>
        analyses[curr].pWaveCount > analyses[best].pWaveCount ? curr : best
      );
      const a = analyses[bestLead];
      const ratio = a.pToQrsRatio ?? 0;
      const prs = a.anterogradeP.prIntervalsMs;
      const prStd = prs.length >= 3 ? round1(stdDev(prs)) : 0;
      const ok =
        ratio <= maxRatio ||
        ratio >= 1.08 ||
        prStd >= config.spec.vtMono.minDissociationPrStdMs;
      if (!ok) failedLeads.push(bestLead);
      return makeResult(
        ok,
        `Disociación AV cuando P detectables (P:QRS ≤ ${maxRatio} o ≥ 1.08 o std PR ≥ ${config.spec.vtMono.minDissociationPrStdMs} ms)`,
        `${bestLead}: P=${a.pWaveCount}, QRS=${a.qrsCount}, ratio=${ratio}, stdPR=${prStd} ms`,
        a.confidence.pCountVsQrs
      );
    }

    case 'vfib_no_identifiable_qrs': {
      const maxQrs = exp.condition.expectedValue as number;
      const maxOrg = config.spec.vfib.maxOrganizationScore;
      const details: string[] = [];
      for (const lead of exp.leads) {
        const a = analyses[lead];
        const ok = a.qrsCount <= maxQrs || a.qrsOrganizationScore <= maxOrg;
        if (!ok) failedLeads.push(lead);
        details.push(`${lead}: QRS=${a.qrsCount}, org=${a.qrsOrganizationScore}`);
      }
      return makeResult(
        failedLeads.length === 0,
        `Sin QRS identificables (QRS ≤ ${maxQrs} u org ≤ ${maxOrg})`,
        details.join('; '),
        mean(exp.leads.map((l) => analyses[l].confidence.qrsDetection))
      );
    }

    case 'vfib_variable_amplitude': {
      const sig = signals.II;
      const winSamples = Math.max(10, Math.round(fs * 1.0));
      const windowPtps: number[] = [];
      for (let start = 0; start + winSamples <= sig.length; start += winSamples) {
        let minV = Infinity;
        let maxV = -Infinity;
        for (let i = start; i < start + winSamples; i++) {
          if (sig[i] < minV) minV = sig[i];
          if (sig[i] > maxV) maxV = sig[i];
        }
        windowPtps.push(maxV - minV);
      }
      const maxPtp = windowPtps.length > 0 ? Math.max(...windowPtps) : 0;
      const minPtp = windowPtps.length > 0 ? Math.min(...windowPtps) : 0;
      const varRatio = maxPtp > 1e-4 ? round3((maxPtp - minPtp) / maxPtp) : 0;
      const ok = varRatio >= config.spec.vfib.minAmplitudeVariationRatio;
      if (!ok) failedLeads.push('II');
      return makeResult(
        ok,
        `Variación de amplitud entre ventanas ≥ ${Math.round(config.spec.vfib.minAmplitudeVariationRatio * 100)}%`,
        `variación=${Math.round(varRatio * 100)}% (min=${round3(minPtp)} mV, max=${round3(maxPtp)} mV)`,
        0.85
      );
    }

    case 'asystole_isoelectric': {
      const maxPtp = exp.condition.expectedValue as number;
      const details: string[] = [];
      for (const lead of exp.leads) {
        const ptp = analyses[lead].signalStats.peakToPeakMv;
        if (ptp >= maxPtp) failedLeads.push(lead);
        details.push(`${lead}:${ptp}`);
      }
      return makeResult(
        failedLeads.length === 0,
        `Amplitud pico-a-pico < ${maxPtp} mV en las 12 derivaciones`,
        `ptp(mV)=[${details.join(', ')}]`,
        0.95
      );
    }

    case 'axis_coherence_i_avf': {
      if (axis.measuredAxisDeg === null || axis.angularDiffDeg === null) {
        return makeResult(
          false,
          `Eje medido coherente con eje esperado (${axis.expectedAxisDeg}° ± ${config.common.axisToleranceDeg}°)`,
          `No se pudo determinar eje neto desde I (${axis.netQrsByFrontalLeadMv.I} mV) y aVF (${axis.netQrsByFrontalLeadMv.aVF} mV)`,
          0.35
        );
      }
      const ok = axis.angularDiffDeg <= config.common.axisToleranceDeg;
      if (!ok) failedLeads.push('I', 'aVF');
      return makeResult(
        ok,
        `Eje desde I/aVF dentro de ${axis.expectedAxisDeg}° ± ${config.common.axisToleranceDeg}°`,
        `Eje medido=${axis.measuredAxisDeg}° (esperado=${axis.expectedAxisDeg}°, Δ=${axis.angularDiffDeg}°, I=${axis.netQrsByFrontalLeadMv.I} mV, aVF=${axis.netQrsByFrontalLeadMv.aVF} mV)`,
        leadII.confidence.qrsDetection
      );
    }

    case 'lead_amplitude_polarity_sanity': {
      const reasons: string[] = [];

      // 1. Check no lead has impossible huge voltage
      for (const lead of ALL_LEADS) {
        const ptp = analyses[lead].signalStats.peakToPeakMv;
        if (ptp > config.common.maxImpossibleLeadAmplitudeMv) {
          failedLeads.push(lead);
          reasons.push(`${lead} ptp=${ptp} mV > ${config.common.maxImpossibleLeadAmplitudeMv} mV`);
        }
      }

      // 2. Check Einthoven & Goldberger laws
      if (axis.einthovenMaxResidualMv > config.common.einthovenMaxResidualMv) {
        failedLeads.push('I', 'II', 'III');
        reasons.push(
          `Residual Einthoven |II-(I+III)|=${axis.einthovenMaxResidualMv} mV > ${config.common.einthovenMaxResidualMv} mV`
        );
      }
      if (axis.goldbergerMaxResidualMv > config.common.goldbergerMaxResidualMv) {
        failedLeads.push('aVR', 'aVL', 'aVF');
        reasons.push(
          `Residual Goldberger |aVR+aVL+aVF|=${axis.goldbergerMaxResidualMv} mV > ${config.common.goldbergerMaxResidualMv} mV`
        );
      }

      // 3. Check frontal lead polarities against measured axis from I & aVF
      if (axis.measuredAxisDeg !== null) {
        const tolDeg = config.common.frontalLeadPolarityToleranceDeg;
        const oppStartDeg = 180 - tolDeg;
        for (const [lead, leadAngle] of Object.entries(FRONTAL_LEAD_ANGLES_DEG) as Array<
          [keyof typeof FRONTAL_LEAD_ANGLES_DEG, number]
        >) {
          const net = axis.netQrsByFrontalLeadMv[lead];
          if (Math.abs(net) < config.common.minNetQrsForAxisMv) continue;
          const diffFromLeadAxis = angularDiffDeg(axis.measuredAxisDeg, leadAngle);
          // Away from perpendicular zone (~90°): if aligned (< 180 - tolDeg -> wait: tolDeg = 102 means outside [78, 102])
          if (diffFromLeadAxis < oppStartDeg) {
            // Must be positive
            if (net < 0) {
              failedLeads.push(lead);
              reasons.push(
                `${lead} negativa (${net} mV) imposible con eje ${axis.measuredAxisDeg}° (Δ=${round1(diffFromLeadAxis)}°)`
              );
            }
          } else if (diffFromLeadAxis > tolDeg) {
            // Must be negative
            if (net > 0) {
              failedLeads.push(lead);
              reasons.push(
                `${lead} positiva (+${net} mV) imposible con eje ${axis.measuredAxisDeg}° (Δ=${round1(diffFromLeadAxis)}°)`
              );
            }
          }
        }
      }

      const uniqueFailed = Array.from(new Set(failedLeads));
      failedLeads.length = 0;
      failedLeads.push(...uniqueFailed);

      return makeResult(
        failedLeads.length === 0,
        `Amplitud ≤ ${config.common.maxImpossibleLeadAmplitudeMv} mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje`,
        reasons.length > 0
          ? reasons.join('; ')
          : `OK (Einthoven max=${axis.einthovenMaxResidualMv} mV, Goldberger max=${axis.goldbergerMaxResidualMv} mV, eje=${axis.measuredAxisDeg ?? 'N/A'}°)`,
        leadII.confidence.qrsDetection
      );
    }
  }
}

export interface EvaluateMorphologyOptions {
  durationSec?: number;
  fs?: number;
  config?: MorphologyThresholdsConfig;
}

export function evaluateMorphologyWithSignals(
  params: EcgParameters,
  options: EvaluateMorphologyOptions = {}
): { evaluation: MorphologyEvaluationResult; signals: Record<StandardLeadName, Float32Array> } {
  const config = options.config ?? DEFAULT_MORPHOLOGY_CONFIG;
  const durationSec = options.durationSec ?? config.spec.defaultDurationSec;
  const fs = options.fs ?? config.spec.defaultFs;

  const sampleCount = Math.max(1, Math.floor(durationSec * fs));
  const signals = generateTwelveLeadChunk(params, 0, sampleCount, fs);
  const analyses = {} as Record<StandardLeadName, SignalAnalysisResult>;

  for (const lead of ALL_LEADS) {
    analyses[lead] = analyzeSignal(signals[lead], fs, lead, config);
  }

  const specTable =
    config === DEFAULT_MORPHOLOGY_CONFIG ? MORPHOLOGY_SPEC : buildMorphologySpec(config);
  const specList = specTable[params.rhythmId] ?? [];
  const specStatus = MORPHOLOGY_SPEC_META[params.rhythmId].status;
  const axisMeasurement = computeFrontalAxisMeasurement(signals, analyses, params);

  const expectations = specList.map((exp) =>
    evaluateExpectation(exp, params, signals, analyses, axisMeasurement, durationSec, fs, config)
  );

  let errorCount = 0;
  let warningCount = 0;
  for (const ev of expectations) {
    if (ev.applicable && !ev.passed) {
      if (ev.severity === 'error') errorCount++;
      else warningCount++;
    }
  }

  return {
    evaluation: {
      rhythmId: params.rhythmId,
      specStatus,
      durationSec,
      fs,
      passed: errorCount === 0,
      errorCount,
      warningCount,
      expectations,
      axisMeasurement,
      analysesByLead: analyses,
    },
    signals,
  };
}

/**
 * Evaluates a generated 12-lead ECG purely from its synthesized raw signals
 * against MORPHOLOGY_SPEC[params.rhythmId].
 */
export function evaluateMorphology(
  params: EcgParameters,
  options: EvaluateMorphologyOptions = {}
): MorphologyEvaluationResult {
  return evaluateMorphologyWithSignals(params, options).evaluation;
}
