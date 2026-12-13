import { create } from 'zustand';
import {
  DEFAULT_ECG_PARAMS,
  applyNoisePreset,
  sanitizeClinicalEcgParams,
} from '../engine/ecgMath';
import { getRhythmById } from '../data/rhythms';
import {
  applyModeScoreAttempt,
  loadInitialPersistedDataSync,
  loadPersistedData,
  mergeWithDefaults,
  resetPersistedData,
  resolveExamModeKey,
  savePersistedData,
} from '../persistence/db';
import { advanceStreakForToday, getLocalDateKey } from '../utils/streak';
import { preloadModule } from '../utils/moduleLoader';
import {
  AppSettings,
  EcgParameters,
  ExamResultRecord,
  LeadName,
  LevelAssessmentRecord,
  MegaCategoryId,
  ModuleId,
  MonitorSettings,
  PersistedUserData,
  RhythmId,
  ScenarioAttemptRecord,
  UserProfile,
} from '../types/ecg';

export interface ModuleViewMemory {
  libraryTab?: 'archivo500' | 'base124' | 'evoluciones' | 'atlas' | 'criterios';
  libraryBase124Detail?: boolean;
  ecg500SelectedId?: string;
  ecg500MobileDetail?: boolean;
  fundamentalsSection?: 'all' | 1 | 2 | 3 | 4 | 5;
  fundamentalsAtlasId?: string;
  fundamentalsMobileDetail?: boolean;
  academyView?: 'lessons' | 'atlas';
  academyLevel?: 1 | 2 | 3 | 4 | 5;
  academyLessonId?: string;
  academyMobileShowLesson?: boolean;
  evalTab?: 'nivelacion' | 'training500' | 'classic';
  selectedSavedExamId?: string | null;
  bibTab?: 'fuentes' | 'atlas' | 'documentos' | 'reglas';
  bibSourceId?: string;
  bibMobileShowSource?: boolean;
}

export interface NavigationSnapshot {
  module: ModuleId;
  viewMode: MonitorSettings['viewMode'];
  librarySelectedRhythmId: RhythmId;
  librarySelectedMegaCategory: 'all' | MegaCategoryId;
  viewMemory: ModuleViewMemory;
}

const MAX_NAV_HISTORY = 60;

export interface FocusedPracticeRequest {
  rhythmIds: RhythmId[];
  ecg500Ids?: string[];
  title: string;
}

interface AppState {
  activeModule: ModuleId;
  navigationHistory: NavigationSnapshot[];
  viewMemory: ModuleViewMemory;
  navTransitionToken: number;
  isHydrated: boolean;
  storageMode: 'indexeddb' | 'localstorage' | 'memory';
  persisted: PersistedUserData;

  // Simulator state (preserved across module navigation)
  simRunning: boolean;
  simResetToken: number;
  ecgParams: EcgParameters;
  simBaselineParams: EcgParameters;
  monitorSettings: MonitorSettings;

  // Library deep-link selection
  librarySelectedRhythmId: RhythmId;
  librarySelectedMegaCategory: 'all' | MegaCategoryId;

  // Deep-link to a specific 500 ECG training mode (e.g. Casos Clínicos or Refuerzo)
  pendingTraining500Mode: 'examen' | 'aleatorio' | 'casos' | 'emergencias' | 'experto' | 'rapido' | null;
  pendingFocusedPractice: FocusedPracticeRequest | null;
  pendingWhiteboardAtlasId: string | null;
  pendingWhiteboardPlate: { plateKey: string; mode: 'widget' | 'background' } | null;

  // Navigation & actions
  initPersistence: () => Promise<void>;
  setActiveModule: (module: ModuleId) => void;
  goBack: () => boolean;
  updateViewMemory: (partial: Partial<ModuleViewMemory>) => void;
  openTwelveLeadViewer: () => void;
  openClinicalCases: () => void;
  openLevelAssessment: () => void;
  openExamFromHistory: (exam: ExamResultRecord) => void;
  openEvaluationsTab: (tab: 'nivelacion' | 'training500' | 'classic') => void;
  clearPendingTraining500Mode: () => void;
  startFocusedPractice: (req: FocusedPracticeRequest) => void;
  clearPendingFocusedPractice: () => void;
  openAtlasInWhiteboard: (atlasId: string) => void;
  clearPendingWhiteboardAtlasId: () => void;
  openPlateInWhiteboard: (plateKey: string, mode?: 'widget' | 'background') => void;
  clearPendingWhiteboardPlate: () => void;
  openRhythmInLibrary: (rhythmId: RhythmId) => void;
  openEcg500InLibrary: (ecg500Id: string) => void;
  openMegaCategoryInLibrary: (megaCategory: 'all' | MegaCategoryId) => void;
  openBibliographySource: (
    sourceId: string,
    tab?: 'fuentes' | 'atlas' | 'documentos' | 'reglas'
  ) => void;
  openAcademyLesson: (lessonId: string, level?: 1 | 2 | 3 | 4 | 5) => void;
  setSimRunning: (running: boolean) => void;
  triggerSimReset: () => void;
  updateEcgParams: (partial: Partial<EcgParameters>) => void;
  restoreSimulatorBaseline: () => void;
  resetSimulatorToNormal: () => void;
  resetSimulatorParam: <K extends keyof EcgParameters>(key: K) => void;
  loadRhythmInSimulator: (rhythmId: RhythmId, navigateToSim?: boolean) => void;
  loadEcgParamsInSimulator: (params: EcgParameters, label?: string, navigateToSim?: boolean) => void;
  updateMonitorSettings: (partial: Partial<MonitorSettings>) => void;

  // Progress & persistence actions
  completeLesson: (lessonId: string, scorePercent: number) => Promise<void>;
  recordRhythmPractice: (rhythmId: RhythmId, isCorrect: boolean, responseTimeSec: number) => Promise<void>;
  recordExamResult: (result: ExamResultRecord) => Promise<void>;
  recordLevelAssessment: (assessment: LevelAssessmentRecord, examRecord: ExamResultRecord) => Promise<void>;
  recordScenarioAttempt: (attempt: ScenarioAttemptRecord) => Promise<void>;
  completeDailyChallenge: (isCorrect: boolean, chosenIndex?: number) => Promise<void>;
  updateProfile: (partial: Partial<UserProfile>) => Promise<void>;
  updateAppSettings: (partial: Partial<AppSettings>) => Promise<void>;
  importBackupData: (rawJson: string) => Promise<{ ok: boolean; error?: string }>;
  resetAllProgress: () => Promise<void>;
}

function persistHelper(next: PersistedUserData) {
  void savePersistedData(next);
}

function captureNavSnapshot(state: AppState): NavigationSnapshot {
  return {
    module: state.activeModule,
    viewMode: state.monitorSettings.viewMode,
    librarySelectedRhythmId: state.librarySelectedRhythmId,
    librarySelectedMegaCategory: state.librarySelectedMegaCategory,
    viewMemory: { ...state.viewMemory },
  };
}

function isSameNavSnapshot(a: NavigationSnapshot, b: NavigationSnapshot): boolean {
  if (a.module !== b.module) return false;
  if (a.module === 'simulador' && a.viewMode !== b.viewMode) {
    return false;
  }
  if (a.module === 'biblioteca') {
    if (
      a.librarySelectedRhythmId !== b.librarySelectedRhythmId ||
      a.librarySelectedMegaCategory !== b.librarySelectedMegaCategory
    ) {
      return false;
    }
  }
  return true;
}

function pushNavHistory(
  state: AppState,
  nextPartial: Partial<NavigationSnapshot>
): NavigationSnapshot[] {
  const current = captureNavSnapshot(state);
  const next: NavigationSnapshot = { ...current, ...nextPartial };
  if (isSameNavSnapshot(current, next)) {
    return state.navigationHistory;
  }
  const updated = [...state.navigationHistory, current];
  return updated.length > MAX_NAV_HISTORY
    ? updated.slice(updated.length - MAX_NAV_HISTORY)
    : updated;
}

const initialPersistedSync = loadInitialPersistedDataSync();
const initialSimNoise = applyNoisePreset(
  getRhythmById(DEFAULT_ECG_PARAMS.rhythmId).defaultParams,
  initialPersistedSync.settings.noisePreset
);
const initialEcgParams: EcgParameters = {
  ...DEFAULT_ECG_PARAMS,
  noiseLevel: initialSimNoise.noiseLevel,
  baselineWander: initialSimNoise.baselineWander,
};

export const useAppStore = create<AppState>((set, get) => ({
  activeModule: 'inicio',
  navigationHistory: [],
  viewMemory: {},
  navTransitionToken: 0,
  isHydrated: false,
  storageMode: 'indexeddb',
  persisted: initialPersistedSync,

  simRunning: true,
  simResetToken: 0,
  ecgParams: initialEcgParams,
  simBaselineParams: { ...initialEcgParams },
  monitorSettings: {
    speedMmPerSec: initialPersistedSync.settings.defaultSpeed,
    gainMmPerMv: initialPersistedSync.settings.defaultGain,
    samplingRateHz: initialPersistedSync.settings.defaultSamplingHz,
    activeLead: 'II',
    compareLead: null,
    viewMode: 'single',
    zoom: 1,
    showGrid: initialPersistedSync.settings.showGridByDefault,
    showCalibration: true,
    caliperActive: false,
    heightRulerActive: false,
    displayTheme: initialPersistedSync.settings.displayTheme,
    blindMode: false,
  },

  librarySelectedRhythmId: 'nsr',
  librarySelectedMegaCategory: 'all',

  pendingTraining500Mode: null,
  pendingFocusedPractice: null,
  pendingWhiteboardAtlasId: null,
  pendingWhiteboardPlate: null,

  initPersistence: async () => {
    const { data, storageMode } = await loadPersistedData();
    const preset = data.settings.noisePreset;
    set((state) => {
      const simNoise = applyNoisePreset(getRhythmById(state.ecgParams.rhythmId).defaultParams, preset);
      const nextSim = {
        ...state.ecgParams,
        noiseLevel: simNoise.noiseLevel,
        baselineWander: simNoise.baselineWander,
      };
      return {
        isHydrated: true,
        storageMode,
        persisted: data,
        ecgParams: nextSim,
        simBaselineParams: { ...nextSim },
        monitorSettings: {
          ...state.monitorSettings,
          speedMmPerSec: data.settings.defaultSpeed,
          gainMmPerMv: data.settings.defaultGain,
          samplingRateHz: data.settings.defaultSamplingHz,
          showGrid: data.settings.showGridByDefault,
          displayTheme: data.settings.displayTheme,
        },
      };
    });
  },

  setActiveModule: (module) => {
    preloadModule(module);
    set((state) => {
      const nextHistory = pushNavHistory(state, {
        module,
      });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: module,
      };
      persistHelper(nextPersisted);
      return {
        activeModule: module,
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        persisted: nextPersisted,
      };
    });
  },

  updateViewMemory: (partial) =>
    set((state) => ({
      viewMemory: { ...state.viewMemory, ...partial },
    })),

  goBack: () => {
    const state = get();
    if (state.navigationHistory.length > 0) {
      const nextHistory = state.navigationHistory.slice(0, -1);
      const prev = state.navigationHistory[state.navigationHistory.length - 1];
      preloadModule(prev.module);
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: prev.module,
      };
      persistHelper(nextPersisted);
      set({
        activeModule: prev.module,
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: { ...state.viewMemory, ...prev.viewMemory },
        monitorSettings:
          prev.module === 'simulador'
            ? { ...state.monitorSettings, viewMode: prev.viewMode }
            : state.monitorSettings,
        librarySelectedRhythmId:
          prev.module === 'biblioteca'
            ? prev.librarySelectedRhythmId
            : state.librarySelectedRhythmId,
        librarySelectedMegaCategory:
          prev.module === 'biblioteca'
            ? prev.librarySelectedMegaCategory
            : state.librarySelectedMegaCategory,
        pendingTraining500Mode: null,
        persisted: nextPersisted,
      });
      return true;
    }

    if (state.activeModule !== 'inicio') {
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'inicio',
      };
      persistHelper(nextPersisted);
      set({
        activeModule: 'inicio',
        navTransitionToken: state.navTransitionToken + 1,
        pendingTraining500Mode: null,
        persisted: nextPersisted,
      });
      return true;
    }

    return false;
  },

  openTwelveLeadViewer: () => {
    preloadModule('simulador');
    set((state) => {
      const nextHistory = pushNavHistory(state, {
        module: 'simulador',
        viewMode: 'twelve',
      });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'simulador',
        lastActivityLabel: 'Visor ECG de 12 derivaciones',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'simulador',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        monitorSettings: {
          ...state.monitorSettings,
          viewMode: 'twelve',
        },
        persisted: nextPersisted,
      };
    });
  },

  openClinicalCases: () => {
    preloadModule('evaluaciones');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'evaluaciones' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'evaluaciones',
        lastActivityLabel: 'Entrenamiento en Casos Clínicos',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'evaluaciones',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: { ...state.viewMemory, evalTab: 'training500' },
        pendingTraining500Mode: 'casos',
        persisted: nextPersisted,
      };
    });
  },

  openLevelAssessment: () => {
    preloadModule('evaluaciones');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'evaluaciones' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'evaluaciones',
        lastActivityLabel: 'Examen de Nivel Real (30 Preguntas)',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'evaluaciones',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          evalTab: 'nivelacion',
          selectedSavedExamId: null,
        },
        pendingTraining500Mode: null,
        persisted: nextPersisted,
      };
    });
  },

  openExamFromHistory: (exam) => {
    preloadModule('evaluaciones');
    const isLevelExam =
      exam.mode === 'level_assessment' || exam.modeKey === 'level_assessment:30';
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'evaluaciones' });
      const targetTab: 'nivelacion' | 'training500' | 'classic' = isLevelExam
        ? 'nivelacion'
        : exam.modeKey?.startsWith('ecg500:')
        ? 'training500'
        : 'classic';
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'evaluaciones',
        lastActivityLabel: `Veredicto: ${exam.modeLabel}`,
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'evaluaciones',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          evalTab: targetTab,
          selectedSavedExamId: isLevelExam ? null : exam.id,
        },
        pendingTraining500Mode: null,
        persisted: nextPersisted,
      };
    });
  },

  openEvaluationsTab: (tab) => {
    preloadModule('evaluaciones');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'evaluaciones' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'evaluaciones',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'evaluaciones',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          evalTab: tab,
          selectedSavedExamId: null,
        },
        pendingTraining500Mode: null,
        persisted: nextPersisted,
      };
    });
  },

  clearPendingTraining500Mode: () => set({ pendingTraining500Mode: null }),

  startFocusedPractice: (req) => {
    preloadModule('evaluaciones');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'evaluaciones' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'evaluaciones',
        lastActivityLabel: `Práctica dirigida: ${req.title}`,
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'evaluaciones',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          evalTab: 'training500',
          selectedSavedExamId: null,
        },
        pendingTraining500Mode: null,
        pendingFocusedPractice: req,
        persisted: nextPersisted,
      };
    });
  },

  clearPendingFocusedPractice: () => set({ pendingFocusedPractice: null }),

  openAtlasInWhiteboard: (atlasId) => {
    preloadModule('pizarra');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'pizarra' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'pizarra',
        lastActivityLabel: 'Atlas visual en Pizarra Clínica',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'pizarra',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        pendingWhiteboardAtlasId: atlasId,
        persisted: nextPersisted,
      };
    });
  },

  clearPendingWhiteboardAtlasId: () => set({ pendingWhiteboardAtlasId: null }),

  openPlateInWhiteboard: (plateKey, mode = 'widget') => {
    preloadModule('pizarra');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'pizarra' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'pizarra',
        lastActivityLabel:
          mode === 'background'
            ? 'Lámina HD como fondo en Pizarra / Live'
            : 'Lámina HD enviada a Pizarra / Live',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'pizarra',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        pendingWhiteboardPlate: { plateKey, mode },
        persisted: nextPersisted,
      };
    });
  },

  clearPendingWhiteboardPlate: () => set({ pendingWhiteboardPlate: null }),

  openRhythmInLibrary: (rhythmId) => {
    preloadModule('biblioteca');
    const def = getRhythmById(rhythmId);
    set((state) => {
      const nextHistory = pushNavHistory(state, {
        module: 'biblioteca',
        librarySelectedRhythmId: def.id,
        librarySelectedMegaCategory: 'all',
      });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'biblioteca',
        lastActivityLabel: `Consulta en Biblioteca: ${def.name}`,
      };
      persistHelper(nextPersisted);
      return {
        librarySelectedRhythmId: def.id,
        librarySelectedMegaCategory: 'all',
        activeModule: 'biblioteca',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          libraryTab: 'base124',
          libraryBase124Detail: true,
        },
        persisted: nextPersisted,
      };
    });
  },

  openEcg500InLibrary: (ecg500Id) => {
    preloadModule('biblioteca');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'biblioteca' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'biblioteca',
        lastActivityLabel: `Estudio en Biblioteca: ${ecg500Id}`,
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'biblioteca',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          libraryTab: 'archivo500',
          ecg500SelectedId: ecg500Id,
          ecg500MobileDetail: true,
        },
        persisted: nextPersisted,
      };
    });
  },

  openMegaCategoryInLibrary: (megaCategory) => {
    preloadModule('biblioteca');
    const firstMatch =
      megaCategory === 'all'
        ? getRhythmById('nsr')
        : undefined;
    set((state) => {
      const nextHistory = pushNavHistory(state, {
        module: 'biblioteca',
        librarySelectedMegaCategory: megaCategory,
        ...(firstMatch ? { librarySelectedRhythmId: firstMatch.id } : {}),
      });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'biblioteca',
        lastActivityLabel:
          megaCategory === 'all'
            ? 'Exploración completa de Biblioteca'
            : `Consulta de sección en Biblioteca`,
      };
      persistHelper(nextPersisted);
      return {
        librarySelectedMegaCategory: megaCategory,
        ...(firstMatch ? { librarySelectedRhythmId: firstMatch.id } : {}),
        activeModule: 'biblioteca',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          ...(megaCategory !== 'all'
            ? { libraryTab: 'base124' as const, libraryBase124Detail: false }
            : {}),
        },
        persisted: nextPersisted,
      };
    });
  },

  openBibliographySource: (sourceId, tab = 'fuentes') => {
    preloadModule('bibliografia');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'bibliografia' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'bibliografia',
        lastActivityLabel: 'Consulta de referencia bibliográfica',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'bibliografia',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          bibTab: tab,
          bibSourceId: sourceId,
          bibMobileShowSource: tab === 'fuentes',
        },
        persisted: nextPersisted,
      };
    });
  },

  openAcademyLesson: (lessonId, level) => {
    preloadModule('academia');
    set((state) => {
      const nextHistory = pushNavHistory(state, { module: 'academia' });
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        lastModule: 'academia',
        lastActivityLabel: 'Estudio en Academia ECG',
      };
      persistHelper(nextPersisted);
      return {
        activeModule: 'academia',
        navigationHistory: nextHistory,
        navTransitionToken: state.navTransitionToken + 1,
        viewMemory: {
          ...state.viewMemory,
          academyView: 'lessons',
          academyLessonId: lessonId,
          ...(level ? { academyLevel: level } : {}),
          academyMobileShowLesson: true,
        },
        persisted: nextPersisted,
      };
    });
  },

  setSimRunning: (running) => set({ simRunning: running }),

  triggerSimReset: () =>
    set((state) => ({
      simResetToken: state.simResetToken + 1,
      simRunning: true,
    })),

  updateEcgParams: (partial) =>
    set((state) => ({
      ecgParams: { ...state.ecgParams, ...partial },
    })),

  restoreSimulatorBaseline: () =>
    set((state) => ({
      ecgParams: { ...state.simBaselineParams },
    })),

  resetSimulatorToNormal: () =>
    set((state) => {
      const normal = sanitizeClinicalEcgParams(
        applyNoisePreset(getRhythmById('nsr').defaultParams, state.persisted.settings.noisePreset)
      ).correctedParams;
      return {
        ecgParams: { ...normal },
        simBaselineParams: { ...normal },
      };
    }),

  resetSimulatorParam: (key) =>
    set((state) => ({
      ecgParams: {
        ...state.ecgParams,
        [key]: state.simBaselineParams[key],
      },
    })),

  loadRhythmInSimulator: (rhythmId, navigateToSim = true) => {
    if (navigateToSim) preloadModule('simulador');
    const def = getRhythmById(rhythmId);
    set((state) => {
      const nextHistory = navigateToSim
        ? pushNavHistory(state, { module: 'simulador' })
        : state.navigationHistory;
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        ...(navigateToSim ? { lastModule: 'simulador' as ModuleId } : {}),
        lastActivityLabel: `Simulación de ${def.name}`,
      };
      persistHelper(nextPersisted);
      const { correctedParams } = sanitizeClinicalEcgParams(
        applyNoisePreset(def.defaultParams, state.persisted.settings.noisePreset)
      );
      return {
        ecgParams: correctedParams,
        simBaselineParams: { ...correctedParams },
        simRunning: true,
        activeModule: navigateToSim ? 'simulador' : state.activeModule,
        navigationHistory: nextHistory,
        navTransitionToken: navigateToSim
          ? state.navTransitionToken + 1
          : state.navTransitionToken,
        persisted: nextPersisted,
      };
    });
  },

  loadEcgParamsInSimulator: (params, label, navigateToSim = true) => {
    if (navigateToSim) preloadModule('simulador');
    set((state) => {
      const nextHistory = navigateToSim
        ? pushNavHistory(state, { module: 'simulador' })
        : state.navigationHistory;
      const displayLabel = label ?? getRhythmById(params.rhythmId).name;
      const nextPersisted: PersistedUserData = {
        ...state.persisted,
        ...(navigateToSim ? { lastModule: 'simulador' as ModuleId } : {}),
        lastActivityLabel: `Simulación de ${displayLabel}`,
      };
      persistHelper(nextPersisted);
      const { correctedParams } = sanitizeClinicalEcgParams(
        applyNoisePreset(params, state.persisted.settings.noisePreset)
      );
      return {
        ecgParams: correctedParams,
        simBaselineParams: { ...correctedParams },
        simRunning: true,
        activeModule: navigateToSim ? 'simulador' : state.activeModule,
        navigationHistory: nextHistory,
        navTransitionToken: navigateToSim
          ? state.navTransitionToken + 1
          : state.navTransitionToken,
        persisted: nextPersisted,
      };
    });
  },

  updateMonitorSettings: (partial) =>
    set((state) => {
      const nextViewMode = partial.viewMode;
      const viewModeChanged =
        state.activeModule === 'simulador' &&
        nextViewMode !== undefined &&
        nextViewMode !== state.monitorSettings.viewMode;
      return {
        monitorSettings: { ...state.monitorSettings, ...partial },
        navigationHistory: viewModeChanged
          ? pushNavHistory(state, {
              module: 'simulador',
              viewMode: nextViewMode,
            })
          : state.navigationHistory,
      };
    }),

  completeLesson: async (lessonId, scorePercent) => {
    const state = get();
    const completedLessons = state.persisted.completedLessons.includes(lessonId)
      ? state.persisted.completedLessons
      : [...state.persisted.completedLessons, lessonId];
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: advanceStreakForToday(state.persisted.profile),
      completedLessons,
      lessonScores: {
        ...state.persisted.lessonScores,
        [lessonId]: Math.max(state.persisted.lessonScores[lessonId] ?? 0, scorePercent),
      },
      lastActivityLabel: `Lección completada (${scorePercent}%)`,
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  recordRhythmPractice: async (rhythmId, isCorrect, responseTimeSec) => {
    const state = get();
    const prev = state.persisted.rhythmPractice[rhythmId];
    const attempts = (prev?.attempts ?? 0) + 1;
    const correct = (prev?.correct ?? 0) + (isCorrect ? 1 : 0);
    const prevAvg = prev?.avgResponseTimeSec ?? responseTimeSec;
    const avgResponseTimeSec = Number(
      (((prevAvg * (attempts - 1)) + responseTimeSec) / attempts).toFixed(1)
    );
    const rhythmName = getRhythmById(rhythmId).name;

    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: advanceStreakForToday(state.persisted.profile),
      rhythmPractice: {
        ...state.persisted.rhythmPractice,
        [rhythmId]: {
          rhythmId,
          attempts,
          correct,
          lastPracticedAt: Date.now(),
          avgResponseTimeSec,
        },
      },
      lastActivityLabel: `Práctica de reconocimiento: ${rhythmName}`,
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  recordExamResult: async (result) => {
    const state = get();
    const { modeKey, group, cleanLabel } = resolveExamModeKey(result);
    const enrichedResult: ExamResultRecord = {
      ...result,
      modeKey,
    };
    const nextModeScore = applyModeScoreAttempt(state.persisted.modeScores[modeKey], {
      modeKey,
      group,
      modeLabel: cleanLabel,
      correct: result.correctCount,
      total: result.totalQuestions,
      percent: result.percentage,
      timeSec: result.elapsedSec,
      timestamp: result.timestamp,
    });
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: advanceStreakForToday(state.persisted.profile),
      examHistory: [enrichedResult, ...state.persisted.examHistory].slice(0, 50),
      modeScores: {
        ...state.persisted.modeScores,
        [modeKey]: nextModeScore,
      },
      lastActivityLabel: `Evaluación (${result.modeLabel}): ${result.percentage}%`,
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  recordLevelAssessment: async (assessment, examRecord) => {
    const state = get();
    const { modeKey, group, cleanLabel } = resolveExamModeKey(examRecord);
    const enrichedResult: ExamResultRecord = {
      ...examRecord,
      modeKey,
    };
    const nextModeScore = applyModeScoreAttempt(state.persisted.modeScores[modeKey], {
      modeKey,
      group,
      modeLabel: cleanLabel,
      correct: examRecord.correctCount,
      total: examRecord.totalQuestions,
      percent: examRecord.percentage,
      timeSec: examRecord.elapsedSec,
      timestamp: examRecord.timestamp,
    });
    const prevHistory = state.persisted.levelAssessmentHistory ?? [];
    const historySummary: LevelAssessmentRecord = {
      ...assessment,
      questionReviews: undefined,
    };
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: advanceStreakForToday(state.persisted.profile),
      lastLevelAssessment: assessment,
      levelAssessmentHistory: [historySummary, ...prevHistory].slice(0, 15),
      examHistory: [enrichedResult, ...state.persisted.examHistory].slice(0, 50),
      modeScores: {
        ...state.persisted.modeScores,
        [modeKey]: nextModeScore,
      },
      lastActivityLabel: `Diagnóstico de nivel (30 preg.): ${assessment.determinedLevel} (${assessment.percentage}%)`,
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  recordScenarioAttempt: async (attempt) => {
    const state = get();
    const modeKey = `emergency:${attempt.scenarioId}`;
    const nextModeScore = applyModeScoreAttempt(state.persisted.modeScores[modeKey], {
      modeKey,
      group: 'emergency',
      modeLabel: attempt.scenarioTitle,
      correct: attempt.optimalDecisions,
      total: attempt.totalDecisions,
      percent: attempt.scorePercent,
      timeSec: null,
      timestamp: attempt.timestamp,
    });
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: advanceStreakForToday(state.persisted.profile),
      scenarioHistory: [attempt, ...state.persisted.scenarioHistory].slice(0, 50),
      modeScores: {
        ...state.persisted.modeScores,
        [modeKey]: nextModeScore,
      },
      lastActivityLabel: `Escenario clínico: ${attempt.scenarioTitle} (${attempt.scorePercent}%)`,
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  completeDailyChallenge: async (isCorrect, chosenIndex) => {
    const state = get();
    const today = getLocalDateKey();
    const advancedProfile = advanceStreakForToday(state.persisted.profile);

    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: {
        ...advancedProfile,
        lastDailyChallengeDate: today,
        dailyChallengeCompleted: true,
        ...(chosenIndex !== undefined ? { lastDailyChallengeChoice: chosenIndex } : {}),
      },
      lastActivityLabel: isCorrect ? 'Reto diario superado' : 'Reto diario completado',
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  updateProfile: async (partial) => {
    const state = get();
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      profile: { ...state.persisted.profile, ...partial },
    };
    set({ persisted: nextPersisted });
    await savePersistedData(nextPersisted);
  },

  updateAppSettings: async (partial) => {
    const state = get();
    const nextSettings = { ...state.persisted.settings, ...partial };
    const nextPersisted: PersistedUserData = {
      ...state.persisted,
      settings: nextSettings,
    };

    const nextMonitorSettings: MonitorSettings = {
      ...state.monitorSettings,
      ...(partial.defaultSpeed !== undefined ? { speedMmPerSec: nextSettings.defaultSpeed } : {}),
      ...(partial.defaultGain !== undefined ? { gainMmPerMv: nextSettings.defaultGain } : {}),
      ...(partial.defaultSamplingHz !== undefined ? { samplingRateHz: nextSettings.defaultSamplingHz } : {}),
      ...(partial.showGridByDefault !== undefined ? { showGrid: nextSettings.showGridByDefault } : {}),
      ...(partial.displayTheme !== undefined ? { displayTheme: nextSettings.displayTheme } : {}),
    };

    if (partial.noisePreset !== undefined) {
      const simNoise = applyNoisePreset(
        getRhythmById(state.ecgParams.rhythmId).defaultParams,
        nextSettings.noisePreset
      );
      set({
        persisted: nextPersisted,
        ecgParams: {
          ...state.ecgParams,
          noiseLevel: simNoise.noiseLevel,
          baselineWander: simNoise.baselineWander,
        },
        monitorSettings: nextMonitorSettings,
      });
    } else {
      set({
        persisted: nextPersisted,
        monitorSettings: nextMonitorSettings,
      });
    }
    await savePersistedData(nextPersisted);
  },

  importBackupData: async (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedUserData>;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
        return { ok: false, error: 'El archivo JSON no contiene un respaldo válido de ECG MASTER.' };
      }
      const merged = mergeWithDefaults(parsed);
      set({ persisted: merged });
      await savePersistedData(merged);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error al leer el formato JSON.' };
    }
  },

  resetAllProgress: async () => {
    const fresh = await resetPersistedData();
    set({
      persisted: fresh,
      ecgParams: { ...DEFAULT_ECG_PARAMS },
      simBaselineParams: { ...DEFAULT_ECG_PARAMS },
    });
  },
}));
