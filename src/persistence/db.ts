import { AppSettings, PersistedUserData, UserProfile } from '../types/ecg';

const DB_NAME = 'ecg_master_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'user_data_v1';
const LS_FALLBACK_KEY = 'ecg_master_fallback_v1';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Estudiante Clínico',
  role: 'Médico / Estudiante de Ciencias de la Salud',
  learningLevel: 'Básico',
  dailyStreak: 1,
  lastDailyChallengeDate: null,
  dailyChallengeCompleted: false,
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultSpeed: 25,
  defaultGain: 10,
  defaultSamplingHz: 500,
  showGridByDefault: true,
  sweepEffect: true,
  audioBeepEnabled: false,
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
  labPresets: [],
  lastActivityLabel: 'Inicio de sesión de entrenamiento',
  lastModule: 'inicio',
};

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

export async function loadPersistedData(): Promise<{ data: PersistedUserData; storageMode: 'indexeddb' | 'localstorage' | 'memory' }> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve({
            data: mergeWithDefaults(req.result as Partial<PersistedUserData>),
            storageMode: 'indexeddb',
          });
        } else {
          resolve({ data: { ...INITIAL_PERSISTED_DATA }, storageMode: 'indexeddb' });
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
        return { data: mergeWithDefaults(parsed), storageMode: 'localstorage' };
      }
    } catch {
      // ignore localStorage failure
    }
    return { data: { ...INITIAL_PERSISTED_DATA }, storageMode: 'memory' };
  }
}

export async function savePersistedData(data: PersistedUserData): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
    } catch {
      // silent fallback
    }
  }
}

export async function resetPersistedData(): Promise<PersistedUserData> {
  const fresh: PersistedUserData = JSON.parse(JSON.stringify(INITIAL_PERSISTED_DATA));
  await savePersistedData(fresh);
  return fresh;
}

export function mergeWithDefaults(partial: Partial<PersistedUserData>): PersistedUserData {
  return {
    ...INITIAL_PERSISTED_DATA,
    ...partial,
    lastModule: partial.lastModule === 'laboratorio' ? 'simulador' : (partial.lastModule ?? 'inicio'),
    profile: { ...DEFAULT_PROFILE, ...(partial.profile ?? {}) },
    settings: { ...DEFAULT_SETTINGS, ...(partial.settings ?? {}), noisePreset: 'intense' },
    completedLessons: Array.isArray(partial.completedLessons) ? partial.completedLessons : [],
    lessonScores: partial.lessonScores ?? {},
    rhythmPractice: partial.rhythmPractice ?? {},
    examHistory: Array.isArray(partial.examHistory) ? partial.examHistory : [],
    scenarioHistory: Array.isArray(partial.scenarioHistory) ? partial.scenarioHistory : [],
    labPresets: Array.isArray(partial.labPresets) ? partial.labPresets : [],
  };
}
