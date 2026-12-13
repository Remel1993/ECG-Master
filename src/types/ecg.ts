export type ModuleId =
  | 'inicio'
  | 'fundamentos'
  | 'academia'
  | 'simulador'
  | 'biblioteca'
  | 'pizarra'
  | 'bibliografia'
  | 'emergencias'
  | 'evaluaciones'
  | 'progreso'
  | 'perfil'
  | 'configuracion';

export type DisplayTheme = 'monitor' | 'paper';

export type StandardLeadName =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6';

export type ExtendedRightLeadName = 'V3R' | 'V4R' | 'V5R' | 'V6R';
export type ExtendedPosteriorLeadName = 'V7' | 'V8' | 'V9';
export type ExtendedLeadName = ExtendedRightLeadName | ExtendedPosteriorLeadName;
export type LeadName = StandardLeadName | ExtendedLeadName;

export const ALL_LEADS: StandardLeadName[] = [
  'I', 'II', 'III',
  'aVR', 'aVL', 'aVF',
  'V1', 'V2', 'V3',
  'V4', 'V5', 'V6',
];

export const RIGHT_EXTENDED_LEADS: ExtendedRightLeadName[] = ['V3R', 'V4R', 'V5R', 'V6R'];
export const POSTERIOR_EXTENDED_LEADS: ExtendedPosteriorLeadName[] = ['V7', 'V8', 'V9'];
export const EXTENDED_LEADS: ExtendedLeadName[] = [
  ...RIGHT_EXTENDED_LEADS,
  ...POSTERIOR_EXTENDED_LEADS,
];
export const ALL_19_LEADS: LeadName[] = [...ALL_LEADS, ...EXTENDED_LEADS];

export type RhythmCategory =
  | 'Sinusales'
  | 'Auriculares'
  | 'Supraventriculares'
  | 'Ventriculares'
  | 'Bloqueos'
  | 'Otros';

export type MegaCategoryId =
  | 'sinusales'
  | 'supraventriculares'
  | 'ventriculares'
  | 'bloqueos_av'
  | 'conduccion_ramas'
  | 'coronarios_isquemia'
  | 'sindromes_especiales'
  | 'electrolitos_metabolicos'
  | 'paro_marcapasos'
  | 'artefactos_simulaciones';

export type DifficultyLevel = 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto';

export type RhythmId =
  // A. Sinusales
  | 'nsr'
  | 'sinus_brady'
  | 'sinus_tachy'
  | 'sinus_arrhythmia'
  | 'sinus_pause'
  | 'sinoatrial_block'
  | 'sick_sinus'
  | 'wandering_pacemaker'
  | 'inappropriate_sinus_tachy'
  | 'ectopic_atrial_rhythm'
  // B. Auriculares y Supraventriculares
  | 'pac'
  | 'blocked_pac'
  | 'atach'
  | 'atach_variable'
  | 'pat_with_block'
  | 'mat'
  | 'aflutter'
  | 'aflutter_variable'
  | 'aflutter_atypical'
  | 'afib'
  | 'wpw_afib'
  | 'avnrt'
  | 'avrt'
  | 'pjrt_coumel'
  | 'avrt_antidromic'
  | 'svt'
  | 'narrow_regular_tachy'
  | 'junctional_escape'
  | 'accelerated_junctional'
  | 'junctional_tachy'
  | 'pjc'
  | 'ashman_phenomenon'
  // C. Ventriculares
  | 'pvc'
  | 'pvc_polymorphic'
  | 'pvc_r_on_t'
  | 'interpolated_pvc'
  | 'ventricular_bigeminy'
  | 'ventricular_trigeminy'
  | 'ventricular_couplet'
  | 'vt_mono'
  | 'vt_fascicular_verapamil'
  | 'vt_outflow_tract'
  | 'nsvt'
  | 'vt_poly'
  | 'bidirectional_vt'
  | 'torsades'
  | 'vfib'
  | 'idioventricular'
  | 'ventricular_escape'
  | 'riva'
  | 'wide_tachy'
  // D. Bloqueos AV
  | 'avb_1'
  | 'avb_2_mobitz1'
  | 'avb_2_mobitz2'
  | 'avb_2_2to1'
  | 'avb_2_advanced'
  | 'avb_3'
  | 'av_dissociation_isorhythmic'
  // E. Bloqueos de Rama y Conducción
  | 'rbbb'
  | 'incomplete_rbbb'
  | 'lbbb'
  | 'lafb'
  | 'lpfb'
  | 'bifascicular_block'
  | 'trifascicular_block'
  | 'ivcd'
  | 'wpw'
  | 'interatrial_block_partial'
  | 'mahaim_preexcitation'
  // F. Síndromes Coronarios e Isquemia
  | 'subendocardial_ischemia'
  | 'lmca_avr_pattern'
  | 'stemi_anteroseptal'
  | 'stemi_septal'
  | 'stemi_anterior'
  | 'stemi_anterior_concave'
  | 'stemi_anterior_straight'
  | 'stemi_high_j_straight'
  | 'stemi_high_j_plateau'
  | 'stemi_high_j_concave'
  | 'stemi_high_j_convex'
  | 'stemi_anterior_minimal'
  | 'stemi_extensive_anterior'
  | 'stemi_tombstone'
  | 'stemi_anterolateral'
  | 'stemi_high_lateral'
  | 'stemi_inferior'
  | 'stemi_inferior_concave'
  | 'stemi_inferior_straight'
  | 'stemi_inferior_high_j_plateau'
  | 'stemi_inferior_high_j_convex'
  | 'stemi_inferior_minimal'
  | 'stemi_inferolateral'
  | 'stemi_lateral'
  | 'stemi_low_lateral'
  | 'stemi_apical'
  | 'stemi_posterior'
  | 'stemi_inferoposterior'
  | 'stemi_posterolateral'
  | 'atrial_infarction'
  | 'aslanger_pattern'
  | 'rv_infarction'
  | 'sgarbossa_lbbb'
  | 'nstemi'
  | 'nonspecific_st_t'
  | 'subacute_stemi_qs'
  | 'old_q_infarct'
  | 'old_q_inferior'
  | 'old_q_lateral'
  | 'ventricular_aneurysm'
  | 'wellens_type_a'
  | 'wellens_type_b'
  | 'de_winter'
  | 'hyperacute_t'
  | 'prinzmetal_vasospasm'
  | 'reperfusion_t_inversion'
  // G. Síndromes y Patrones Especiales
  | 'pericarditis'
  | 'pericarditis_stage2'
  | 'pericarditis_stage3'
  | 'pericarditis_stage4'
  | 'myopericarditis'
  | 'spiked_helmet_sign'
  | 'brugada_type1'
  | 'brugada_type2'
  | 'long_qt'
  | 'short_qt'
  | 'early_repolarization'
  | 'takotsubo'
  | 's1q3t3'
  | 'isolated_q3'
  | 'poor_r_progression'
  | 'electrical_alternans'
  | 'low_voltage_qrs'
  | 'low_voltage_limb'
  | 'amyloidosis_low_voltage'
  | 'copd_emphysema'
  | 'juvenile_t_wave'
  | 'epsilon_waves'
  | 'dextrocardia'
  | 'lvh_strain'
  | 'rvh'
  | 'lae'
  | 'rae'
  | 'lgl_syndrome'
  | 'bayes_syndrome'
  | 'haissaguerre_syndrome'
  | 'kounis_syndrome'
  | 'andersen_tawil'
  | 'cerebral_t_waves'
  // H. Electrolitos, Metabólicas y Fármacos
  | 'hyperkalemia_mild'
  | 'hyperkalemia_moderate'
  | 'hyperkalemia'
  | 'hyperkalemia_sinoventricular'
  | 'hyperkalemia_pre_sinusoidal'
  | 'hyperkalemia_sine_wave'
  | 'hypokalemia'
  | 'hypokalemia_flat_stt'
  | 'hypokalemia_inverted_t'
  | 'hypercalcemia'
  | 'hypocalcemia'
  | 'hypocalcemia_severe'
  | 'hypomagnesemia'
  | 'hypermagnesemia'
  | 'hypothermia'
  | 'hypothyroidism'
  | 'digitalis_effect'
  | 'digitalis_toxicity'
  | 'tca_toxicity'
  | 'ccb_bb_toxicity'
  | 'metabolic_acidosis'
  // I. Paro Cardiorrespiratorio y Marcapasos
  | 'pacemaker'
  | 'pacemaker_aai'
  | 'pacemaker_ddd'
  | 'pacemaker_crt'
  | 'pacemaker_fusion'
  | 'pacemaker_failure_capture'
  | 'pacemaker_failure_sense'
  | 'pacemaker_oversensing'
  | 'asystole'
  | 'pea'
  | 'agonal_rhythm'
  // J. Artefactos y Simulaciones Técnicas
  | 'artifact_motion'
  | 'artifact_ac_60hz'
  | 'lead_reversal_la_ra'
  | 'lead_reversal_la_ll'
  | 'lead_reversal_rl_flatline'
  | 'artifact_loose_lead'
  // K. Ritmos y Patrones Adicionales (32 nuevos para expansión 200 ritmos / 1000 ECG)
  | 'atrial_infarction_isolated'
  | 'brugada_phenocopy'
  | 'cabrera_chapman_lbbb'
  | 'cardiac_memory'
  | 'chagas_cardiomyopathy'
  | 'cpvt'
  | 'dressler_syndrome'
  | 'dual_av_nodal_double_fire'
  | 'ebstein_anomaly'
  | 'fascicular_vt_anterior'
  | 'frederick_syndrome'
  | 'hcm_septal'
  | 'hypercalcemia_severe'
  | 'hypokalemia_severe'
  | 'ischemia_circumferential_nstemi'
  | 'junctional_ectopic_tachy'
  | 'katz_wachtel'
  | 'lbbb_incomplete'
  | 'pacemaker_pmt'
  | 'pacemaker_runaway'
  | 'phase3_aberrancy'
  | 'phase4_aberrancy'
  | 'sick_sinus_tachy_brady'
  | 'sinoatrial_block_type2'
  | 'sodium_channel_blocker_toxicity'
  | 'stemi_biventricular'
  | 'stemi_circumflex_lateral'
  | 'trifascicular_complete'
  | 'ventricular_aneurysm_inferior'
  | 'wpw_intermittent'
  // L. Ritmos y Patrones de Alto Voltaje Extremo
  | 'hcm_apical'
  | 'lvh_extreme_voltage'
  | 'pompe_disease'
  | 'athlete_high_voltage'
  | 'rvh_extreme'
  // M. Variantes Cotidianas y Matices Clínicos Diarios
  | 'hypokalemia_flat_st_no_u'
  | 'normal_male_pattern'
  | 'high_v1_v2_misplacement'
  | 'pac_aberrant_rbbb'
  | 'sinus_tachy_p_on_t'
  | 'atrial_bigeminy'
  | 'atrial_trigeminy'
  | 'isolated_t_inversion_diii_avl'
  | 'bifid_notched_t_wave'
  | 'early_precordial_transition'
  | 'physiological_short_pr'
  // N. SCASEST Aplanados y Trampas Cotidianas Adicionales
  | 'nstemi_flat_t'
  | 'nstemi_t_pseudonormalization'
  | 'tachycardia_upsloping_st'
  | 'blocked_atrial_bigeminy'
  | 'avb1_extreme_p_on_t'
  | 'precordial_v2_v4_swap'
  // O. Diagnósticos y Trazados Cotidianos Adicionales
  | 'beta_blocker_therapeutic'
  | 'pediatric_sinus_baseline'
  | 'pregnancy_physiological_ecg'
  | 'obesity_horizontal_axis'
  | 'atrial_quadrigeminy'
  | 'afib_post_conversion_pause'
  | 'ventricular_quadrigeminy'
  | 'ventricular_parasystole'
  | 'bifascicular_rbbb_lpfb'
  | 'rate_dependent_lbbb'
  | 'lvh_voltage_only'
  | 'biauricular_enlargement'
  | 's1s2s3_pattern'
  | 'clockwise_rotation_isolated'
  | 'drug_induced_mild_lqt'
  | 'artifact_baseline_wander'
  | 'precordial_v1_v2_swap'
  | 'mason_likar_limb_shift'
  | 'calibration_error_50mms'
  | 'calibration_error_gain_half'
  | 'calibration_error_gain_double';

export type EcgVariantMod =
  | 'atrial_bigeminy'
  | 'atrial_trigeminy'
  | 'ventricular_triplet'
  | 'nonresp_sinus_arrhythmia'
  | 'ectopic_atrial'
  | 'brugada_type3'
  | 'hcm_apical'
  | 'dcm'
  | 'myocarditis'
  | 'stemi_resolving'
  | 'stemi_concave'
  | 'stemi_straight'
  | 'stemi_high_j_concave'
  | 'stemi_high_j_straight'
  | 'stemi_high_j_plateau'
  | 'stemi_high_j_convex'
  | 'stemi_minimal'
  | 'pseudonorm_t'
  | 'fine_vfib'
  | 'coarse_vfib'
  | 'ist';

export interface EcgParameters {
  rhythmId: RhythmId;
  heartRate: number; // bpm (0 - 300)
  rrRegularity: number; // 0 = perfectly regular, 1 = marked irregularity
  amplitudeMv: number; // global QRS gain scale (0.2 - 3.0 mV)
  pWaveMv: number; // P wave amplitude (-0.3 to +0.4 mV)
  prIntervalMs: number; // 80 - 400 ms
  qrsDurationMs: number; // 60 - 240 ms
  stDeviationMv: number; // -0.5 to +0.8 mV
  tWaveMv: number; // -0.6 to +1.2 mV
  qtIntervalMs: number; // 240 - 650 ms
  variability: number; // respiratory/autonomic HRV (0 - 1)
  noiseLevel: number; // EMG/60Hz noise (0 - 0.25 mV)
  baselineWander: number; // respiratory baseline drift (0 - 0.3 mV)
  ectopicRate: number; // 0 - 0.5 probability of PVC/PAC injection
  ectopicType: 'none' | 'pvc' | 'pac';
  axisDegrees: number; // -90 to +180 mean frontal QRS axis
  variantMod?: EcgVariantMod;
}

export type NoisePreset = 'intense';

export interface MonitorSettings {
  speedMmPerSec: 25 | 50;
  gainMmPerMv: 5 | 10 | 20;
  samplingRateHz: 500 | 750 | 1000;
  activeLead: LeadName;
  compareLead: LeadName | null;
  viewMode: 'single' | 'six' | 'twelve' | 'extended';
  zoom: number; // 0.75 - 2.0
  showGrid: boolean;
  showCalibration: boolean;
  caliperActive: boolean;
  heightRulerActive?: boolean;
  displayTheme?: DisplayTheme;
  blindMode?: boolean;
}

export interface RhythmExercise {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type BibliographySourceType =
  | 'Libro de ECG'
  | 'Atlas de Ritmos'
  | 'Manual de Cardiología'
  | 'Manual de Emergencias'
  | 'Electrofisiología'
  | 'Guía Clínica Internacional'
  | 'Publicación Científica'
  | 'Documento Cargado';

export interface BibliographySource {
  id: string;
  type: BibliographySourceType;
  title: string;
  author: string;
  edition: string;
  year: string;
  chapters: string[];
  topics: string[];
  notes: string;
  plateKey?: string;
  plateTitle?: string;
  plateCaption?: string;
  keyTakeaways?: string[];
  featuredRhythmIds?: RhythmId[];
  isbnOrRef?: string;
}

export interface BibliographyAtlasPlate {
  key: string;
  title: string;
  category: string;
  subtitle: string;
  caption: string;
  sourceId: string;
  rhythmIds: RhythmId[];
  isNewEdition?: boolean;
  isPathology?: boolean;
  ecgHallmarks?: string;
  teachingPoints?: string[];
  format?: 'raster' | 'vector';
}

export interface BibliographyRuleStep {
  marker: string;
  value: string;
  detail?: string;
}

export interface BibliographyRule {
  id: string;
  title: string;
  category: string;
  sourceId: string;
  chapterRef: string;
  summary: string;
  steps: string[];
  table: BibliographyRuleStep[];
  clinicalCaveat: string;
  practiceRhythmId?: RhythmId;
}

export interface RhythmCitation {
  sourceId: string;
  chapter: string;
  page?: string;
}

export interface RhythmClinicalSheet {
  classification: string;
  definition: string;
  electrophysiologicalMechanism: string;
  stSegment: string;
  tWave: string;
  qtInterval: string;
  characteristicMorphology: string;
  bestLeads: LeadName[];
  diagnosticCriteria: string[];
  commonCauses: string[];
  clinicalManifestations: string[];
  severitySigns: string[];
  educationalManagement: string;
  commonPitfalls: string[];
  subtypes?: string[];
  relatedRhythmIds?: RhythmId[];
}

export interface UploadedDocPage {
  pageNumber: number;
  chapter: string;
  text: string;
}

export interface UploadedBibliographyDoc {
  id: string;
  title: string;
  author: string;
  edition: string;
  sourceType: BibliographySourceType;
  fileName: string;
  fileFormat: 'pdf' | 'txt' | 'md' | 'json';
  uploadedAt: number;
  totalPages: number;
  detectedTopics: string[];
  detectedChapters: string[];
  pages: UploadedDocPage[];
}

export interface RhythmDefinition {
  id: RhythmId;
  name: string;
  category: RhythmCategory;
  megaCategory?: MegaCategoryId;
  subcategory?: string;
  level: DifficultyLevel;
  rateRange: string;
  regularity: string;
  pWaves: string;
  prInterval: string;
  qrsComplex: string;
  characteristics: string[];
  differentialDiagnosis: string[];
  physiologicalExplanation: string;
  clinicalRelevance: string;
  guidelineReference: string;
  citations?: RhythmCitation[];
  clinicalSheet?: RhythmClinicalSheet;
  defaultParams: EcgParameters;
  exercise: RhythmExercise;
}

export interface AcademyQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  rhythmPreview?: Partial<EcgParameters>;
  lead?: LeadName;
  staticStrip?: boolean;
  hideHeartRate?: boolean;
  alignFirstRToGrid?: boolean;
  sixSecondMode?: boolean;
}

export interface AcademyTraceExample {
  id: string;
  label: string;
  lead: LeadName;
  params: Partial<EcgParameters>;
  note: string;
  sourceRef?: string;
}

export interface AcademyLesson {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  levelName: string;
  title: string;
  summary: string;
  durationMin: number;
  explanation: string[];
  keyFormulaOrCriteria: string;
  rhythmExample: Partial<EcgParameters>;
  leadExample?: LeadName;
  interactiveTip: string;
  examples?: AcademyTraceExample[];
  clinicalExample: string;
  reference: string;
  questions: AcademyQuestion[];
}

export interface EmergencyDecision {
  id: string;
  label: string;
  isOptimal: boolean;
  feedback: string;
  guidelineCitation: string;
  nextStepIndex: number | 'finish';
  vitalDelta?: {
    hr?: number;
    bpSys?: number;
    bpDia?: number;
    spo2?: number;
    rr?: number;
    rhythmId?: RhythmId;
    stDeviationMv?: number;
    qrsDurationMs?: number;
    tWaveMv?: number;
    qtIntervalMs?: number;
    patientState?: string;
  };
}

export interface EmergencyStep {
  id: string;
  clinicalUpdate: string;
  question: string;
  decisions: EmergencyDecision[];
}

export interface EmergencyScenario {
  id: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  patientName: string;
  patientAge: number;
  chiefComplaint: string;
  fictionalHistory: string;
  symptoms: string[];
  initialVitals: {
    hr: number;
    bpSys: number;
    bpDia: number;
    spo2: number;
    rr: number;
    tempC: number;
    patientState: string;
  };
  initialEcg: Partial<EcgParameters>;
  guidelineSource: string;
  steps: EmergencyStep[];
  finalSummary: string;
}

export type ExamModeId =
  | 'basico'
  | 'intermedio'
  | 'avanzado'
  | 'calculo_fc'
  | 'rapido'
  | 'arritmias'
  | 'doce_derivaciones'
  | 'casos_clinicos'
  | 'patrones_trampa'
  | 'marcapasos_urgencias'
  | 'contrarreloj'
  | 'level_assessment';

export interface ExamQuestion {
  id: string;
  modes: ExamModeId[];
  category: RhythmCategory | 'Interpretación' | '12 Derivaciones' | 'Emergencias';
  difficulty: DifficultyLevel;
  prompt: string;
  ecgParams?: Partial<EcgParameters>;
  lead?: LeadName;
  twelveLead?: boolean;
  staticStrip?: boolean;
  hideHeartRate?: boolean;
  alignFirstRToGrid?: boolean;
  sixSecondMode?: boolean;
  options: string[];
  correctIndex: number;
  explanation: string;
  studyTopic: string;
}

export interface ExamResultRecord {
  id: string;
  timestamp: number;
  mode: ExamModeId;
  modeKey?: string;
  modeLabel: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  elapsedSec: number;
  categoryBreakdown: Record<string, { correct: number; total: number }>;
  incorrectTopics: string[];
}

export interface LevelTierStats {
  correct: number;
  total: number;
  percent: number;
}

export interface LevelQuestionReview {
  questionId: string;
  index: number;
  category: string;
  difficulty: DifficultyLevel;
  prompt: string;
  chosenIndex?: number;
  chosenOption?: string;
  correctOption: string;
  isCorrect: boolean;
  explanation: string;
  studyTopic: string;
  timeSpentSec?: number;
  ecgParams?: Partial<EcgParameters>;
  lead?: LeadName;
  twelveLead?: boolean;
}

export interface LevelGapCriterion {
  label: string;
  currentText: string;
  targetText: string;
  met: boolean;
}

export interface NextLevelTargetInfo {
  targetLevel: DifficultyLevel;
  criteria: LevelGapCriterion[];
}

export interface LevelAssessmentRecord {
  id: string;
  timestamp: number;
  determinedLevel: DifficultyLevel;
  subBadge: string;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  elapsedSec: number;
  isPartial: boolean;
  levelBreakdown: Record<DifficultyLevel, LevelTierStats>;
  categoryBreakdown: Record<string, { correct: number; total: number }>;
  strengths: string[];
  weakestTopics: string[];
  headline: string;
  clinicalSummary: string;
  recommendations: string[];
  avgTimePerQuestionSec?: number;
  avgTimeCorrectSec?: number | null;
  avgTimeIncorrectSec?: number | null;
  nextLevelTarget?: NextLevelTargetInfo | null;
  clinicalInsights?: string[];
  questionReviews?: LevelQuestionReview[];
}

export type ModeScoreGroup = 'ecg500' | 'classic' | 'emergency';

export interface ModeScoreRecord {
  modeKey: string;
  group: ModeScoreGroup;
  modeLabel: string;
  attempts: number;
  bestPercent: number;
  bestCorrect: number;
  bestTotal: number;
  lastPercent: number;
  lastCorrect: number;
  lastTotal: number;
  bestTimeSec: number | null;
  lastTimeSec: number | null;
  totalCorrect: number;
  totalQuestions: number;
  lastPlayedAt: number;
}

export interface LabPreset {
  id: string;
  name: string;
  createdAt: number;
  notes: string;
  paramsA: EcgParameters;
  paramsB?: EcgParameters;
}

export interface ScenarioAttemptRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  timestamp: number;
  optimalDecisions: number;
  totalDecisions: number;
  scorePercent: number;
}

export interface RhythmPracticeRecord {
  rhythmId: RhythmId;
  attempts: number;
  correct: number;
  lastPracticedAt: number;
  avgResponseTimeSec: number;
}

export interface UserProfile {
  name: string;
  role: string;
  learningLevel: DifficultyLevel;
  dailyStreak: number;
  lastDailyChallengeDate: string | null;
  lastStreakDate?: string | null;
  dailyChallengeCompleted: boolean;
  lastDailyChallengeChoice?: number;
}

export interface AppSettings {
  defaultSpeed: 25 | 50;
  defaultGain: 5 | 10 | 20;
  defaultSamplingHz: 500 | 750 | 1000;
  showGridByDefault: boolean;
  sweepEffect: boolean;
  audioBeepEnabled: boolean;
  uiSoundEnabled?: boolean;
  uiTheme?: 'dark' | 'light';
  noisePreset: NoisePreset;
  displayTheme: DisplayTheme;
}

export interface PersistedUserData {
  profile: UserProfile;
  settings: AppSettings;
  completedLessons: string[];
  lessonScores: Record<string, number>;
  rhythmPractice: Record<string, RhythmPracticeRecord>;
  examHistory: ExamResultRecord[];
  scenarioHistory: ScenarioAttemptRecord[];
  modeScores: Record<string, ModeScoreRecord>;
  lastLevelAssessment?: LevelAssessmentRecord | null;
  levelAssessmentHistory?: LevelAssessmentRecord[];
  labPresets: LabPreset[];
  lastActivityLabel: string;
  lastModule: ModuleId;
}

export type Ecg500CategoryId =
  | 'sinusales'
  | 'supraventriculares'
  | 'ventriculares'
  | 'conduccion'
  | 'isquemia'
  | 'electrolitos'
  | 'sindromes'
  | 'emergencias';

export interface Ecg500CategoryMeta {
  id: Ecg500CategoryId;
  code: number;
  title: string;
  shortTitle: string;
  targetCount: number;
  description: string;
  accentColor: string;
}

export interface Ecg500Measurements {
  heartRateBpm: number;
  rateDisplay: string;
  regularity: string;
  pWaveStatus: string;
  pToQrsRatio: string;
  prIntervalMs: number | null;
  prDisplay: string;
  qrsDurationMs: number;
  qrsDisplay: string;
  qtIntervalMs: number | null;
  qtcBazettMs: number | null;
  qtDisplay: string;
  axisDegrees: number;
  axisQuadrant: string;
}

export interface Ecg500Record {
  id: string;
  diagnosisName: string;
  categoryId: Ecg500CategoryId;
  categoryLabel: string;
  subcategory: string;
  level: DifficultyLevel;
  measurements: Ecg500Measurements;
  morphology: {
    pWave: string;
    qrsComplex: string;
    tWave: string;
  };
  stSegment: string;
  affectedLeads: LeadName[];
  primaryDiagnosis: string;
  differentialDiagnoses: string[];
  interpretationExplanation: string;
  characteristicFindings: string[];
  clinicalRelevance: {
    urgency: 'Rutina / Benigno' | 'Moderada / Seguimiento' | 'Alta / Urgencia' | 'Crítica / Emergencia Vital';
    clinicalSummary: string;
    clinicalVignette: string;
    commonPitfalls: string[];
  };
  bibliography: Array<{
    sourceId: string;
    citation: string;
  }>;
  shockable?: boolean;
  params: EcgParameters;
}

export interface EcgTemporalStage {
  stageLabel: string;
  timeOffsetLabel: string;
  ecgId: string;
  clinicalNote: string;
}

export type EcgTemporalCategory =
  | 'conduccion'
  | 'arritmias'
  | 'isquemia'
  | 'pericardio_canalopatias'
  | 'electrolitos_toxicidad'
  | 'marcapasos';

export interface EcgTemporalSequence {
  id: string;
  title: string;
  pathology: string;
  category?: EcgTemporalCategory;
  description: string;
  stages: EcgTemporalStage[];
}

