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

  /** Fase 3: Per-pathology specification & common rule thresholds (editable) */
  spec: {
    /** Default signal duration (s) and sampling rate (Hz) used when evaluating specs */
    defaultDurationSec: number;
    defaultFs: number;
    /** NSR: acceptable P:QRS ratio range and minimum anterograde P presence ratio */
    nsr: {
      minPToQrsRatio: number;
      maxPToQrsRatio: number;
      minPPresenceRatio: number;
    };
    /** AVNRT: max RP' beyond QRS onset and terminal deflection diff vs NSR baseline */
    avnrt: {
      maxRpFromQrsOnsetMs: number;
      maxRetroPPresenceBeyondCutoff: number;
      terminalWindowStartBeforeJMs: number;
      terminalWindowEndAfterJMs: number;
      pseudoRPrimeV1MinDiffMv: number;
      pseudoSInferiorMinDiffMv: number;
      nsrReferenceHeartRateBpm: number;
    };
    /** AVRT: retrograde P' timing, alternans warning & high-HR ST depression */
    avrt: {
      minRpFromQrsOnsetMs: number;
      minRpFromJMs: number;
      minRetroPPresenceRatio: number;
      highHrThresholdBpm: number;
      stDepressionThresholdMv: number;
    };
    /** AFib: max organized P presence ratio */
    afib: {
      minRrCv: number;
      maxOrganizedPPresenceRatio: number;
    };
    /** AFlutter: F-wave rate range (/min), negative dominance & 2:1 ventricular rate */
    aflutter: {
      minFlutterRatePerMin: number;
      maxFlutterRatePerMin: number;
      minNegativeFraction: number;
      minInferiorLeadsPassing: number;
      twoToOneTargetHrBpm: number;
      twoToOneHrToleranceBpm: number;
      twoToOneMaxRrCv: number;
    };
    /** AVB 3rd degree: PP regular, RR regular & slower, P > QRS, variable PR */
    avb3: {
      maxPpCv: number;
      maxRrCv: number;
      minPToQrsRatio: number;
      minPrStdMs: number;
    };
    /** AVB 2nd degree Mobitz I: Wenckebach PR progression, pause, PR recovery */
    avb2Mobitz1: {
      pauseRrMultiplier: number;
      minPrIncrementBeforePauseMs: number;
      minPrRecoveryDropAfterPauseMs: number;
    };
    /** VT monomorphic: wide regular QRS, HR > 100, AV dissociation when P detectable */
    vtMono: {
      minQrsDurationMs: number;
      minHeartRateBpm: number;
      maxRrCv: number;
      maxPToQrsRatioWhenDissociated: number;
      minDissociationPrStdMs: number;
    };
    /** VFib: no identifiable QRS, variable amplitude envelope */
    vfib: {
      maxIdentifiableQrsCount: number;
      maxOrganizationScore: number;
      minAmplitudeVariationRatio: number;
    };
    /** Asystole: isoelectric in all 12 leads */
    asystole: {
      maxPeakToPeakMv: number;
    };
  };

  /** Fase 3: Common morphology rules applied across rhythms */
  common: {
    minSinusPPresenceRatio: number;
    narrowQrsMaxMs: number;
    wideQrsMinMs: number;
    minNetQrsForAxisMv: number;
    axisToleranceDeg: number;
    maxImpossibleLeadAmplitudeMv: number;
    einthovenMaxResidualMv: number;
    goldbergerMaxResidualMv: number;
    frontalLeadPolarityToleranceDeg: number;
    /** Rhythm lists controlling which common rules apply */
    sinusPRhythms: RhythmId[];
    narrowQrsRhythms: RhythmId[];
    wideQrsRhythms: RhythmId[];
    axisExemptRhythms: RhythmId[];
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
  spec: {
    defaultDurationSec: 10,
    defaultFs: 500,
    nsr: {
      minPToQrsRatio: 0.85,
      maxPToQrsRatio: 1.15,
      minPPresenceRatio: 0.75,
    },
    avnrt: {
      maxRpFromQrsOnsetMs: 70,
      maxRetroPPresenceBeyondCutoff: 0.35,
      terminalWindowStartBeforeJMs: 18,
      terminalWindowEndAfterJMs: 42,
      pseudoRPrimeV1MinDiffMv: 0.022,
      pseudoSInferiorMinDiffMv: 0.022,
      nsrReferenceHeartRateBpm: 75,
    },
    avrt: {
      minRpFromQrsOnsetMs: 70,
      minRpFromJMs: 10,
      minRetroPPresenceRatio: 0.5,
      highHrThresholdBpm: 150,
      stDepressionThresholdMv: -0.05,
    },
    afib: {
      minRrCv: 0.09,
      maxOrganizedPPresenceRatio: 0.35,
    },
    aflutter: {
      minFlutterRatePerMin: 250,
      maxFlutterRatePerMin: 350,
      minNegativeFraction: 0.50,
      minInferiorLeadsPassing: 2,
      twoToOneTargetHrBpm: 150,
      twoToOneHrToleranceBpm: 25,
      twoToOneMaxRrCv: 0.075,
    },
    avb3: {
      maxPpCv: 0.075,
      maxRrCv: 0.075,
      minPToQrsRatio: 1.05,
      minPrStdMs: 25,
    },
    avb2Mobitz1: {
      pauseRrMultiplier: 1.4,
      minPrIncrementBeforePauseMs: 25,
      minPrRecoveryDropAfterPauseMs: 20,
    },
    vtMono: {
      minQrsDurationMs: 120,
      minHeartRateBpm: 100,
      maxRrCv: 0.075,
      maxPToQrsRatioWhenDissociated: 0.92,
      minDissociationPrStdMs: 25,
    },
    vfib: {
      maxIdentifiableQrsCount: 0,
      maxOrganizationScore: 0.36,
      minAmplitudeVariationRatio: 0.25,
    },
    asystole: {
      maxPeakToPeakMv: 0.15,
    },
  },
  common: {
    minSinusPPresenceRatio: 0.65,
    narrowQrsMaxMs: 120,
    wideQrsMinMs: 120,
    minNetQrsForAxisMv: 0.08,
    axisToleranceDeg: 35,
    maxImpossibleLeadAmplitudeMv: 5.5,
    einthovenMaxResidualMv: 0.15,
    goldbergerMaxResidualMv: 0.15,
    frontalLeadPolarityToleranceDeg: 102,
    sinusPRhythms: [
      'nsr',
      'sinus_brady',
      'sinus_tachy',
      'sinus_arrhythmia',
      'sinus_pause',
      'sinoatrial_block',
      'sinoatrial_block_type2',
      'sick_sinus',
      'sick_sinus_tachy_brady',
      'inappropriate_sinus_tachy',
      'avb_1',
      'avb_2_mobitz1',
      'avb_2_mobitz2',
      'avb_2_2to1',
      'avb_2_advanced',
      'phase3_aberrancy',
      'phase4_aberrancy',
      'rbbb',
      'incomplete_rbbb',
      'lbbb',
      'lbbb_incomplete',
      'lafb',
      'lpfb',
      'bifascicular_block',
      'trifascicular_block',
      'trifascicular_complete',
      'ivcd',
      'wpw',
      'wpw_intermittent',
      'interatrial_block_partial',
      'mahaim_preexcitation',
      'subendocardial_ischemia',
      'ischemia_circumferential_nstemi',
      'lmca_avr_pattern',
      'stemi_anteroseptal',
      'stemi_septal',
      'stemi_anterior',
      'stemi_anterior_concave',
      'stemi_anterior_straight',
      'stemi_high_j_straight',
      'stemi_high_j_plateau',
      'stemi_high_j_concave',
      'stemi_high_j_convex',
      'stemi_anterior_minimal',
      'stemi_extensive_anterior',
      'stemi_tombstone',
      'stemi_anterolateral',
      'stemi_high_lateral',
      'stemi_low_lateral',
      'stemi_inferior',
      'stemi_inferior_concave',
      'stemi_inferior_straight',
      'stemi_inferior_high_j_plateau',
      'stemi_inferior_high_j_convex',
      'stemi_inferior_minimal',
      'stemi_inferolateral',
      'stemi_lateral',
      'stemi_circumflex_lateral',
      'stemi_apical',
      'stemi_posterior',
      'stemi_inferoposterior',
      'stemi_posterolateral',
      'stemi_biventricular',
      'atrial_infarction',
      'atrial_infarction_isolated',
      'aslanger_pattern',
      'rv_infarction',
      'sgarbossa_lbbb',
      'cabrera_chapman_lbbb',
      'nstemi',
      'nonspecific_st_t',
      'subacute_stemi_qs',
      'old_q_infarct',
      'old_q_inferior',
      'old_q_lateral',
      'ventricular_aneurysm',
      'ventricular_aneurysm_inferior',
      'dressler_syndrome',
      'wellens_type_a',
      'wellens_type_b',
      'de_winter',
      'hyperacute_t',
      'prinzmetal_vasospasm',
      'reperfusion_t_inversion',
      'pericarditis',
      'pericarditis_stage2',
      'pericarditis_stage3',
      'pericarditis_stage4',
      'myopericarditis',
      'spiked_helmet_sign',
      'brugada_type1',
      'brugada_type2',
      'brugada_phenocopy',
      'long_qt',
      'short_qt',
      'early_repolarization',
      'takotsubo',
      'cardiac_memory',
      'hcm_septal',
      'chagas_cardiomyopathy',
      'ebstein_anomaly',
      'katz_wachtel',
      's1q3t3',
      'isolated_q3',
      'poor_r_progression',
      'electrical_alternans',
      'low_voltage_qrs',
      'low_voltage_limb',
      'amyloidosis_low_voltage',
      'copd_emphysema',
      'juvenile_t_wave',
      'epsilon_waves',
      'lvh_strain',
      'lvh_extreme_voltage',
      'hcm_apical',
      'pompe_disease',
      'athlete_high_voltage',
      'rvh',
      'rvh_extreme',
      'lae',
      'rae',
      'lgl_syndrome',
      'haissaguerre_syndrome',
      'kounis_syndrome',
      'andersen_tawil',
      'cerebral_t_waves',
      'hyperkalemia_mild',
      'hypokalemia',
      'hypokalemia_flat_stt',
      'hypokalemia_flat_st_no_u',
      'hypokalemia_inverted_t',
      'hypokalemia_severe',
      'hypercalcemia',
      'hypercalcemia_severe',
      'hypocalcemia',
      'hypocalcemia_severe',
      'hypomagnesemia',
      'hypothermia',
      'hypothyroidism',
      'digitalis_effect',
      'tca_toxicity',
      'sodium_channel_blocker_toxicity',
      'metabolic_acidosis',
      'pacemaker_aai',
      'pacemaker_ddd',
      'pacemaker_crt',
      'lead_reversal_la_ll',
      'normal_male_pattern',
      'high_v1_v2_misplacement',
      'sinus_tachy_p_on_t',
      'isolated_t_inversion_diii_avl',
      'bifid_notched_t_wave',
      'early_precordial_transition',
      'physiological_short_pr',
      'tachycardia_upsloping_st',
      'avb1_extreme_p_on_t',
      'nstemi_flat_t',
      'nstemi_t_pseudonormalization',
      'precordial_v2_v4_swap',
      'beta_blocker_therapeutic',
      'pediatric_sinus_baseline',
      'pregnancy_physiological_ecg',
      'obesity_horizontal_axis',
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
    ],
    narrowQrsRhythms: [
      'nsr',
      'sinus_brady',
      'sinus_tachy',
      'sinus_arrhythmia',
      'sinus_pause',
      'sinoatrial_block',
      'sinoatrial_block_type2',
      'sick_sinus',
      'sick_sinus_tachy_brady',
      'wandering_pacemaker',
      'inappropriate_sinus_tachy',
      'ectopic_atrial_rhythm',
      'pac',
      'blocked_pac',
      'atach',
      'atach_variable',
      'pat_with_block',
      'mat',
      'aflutter',
      'aflutter_variable',
      'aflutter_atypical',
      'afib',
      'avnrt',
      'avrt',
      'pjrt_coumel',
      'dual_av_nodal_double_fire',
      'junctional_ectopic_tachy',
      'svt',
      'narrow_regular_tachy',
      'junctional_escape',
      'accelerated_junctional',
      'junctional_tachy',
      'pjc',
      'phase3_aberrancy',
      'phase4_aberrancy',
      'avb_1',
      'avb_2_mobitz1',
      'av_dissociation_isorhythmic',
      'incomplete_rbbb',
      'lbbb_incomplete',
      'lafb',
      'lpfb',
      'interatrial_block_partial',
      'subendocardial_ischemia',
      'ischemia_circumferential_nstemi',
      'lmca_avr_pattern',
      'stemi_anteroseptal',
      'stemi_septal',
      'stemi_anterior',
      'stemi_anterior_concave',
      'stemi_anterior_straight',
      'stemi_high_j_straight',
      'stemi_high_j_plateau',
      'stemi_high_j_concave',
      'stemi_high_j_convex',
      'stemi_anterior_minimal',
      'stemi_extensive_anterior',
      'stemi_tombstone',
      'stemi_anterolateral',
      'stemi_high_lateral',
      'stemi_inferior',
      'stemi_inferior_concave',
      'stemi_inferior_straight',
      'stemi_inferior_high_j_plateau',
      'stemi_inferior_high_j_convex',
      'stemi_inferior_minimal',
      'stemi_inferolateral',
      'stemi_lateral',
      'stemi_circumflex_lateral',
      'stemi_low_lateral',
      'stemi_apical',
      'stemi_posterior',
      'stemi_inferoposterior',
      'stemi_posterolateral',
      'stemi_biventricular',
      'atrial_infarction',
      'atrial_infarction_isolated',
      'aslanger_pattern',
      'rv_infarction',
      'nstemi',
      'nonspecific_st_t',
      'subacute_stemi_qs',
      'old_q_infarct',
      'old_q_inferior',
      'old_q_lateral',
      'ventricular_aneurysm',
      'ventricular_aneurysm_inferior',
      'dressler_syndrome',
      'wellens_type_a',
      'wellens_type_b',
      'de_winter',
      'hyperacute_t',
      'prinzmetal_vasospasm',
      'reperfusion_t_inversion',
      'pericarditis',
      'pericarditis_stage2',
      'pericarditis_stage3',
      'pericarditis_stage4',
      'myopericarditis',
      'spiked_helmet_sign',
      'brugada_phenocopy',
      'long_qt',
      'short_qt',
      'early_repolarization',
      'takotsubo',
      'cardiac_memory',
      'hcm_septal',
      'katz_wachtel',
      's1q3t3',
      'isolated_q3',
      'poor_r_progression',
      'electrical_alternans',
      'low_voltage_qrs',
      'low_voltage_limb',
      'amyloidosis_low_voltage',
      'copd_emphysema',
      'juvenile_t_wave',
      'dextrocardia',
      'lvh_strain',
      'lvh_extreme_voltage',
      'hcm_apical',
      'pompe_disease',
      'athlete_high_voltage',
      'rvh',
      'rvh_extreme',
      'lae',
      'rae',
      'lgl_syndrome',
      'bayes_syndrome',
      'haissaguerre_syndrome',
      'kounis_syndrome',
      'andersen_tawil',
      'cerebral_t_waves',
      'hyperkalemia_mild',
      'hypokalemia',
      'hypokalemia_flat_stt',
      'hypokalemia_flat_st_no_u',
      'hypokalemia_inverted_t',
      'hypokalemia_severe',
      'hypercalcemia',
      'hypercalcemia_severe',
      'hypocalcemia',
      'hypocalcemia_severe',
      'hypomagnesemia',
      'hypothyroidism',
      'digitalis_effect',
      'digitalis_toxicity',
      'metabolic_acidosis',
      'pacemaker_aai',
      'lead_reversal_la_ra',
      'lead_reversal_la_ll',
      'normal_male_pattern',
      'high_v1_v2_misplacement',
      'pac_aberrant_rbbb',
      'sinus_tachy_p_on_t',
      'atrial_bigeminy',
      'atrial_trigeminy',
      'isolated_t_inversion_diii_avl',
      'bifid_notched_t_wave',
      'early_precordial_transition',
      'physiological_short_pr',
      'tachycardia_upsloping_st',
      'blocked_atrial_bigeminy',
      'avb1_extreme_p_on_t',
      'nstemi_flat_t',
      'nstemi_t_pseudonormalization',
      'precordial_v2_v4_swap',
      'beta_blocker_therapeutic',
      'pediatric_sinus_baseline',
      'pregnancy_physiological_ecg',
      'obesity_horizontal_axis',
      'atrial_quadrigeminy',
      'afib_post_conversion_pause',
      'lvh_voltage_only',
      'biauricular_enlargement',
      's1s2s3_pattern',
      'clockwise_rotation_isolated',
      'drug_induced_mild_lqt',
      'artifact_baseline_wander',
      'precordial_v1_v2_swap',
      'mason_likar_limb_shift',
      'calibration_error_gain_half',
      'calibration_error_gain_double',
    ],
    wideQrsRhythms: [
      'vt_mono',
      'vt_fascicular_verapamil',
      'fascicular_vt_anterior',
      'vt_outflow_tract',
      'vt_poly',
      'bidirectional_vt',
      'cpvt',
      'torsades',
      'wide_tachy',
      'idioventricular',
      'ventricular_escape',
      'riva',
      'agonal_rhythm',
      'frederick_syndrome',
      'rbbb',
      'lbbb',
      'sgarbossa_lbbb',
      'cabrera_chapman_lbbb',
      'bifascicular_block',
      'trifascicular_block',
      'trifascicular_complete',
      'ivcd',
      'mahaim_preexcitation',
      'avrt_antidromic',
      'chagas_cardiomyopathy',
      'ebstein_anomaly',
      'tca_toxicity',
      'sodium_channel_blocker_toxicity',
      'wpw_afib',
      'hyperkalemia_sinoventricular',
      'hyperkalemia_pre_sinusoidal',
      'hyperkalemia_sine_wave',
      'pacemaker',
      'pacemaker_ddd',
      'pacemaker_pmt',
      'pacemaker_runaway',
      'pacemaker_failure_capture',
      'pacemaker_oversensing',
      'bifascicular_rbbb_lpfb',
    ],
    axisExemptRhythms: [
      'asystole',
      'vfib',
      'artifact_motion',
      'artifact_ac_60hz',
      'artifact_loose_lead',
      'lead_reversal_rl_flatline',
      's1s2s3_pattern',
    ],
  },
};

/** Optional per-pathology override hook (populated/used in Fase 3 if needed) */
export type RhythmThresholdOverrides = Partial<Record<RhythmId, Partial<MorphologyThresholdsConfig>>>;
