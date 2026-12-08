import { RhythmId } from '../types/ecg';

/**
 * Editable configuration for ECG morphology signal analysis and audit thresholds.
 * Tune any percentage, window (ms), or voltage (mV) threshold here without touching analyzer code.
 */
export interface MorphologyThresholdsConfig {
  /** Signal preprocessing & filtering */
  dsp: {
    /** High-pass subtraction window (ms) for QRS detection band (~5 Hz cutoff) */
    qrsHighpassWindowMs: number;
    /** Low-pass smoothing window (ms) for QRS detection band (~18 Hz) */
    qrsLowpassWindowMs: number;
    /** Moving-window integration width (ms) for QRS energy envelope */
    mwiWindowMs: number;
    /** Zero-phase smoothing window (ms) to suppress 60 Hz & EMG noise (~16.7 ms = 60 Hz notch) */
    cleanLowpassMs: number;
    /** Window (ms) used to estimate slow respiratory baseline wander */
    baselineWanderWindowMs: number;
  };

  /** Arrest, QRS detection & chaotic-rhythm rejection */
  qrs: {
    /** Maximum cleaned peak-to-peak amplitude (mV) treated as electrical asystole */
    asystoleMaxPeakToPeakMv: number;
    /** Minimum absolute QRS excursion (mV) above local baseline */
    minQrsAmplitudeMv: number;
    /** Minimum percentage of median/95th-pct MWI energy to accept a QRS peak */
    minMwiRatioOfRef: number;
    /** Refractory period (ms) between consecutive QRS peaks */
    refractoryMs: number;
    /** Maximum distance (ms) to walk back from R peak to find QRS onset */
    searchOnsetBackMs: number;
    /** Maximum distance (ms) to walk forward from R peak to find J point (QRS offset) */
    searchOffsetForwardMs: number;
    /** Fraction of peak |dV/dt| where QRS slope flattens into PR or J-point */
    slopeStopRatio: number;
    /** Fraction of local QRS peak-to-peak amplitude near isoelectric baseline */
    ampReturnRatio: number;
    /** Minimum sustained flat duration (ms) confirming QRS onset/offset */
    sustainFlatMs: number;
    /** Minimum QRS organization score (0..1) below which undulations are chaotic (VFib) */
    minOrganizationScore: number;
    /** Narrow vs wide QRS clinical cutoff (ms) */
    wideQrsThresholdMs: number;
  };

  /** RR regularity & electrical alternans */
  rhythm: {
    /** Maximum coefficient of variation (CV = std/mean) considered regular */
    regularMaxRrCv: number;
    /** Minimum CV considered irregularly irregular (AFib) */
    afibMinRrCv: number;
    /** Minimum relative amplitude swing (%) between consecutive QRS for alternans */
    alternansMinDeltaRatio: number;
    /** Minimum fraction of beat pairs showing opposing polarity of amplitude delta */
    alternansMinSignFlipRatio: number;
  };

  /** Anterograde P wave & extra non-conducted diastolic P waves */
  pWave: {
    /** Max search start before QRS onset (ms) for conducted P wave */
    searchStartBeforeQrsOnsetMs: number;
    /** Search stop before QRS onset (ms) */
    searchEndBeforeQrsOnsetMs: number;
    /** Minimum absolute P wave amplitude (mV) */
    minAmplitudeMv: number;
    /** Minimum P amplitude as percentage of local QRS peak-to-peak */
    minPercentOfQrs: number;
    /** Minimum SNR relative to residual noise RMS */
    minSnrOverNoise: number;
    /** Expected minimum/maximum P duration (ms) */
    minWidthMs: number;
    maxWidthMs: number;
    /** Physiological PR range (ms) */
    normalPrMinMs: number;
    normalPrMaxMs: number;
    /** Minimum PR progression delta (ms) in Wenckebach (Mobitz I) */
    mobitz1MinPrIncrementMs: number;
  };

  /** Retrograde P' wave (J-point to T-wave onset) */
  pPrime: {
    /** Search offset relative to J-point (ms) allowing terminal QRS slurring / pseudo-r' */
    searchStartAfterJMs: number;
    /** Max search window after QRS onset (ms) when T onset is late */
    searchMaxAfterQrsOnsetMs: number;
    /** Minimum absolute P' amplitude (mV) */
    minAmplitudeMv: number;
    /** Minimum P' amplitude as percentage of local QRS peak-to-peak */
    minPercentOfQrs: number;
    /** Minimum SNR relative to residual noise RMS */
    minSnrOverNoise: number;
    /** Short vs long RP' cutoff measured from QRS onset (ms) */
    shortRpCutoffMs: number;
  };

  /** ST segment & T wave */
  repolarization: {
    /** Standard ST measurement point after J-point (ms) */
    stPointAfterJMs: number;
    /** Averaging half-window (ms) centered at J + 60 ms */
    stHalfWindowMs: number;
    /** ST elevation/depression clinical thresholds (mV) */
    stElevationThresholdMv: number;
    stDepressionThresholdMv: number;
    /** T-wave search window start after J-point (ms) */
    tSearchAfterJMs: number;
    /** T-wave search window max end after QRS onset (ms) */
    tSearchMaxAfterQrsOnsetMs: number;
    /** Minimum absolute T-wave amplitude (mV) */
    tMinAmplitudeMv: number;
    /** Minimum T amplitude as percentage of local QRS peak-to-peak */
    tMinPercentOfQrs: number;
  };

  /** Atrial flutter / fibrillation baseline scan */
  atrialActivity: {
    /** Expected flutter wave frequency band (Hz = waves/60s, e.g. 240–360/min) */
    flutterMinHz: number;
    flutterMaxHz: number;
    /** Minimum flutter peak-to-peak excursion (mV) */
    flutterMinPeakToPeakMv: number;
  };
}

export const DEFAULT_MORPHOLOGY_CONFIG: MorphologyThresholdsConfig = {
  dsp: {
    qrsHighpassWindowMs: 38,
    qrsLowpassWindowMs: 6,
    mwiWindowMs: 64,
    cleanLowpassMs: 16,
    baselineWanderWindowMs: 600,
  },
  qrs: {
    asystoleMaxPeakToPeakMv: 0.15,
    minQrsAmplitudeMv: 0.16,
    minMwiRatioOfRef: 0.22,
    refractoryMs: 200,
    searchOnsetBackMs: 115,
    searchOffsetForwardMs: 135,
    slopeStopRatio: 0.045,
    ampReturnRatio: 0.045,
    sustainFlatMs: 6,
    minOrganizationScore: 0.36,
    wideQrsThresholdMs: 120,
  },
  rhythm: {
    regularMaxRrCv: 0.075,
    afibMinRrCv: 0.09,
    alternansMinDeltaRatio: 0.14,
    alternansMinSignFlipRatio: 0.65,
  },
  pWave: {
    searchStartBeforeQrsOnsetMs: 270,
    searchEndBeforeQrsOnsetMs: 16,
    minAmplitudeMv: 0.032,
    minPercentOfQrs: 0.035,
    minSnrOverNoise: 2.3,
    minWidthMs: 30,
    maxWidthMs: 155,
    normalPrMinMs: 120,
    normalPrMaxMs: 200,
    mobitz1MinPrIncrementMs: 25,
  },
  pPrime: {
    searchStartAfterJMs: 4,
    searchMaxAfterQrsOnsetMs: 220,
    minAmplitudeMv: 0.028,
    minPercentOfQrs: 0.03,
    minSnrOverNoise: 2.1,
    shortRpCutoffMs: 70,
  },
  repolarization: {
    stPointAfterJMs: 60,
    stHalfWindowMs: 8,
    stElevationThresholdMv: 0.10,
    stDepressionThresholdMv: -0.05,
    tSearchAfterJMs: 55,
    tSearchMaxAfterQrsOnsetMs: 520,
    tMinAmplitudeMv: 0.04,
    tMinPercentOfQrs: 0.045,
  },
  atrialActivity: {
    flutterMinHz: 4.0,
    flutterMaxHz: 6.0,
    flutterMinPeakToPeakMv: 0.075,
  },
};

/** Optional per-pathology override hook (populated/used in Fase 3 if needed) */
export type RhythmThresholdOverrides = Partial<Record<RhythmId, Partial<MorphologyThresholdsConfig>>>;
