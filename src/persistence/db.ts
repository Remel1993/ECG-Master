import {
  AppSettings,
  ExamResultRecord,
  ModeScoreGroup,
  ModeScoreRecord,
  PersistedUserData,
  ScenarioAttemptRecord,
  UserProfile,
} from '../types/ecg';
import { normalizeStreakProfile } from '../utils/streak';

const DB_NAME = 'ecg_master_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'user_data_v1';
const LS_FALLBACK_KEY = 'ecg_master_fallback_v1';
const UI_THEME_CACHE_KEY = 'ecg_master_ui_theme_v1';
const LS_PENDING_SYNC_KEY = 'ecg_master_pending_sync_v1';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Estudiante Clínico',
  role: 'Médico / Estudiante de Ciencias de la Salud',
  learningLevel: 'Básico',
  dailyStreak: 0,
  lastDailyChallengeDate: null,
  lastStreakDate: null,
  dailyChallengeCompleted: false,
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultSpeed: 25,
  defaultGain: 10,
  defaultSamplingHz: 500,
  showGridByDefault: true,
  sweepEffect: true,
  audioBeepEnabled: false,
  uiSoundEnabled: true,
  uiTheme: 'dark',
  noisePreset: 'intense',
  displayTheme: 'monitor',
};

export const INITIAL_PERSISTED_DATA: PersistedUserData = {
  profile: DEFAULT_PROFILE,
  settings: DEFAULT_SETTINGS,
  completedLessons: [],
  lessonScores: {},
  rhythmPractice: {},
  examHistory: [],
  scenarioHistory: [],
  modeScores: {},
  lastLevelAssessment: null,
  levelAssessmentHistory: [],
  labPresets: [],
  lastActivityLabel: 'Inicio de sesión de entrenamiento',
  lastModule: 'inicio',
};

const ECG500_LABEL_PREFIX_TO_KEY: Array<[string, string, string]> = [
  ['Modo Examen 500', 'ecg500:examen', 'Modo Examen 500'],
  ['Modo Aleatorio', 'ecg500:aleatorio', 'Modo Aleatorio'],
  ['Casos Clínicos', 'ecg500:casos', 'Casos Clínicos'],
  ['Emergencias y Reanimación', 'ecg500:emergencias', 'Emergencias y Reanimación'],
  ['Modo Experto', 'ecg500:experto', 'Modo Experto'],
  ['Reconocimiento Rápido', 'ecg500:rapido', 'Reconocimiento Rápido'],
];

export function resolveExamModeKey(exam: Pick<ExamResultRecord, 'id' | 'mode' | 'modeKey' | 'modeLabel'>): {
  modeKey: string;
  group: ModeScoreGroup;
  cleanLabel: string;
} {
  if (exam.modeKey) {
    const group: ModeScoreGroup = exam.modeKey.startsWith('ecg500:')
      ? 'ecg500'
      : exam.modeKey.startsWith('emergency:')
      ? 'emergency'
      : 'classic';
    const cleanLabel = exam.modeLabel.replace(/\s*\(\d+\s+trazados\)\s*$/i, '').trim();
    return { modeKey: exam.modeKey, group, cleanLabel };
  }

  if (exam.mode === 'level_assessment') {
    return {
      modeKey: 'level_assessment:30',
      group: 'classic',
      cleanLabel: 'Examen de Nivel Real (30 Preguntas)',
    };
  }

  if (exam.id.startsWith('ecg500_')) {
    for (const [prefix, key, label] of ECG500_LABEL_PREFIX_TO_KEY) {
      if (exam.modeLabel.startsWith(prefix)) {
        return { modeKey: key, group: 'ecg500', cleanLabel: label };
      }
    }
  }

  return {
    modeKey: `classic:${exam.mode}`,
    group: 'classic',
    cleanLabel: exam.modeLabel,
  };
}

export function applyModeScoreAttempt(
  prev: ModeScoreRecord | undefined,
  params: {
    modeKey: string;
    group: ModeScoreGroup;
    modeLabel: string;
    correct: number;
    total: number;
    percent: number;
    timeSec: number | null;
    timestamp: number;
  }
): ModeScoreRecord {
  const isBetterScore =
    !prev ||
    params.percent > prev.bestPercent ||
    (params.percent === prev.bestPercent && params.correct > prev.bestCorrect) ||
    (params.percent === prev.bestPercent &&
      params.correct === prev.bestCorrect &&
      params.timeSec !== null &&
      (prev.bestTimeSec === null || params.timeSec < prev.bestTimeSec));

  const isLatest = !prev || params.timestamp >= prev.lastPlayedAt;

  return {
    modeKey: params.modeKey,
    group: params.group,
    modeLabel: params.modeLabel,
    attempts: (prev?.attempts ?? 0) + 1,
    bestPercent: isBetterScore ? params.percent : prev.bestPercent,
    bestCorrect: isBetterScore ? params.correct : prev.bestCorrect,
    bestTotal: isBetterScore ? params.total : prev.bestTotal,
    bestTimeSec:
      params.timeSec !== null
        ? isBetterScore
          ? params.timeSec
          : prev.bestTimeSec
        : prev?.bestTimeSec ?? null,
    lastPercent: isLatest ? params.percent : prev.lastPercent,
    lastCorrect: isLatest ? params.correct : prev.lastCorrect,
    lastTotal: isLatest ? params.total : prev.lastTotal,
    lastTimeSec: isLatest ? params.timeSec : prev.lastTimeSec,
    totalCorrect: (prev?.totalCorrect ?? 0) + params.correct,
    totalQuestions: (prev?.totalQuestions ?? 0) + params.total,
    lastPlayedAt: isLatest ? params.timestamp : prev.lastPlayedAt,
  };
}

function backfillModeScores(
  existing: Record<string, ModeScoreRecord> | undefined,
  examHistory: ExamResultRecord[],
  scenarioHistory: ScenarioAttemptRecord[]
): Record<string, ModeScoreRecord> {
  if (existing && Object.keys(existing).length > 0) {
    return { ...existing };
  }
  const map: Record<string, ModeScoreRecord> = {};

  for (const ex of [...examHistory].sort((a, b) => a.timestamp - b.timestamp)) {
    const { modeKey, group, cleanLabel } = resolveExamModeKey(ex);
    map[modeKey] = applyModeScoreAttempt(map[modeKey], {
      modeKey,
      group,
      modeLabel: cleanLabel,
      correct: ex.correctCount,
      total: ex.totalQuestions,
      percent: ex.percentage,
      timeSec: ex.elapsedSec ?? null,
      timestamp: ex.timestamp,
    });
  }

  for (const sc of [...scenarioHistory].sort((a, b) => a.timestamp - b.timestamp)) {
    const modeKey = `emergency:${sc.scenarioId}`;
    map[modeKey] = applyModeScoreAttempt(map[modeKey], {
      modeKey,
      group: 'emergency',
      modeLabel: sc.scenarioTitle,
      correct: sc.optimalDecisions,
      total: sc.totalDecisions,
      percent: sc.scorePercent,
      timeSec: null,
      timestamp: sc.timestamp,
    });
  }

  return map;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open error'));
  });
}

function syncUiThemeCache(theme: 'dark' | 'light' | undefined): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(UI_THEME_CACHE_KEY, theme === 'light' ? 'light' : 'dark');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadInitialPersistedDataSync(): PersistedUserData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...INITIAL_PERSISTED_DATA };
  }
  let cachedTheme: 'dark' | 'light' | null = null;
  try {
    const rawTheme = window.localStorage.getItem(UI_THEME_CACHE_KEY);
    if (rawTheme === 'light' || rawTheme === 'dark') {
      cachedTheme = rawTheme;
    }
  } catch {
    // ignore
  }

  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
      const merged = mergeWithDefaults(parsed);
      if (cachedTheme) {
        merged.settings = { ...merged.settings, uiTheme: cachedTheme };
      }
      return merged;
    }
  } catch {
    // ignore parse failure
  }

  if (cachedTheme) {
    return {
      ...INITIAL_PERSISTED_DATA,
      settings: { ...DEFAULT_SETTINGS, uiTheme: cachedTheme },
    };
  }
  return { ...INITIAL_PERSISTED_DATA };
}

export async function loadPersistedData(): Promise<{ data: PersistedUserData; storageMode: 'indexeddb' | 'localstorage' | 'memory' }> {
  let pendingLsData: PersistedUserData | null = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const isPending = window.localStorage.getItem(LS_PENDING_SYNC_KEY) === '1';
      if (isPending) {
        const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
        if (raw) {
          pendingLsData = mergeWithDefaults(JSON.parse(raw) as Partial<PersistedUserData>);
        }
      }
    }
  } catch {
    pendingLsData = null;
  }

  try {
    const db = await openDatabase();
    if (pendingLsData) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          const req = store.put(pendingLsData, STATE_KEY);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
        window.localStorage.removeItem(LS_PENDING_SYNC_KEY);
      } catch {
        // ignore background sync failure
      }
      syncUiThemeCache(pendingLsData.settings.uiTheme);
      return { data: pendingLsData, storageMode: 'indexeddb' };
    }

    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        if (req.result) {
          const merged = mergeWithDefaults(req.result as Partial<PersistedUserData>);
          syncUiThemeCache(merged.settings.uiTheme);
          resolve({
            data: merged,
            storageMode: 'indexeddb',
          });
        } else {
          try {
            const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
              const merged = mergeWithDefaults(parsed);
              syncUiThemeCache(merged.settings.uiTheme);
              resolve({ data: merged, storageMode: 'indexeddb' });
              return;
            }
          } catch {
            // ignore localStorage read failure
          }
          const initial = loadInitialPersistedDataSync();
          syncUiThemeCache(initial.settings.uiTheme);
          resolve({ data: initial, storageMode: 'indexeddb' });
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
        const merged = mergeWithDefaults(parsed);
        syncUiThemeCache(merged.settings.uiTheme);
        return { data: merged, storageMode: 'localstorage' };
      }
    } catch {
      // ignore localStorage failure
    }
    const fallback = loadInitialPersistedDataSync();
    return { data: fallback, storageMode: 'memory' };
  }
}

export async function savePersistedData(data: PersistedUserData): Promise<void> {
  // Always mirror synchronously to localStorage so theme & scores survive abrupt tab/app exits
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      syncUiThemeCache(data.settings?.uiTheme);
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
      window.localStorage.setItem(LS_PENDING_SYNC_KEY, '1');
    }
  } catch {
    // ignore quota / private mode failures
  }

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(LS_PENDING_SYNC_KEY);
      }
    } catch {
      // ignore
    }
  } catch {
    // localStorage mirror already written above
  }
}

export async function resetPersistedData(): Promise<PersistedUserData> {
  const fresh: PersistedUserData = JSON.parse(JSON.stringify(INITIAL_PERSISTED_DATA));
  await savePersistedData(fresh);
  return fresh;
}

export function mergeWithDefaults(partial: Partial<PersistedUserData>): PersistedUserData {
  const examHistory = Array.isArray(partial.examHistory) ? partial.examHistory : [];
  const scenarioHistory = Array.isArray(partial.scenarioHistory) ? partial.scenarioHistory : [];
  const rhythmPractice = partial.rhythmPractice ?? {};

  let rawProfile: UserProfile = { ...DEFAULT_PROFILE, ...(partial.profile ?? {}) };
  if (
    partial.profile?.lastStreakDate === undefined &&
    !partial.profile?.lastDailyChallengeDate
  ) {
    let latestTs = 0;
    for (const ex of examHistory) {
      if (ex.timestamp > latestTs) latestTs = ex.timestamp;
    }
    for (const sc of scenarioHistory) {
      if (sc.timestamp > latestTs) latestTs = sc.timestamp;
    }
    for (const rp of Object.values(rhythmPractice)) {
      if (rp.lastPracticedAt > latestTs) latestTs = rp.lastPracticedAt;
    }
    if (latestTs > 0) {
      const d = new Date(latestTs);
      const localKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      rawProfile = {
        ...rawProfile,
        lastStreakDate: localKey,
        dailyStreak: Math.max(1, rawProfile.dailyStreak),
      };
    }
  }

  return {
    ...INITIAL_PERSISTED_DATA,
    ...partial,
    lastModule:
      (partial.lastModule as string | undefined) === 'laboratorio'
        ? 'simulador'
        : (partial.lastModule ?? 'inicio'),
    profile: normalizeStreakProfile(rawProfile),
    settings: { ...DEFAULT_SETTINGS, ...(partial.settings ?? {}), noisePreset: 'intense' },
    completedLessons: Array.isArray(partial.completedLessons) ? partial.completedLessons : [],
    lessonScores: partial.lessonScores ?? {},
    rhythmPractice,
    examHistory,
    scenarioHistory,
    modeScores: backfillModeScores(partial.modeScores, examHistory, scenarioHistory),
    lastLevelAssessment: partial.lastLevelAssessment ?? null,
    levelAssessmentHistory: Array.isArray(partial.levelAssessmentHistory) && partial.levelAssessmentHistory.length > 0
      ? partial.levelAssessmentHistory
      : partial.lastLevelAssessment
      ? [{ ...partial.lastLevelAssessment, questionReviews: undefined }]
      : [],
    labPresets: Array.isArray(partial.labPresets) ? partial.labPresets : [],
  };
}
