export type ModuleId =
  | 'inicio'
  | 'academia'
  | 'simulador'
  | 'biblioteca'
  | 'emergencias'
  | 'evaluaciones'
  | 'laboratorio'
  | 'progreso'
  | 'configuracion';

export type LeadName =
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

export const ALL_LEADS: LeadName[] = [
  'I', 'II', 'III',
  'aVR', 'aVL', 'aVF',
  'V1', 'V2', 'V3',
  'V4', 'V5', 'V6',
];

export type RhythmCategory =
  | 'Sinusales'
  | 'Auriculares'
  | 'Supraventriculares'
  | 'Ventriculares'
  | 'Bloqueos'
  | 'Otros';

export type DifficultyLevel = 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto';

export type RhythmId =
  | 'nsr'
  | 'sinus_brady'
  | 'sinus_tachy'
  | 'sinus_arrhythmia'
  | 'afib'
  | 'aflutter'
  | 'atach'
  | 'svt'
  | 'narrow_regular_tachy'
  | 'wide_tachy'
  | 'pvc'
  | 'vt_mono'
  | 'vt_poly'
  | 'torsades'
  | 'vfib'
  | 'avb_1'
  | 'avb_2_mobitz1'
  | 'avb_2_mobitz2'
  | 'avb_3'
  | 'rbbb'
  | 'lbbb'
  | 'junctional_escape'
  | 'idioventricular'
  | 'pacemaker'
  | 'asystole'
  | 'pea'
  | 'stemi_anterior'
  | 'hyperkalemia';

export interface EcgParameters {
  rhythmId: RhythmId;
  heartRate: number; // bpm (0 - 300)
  rrRegularity: number; // 0 = perfectly regular, 1 = marked irregularity
  amplitudeMv: number; // global QRS gain scale (0.2 - 2.5 mV)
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
}

export interface MonitorSettings {
  speedMmPerSec: 25 | 50;
  gainMmPerMv: 5 | 10 | 20;
  samplingRateHz: 500 | 750 | 1000;
  activeLead: LeadName;
  compareLead: LeadName | null;
  viewMode: 'single' | 'twelve';
  zoom: number; // 0.75 - 2.0
  showGrid: boolean;
  showCalibration: boolean;
  caliperActive: boolean;
}

export interface RhythmExercise {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RhythmDefinition {
  id: RhythmId;
  name: string;
  category: RhythmCategory;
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
  | 'rapido'
  | 'arritmias'
  | 'doce_derivaciones'
  | 'casos_clinicos'
  | 'contrarreloj';

export interface ExamQuestion {
  id: string;
  modes: ExamModeId[];
  category: RhythmCategory | 'Interpretación' | '12 Derivaciones' | 'Emergencias';
  difficulty: DifficultyLevel;
  prompt: string;
  ecgParams?: Partial<EcgParameters>;
  lead?: LeadName;
  twelveLead?: boolean;
  options: string[];
  correctIndex: number;
  explanation: string;
  studyTopic: string;
}

export interface ExamResultRecord {
  id: string;
  timestamp: number;
  mode: ExamModeId;
  modeLabel: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  percentage: number;
  elapsedSec: number;
  categoryBreakdown: Record<string, { correct: number; total: number }>;
  incorrectTopics: string[];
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
  dailyChallengeCompleted: boolean;
}

export interface AppSettings {
  defaultSpeed: 25 | 50;
  defaultGain: 5 | 10 | 20;
  defaultSamplingHz: 500 | 750 | 1000;
  showGridByDefault: boolean;
  sweepEffect: boolean;
  audioBeepEnabled: boolean;
}

export interface PersistedUserData {
  profile: UserProfile;
  settings: AppSettings;
  completedLessons: string[];
  lessonScores: Record<string, number>;
  rhythmPractice: Record<string, RhythmPracticeRecord>;
  examHistory: ExamResultRecord[];
  scenarioHistory: ScenarioAttemptRecord[];
  labPresets: LabPreset[];
  lastActivityLabel: string;
  lastModule: ModuleId;
}
