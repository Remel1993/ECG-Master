import { type ComponentType, lazy } from 'react';
import { ModuleId } from '../types/ecg';
import { preloadHeart3D } from '../components/ui/LazyHeart3DPanel';

export type LazyModuleId = Exclude<ModuleId, 'inicio'>;
type ModuleComponent = ComponentType<Record<string, never>>;
type ModuleImporter = () => Promise<{ default: ModuleComponent }>;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('Importing a module script failed') ||
    message.includes('Loading chunk') ||
    message.includes('ChunkLoadError')
  );
}

async function importWithRetry(importer: ModuleImporter, retries = 2) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (!isChunkLoadError(err) || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)));
    }
  }
  throw lastError;
}

const RAW_IMPORTERS: Record<LazyModuleId, ModuleImporter> = {
  fundamentos: () =>
    import('../modules/VisualFundamentalsView').then((m) => ({
      default: m.VisualFundamentalsView,
    })),
  academia: () =>
    import('../modules/AcademyView').then((m) => ({ default: m.AcademyView })),
  simulador: () =>
    import('../modules/SimulatorView').then((m) => ({ default: m.SimulatorView })),
  biblioteca: () =>
    import('../modules/LibraryView').then((m) => ({ default: m.LibraryView })),
  pizarra: () =>
    import('../modules/WhiteboardView').then((m) => ({ default: m.WhiteboardView })),
  bibliografia: () =>
    import('../modules/BibliographyView').then((m) => ({ default: m.BibliographyView })),
  emergencias: () =>
    import('../modules/EmergenciesView').then((m) => ({ default: m.EmergenciesView })),
  evaluaciones: () =>
    import('../modules/EvaluationsView').then((m) => ({ default: m.EvaluationsView })),
  progreso: () =>
    import('../modules/ProgressView').then((m) => ({ default: m.ProgressView })),
  perfil: () =>
    import('../modules/ProfileView').then((m) => ({ default: m.ProfileView })),
  configuracion: () =>
    import('../modules/SettingsView').then((m) => ({ default: m.SettingsView })),
};

const modulePromises = new Map<LazyModuleId, Promise<{ default: ModuleComponent }>>();
const loadedModuleSet = new Set<LazyModuleId>();

function loadLazyModule(id: LazyModuleId): Promise<{ default: ModuleComponent }> {
  const existing = modulePromises.get(id);
  if (existing) return existing;

  const promise = importWithRetry(RAW_IMPORTERS[id])
    .then((mod) => {
      loadedModuleSet.add(id);
      return mod;
    })
    .catch((err) => {
      modulePromises.delete(id);
      throw err;
    });

  modulePromises.set(id, promise);
  return promise;
}

export const LazyModules: Record<LazyModuleId, React.LazyExoticComponent<ModuleComponent>> = {
  fundamentos: lazy(() => loadLazyModule('fundamentos')),
  academia: lazy(() => loadLazyModule('academia')),
  simulador: lazy(() => loadLazyModule('simulador')),
  biblioteca: lazy(() => loadLazyModule('biblioteca')),
  pizarra: lazy(() => loadLazyModule('pizarra')),
  bibliografia: lazy(() => loadLazyModule('bibliografia')),
  emergencias: lazy(() => loadLazyModule('emergencias')),
  evaluaciones: lazy(() => loadLazyModule('evaluaciones')),
  progreso: lazy(() => loadLazyModule('progreso')),
  perfil: lazy(() => loadLazyModule('perfil')),
  configuracion: lazy(() => loadLazyModule('configuracion')),
};

export function isModuleLoaded(id: ModuleId): boolean {
  return id === 'inicio' || loadedModuleSet.has(id);
}

export function preloadModule(id: ModuleId): void {
  if (id === 'inicio' || typeof window === 'undefined') return;
  if (loadedModuleSet.has(id)) return;
  void loadLazyModule(id).catch(() => {});
}

// Priority order tuned for mobile tab bar first, then clinical training, then reference tools
const PRELOAD_PRIORITY_ORDER: LazyModuleId[] = [
  'simulador',
  'biblioteca',
  'perfil',
  'academia',
  'fundamentos',
  'evaluaciones',
  'emergencias',
  'progreso',
  'configuracion',
  'bibliografia',
  'pizarra',
];

let backgroundPreloadStarted = false;

export function scheduleBackgroundModulePreload(): () => void {
  if (typeof window === 'undefined' || backgroundPreloadStarted) {
    return () => {};
  }
  backgroundPreloadStarted = true;

  let cancelled = false;
  let timerId: number | null = null;
  let idleId: number | null = null;

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const saveData = Boolean(nav.connection?.saveData);
  const slow2g = nav.connection?.effectiveType === 'slow-2g' || nav.connection?.effectiveType === '2g';

  // Even on constrained data, preload the primary 3 mobile tabs; otherwise warm all modules gently on idle.
  const queue: LazyModuleId[] = saveData || slow2g
    ? ['simulador', 'biblioteca', 'perfil']
    : [...PRELOAD_PRIORITY_ORDER];

  const scheduleNext = (delayMs: number, fn: () => void) => {
    if (cancelled) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    timerId = window.setTimeout(() => {
      if (cancelled) return;
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(() => {
          if (!cancelled) fn();
        }, { timeout: 600 });
      } else {
        fn();
      }
    }, delayMs);
  };

  let idx = 0;
  const step = () => {
    if (cancelled) return;
    if (idx < queue.length) {
      const id = queue[idx++];
      if (!loadedModuleSet.has(id)) {
        void loadLazyModule(id)
          .catch(() => {})
          .finally(() => {
            if (!cancelled) scheduleNext(35, step);
          });
      } else {
        scheduleNext(0, step);
      }
      return;
    }

    // After core modules are cached in memory, gently warm the 3D Heart chunk if connection allows
    if (!saveData && !slow2g) {
      preloadHeart3D();
    }
  };

  // Wait for first dashboard frame before warming background modules
  const rafId = window.requestAnimationFrame(() => {
    scheduleNext(120, step);
  });

  return () => {
    cancelled = true;
    window.cancelAnimationFrame(rafId);
    if (timerId !== null) window.clearTimeout(timerId);
    const win = window as Window & { cancelIdleCallback?: (id: number) => void };
    if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(idleId);
    }
  };
}
