import {
  Component,
  type ErrorInfo,
  type ReactNode,
  Suspense,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './modules/DashboardView';
import { useAppStore } from './store/useAppStore';
import {
  LazyModules,
  isChunkLoadError,
  scheduleBackgroundModulePreload,
} from './utils/moduleLoader';
import { resetScrollToTop } from './utils/scrollUtils';

interface ModuleErrorBoundaryProps {
  resetKey: string;
  onRetry: () => void;
  children: ReactNode;
}

interface ModuleErrorBoundaryState {
  error: Error | null;
}

class ModuleErrorBoundary extends Component<ModuleErrorBoundaryProps, ModuleErrorBoundaryState> {
  state: ModuleErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ModuleErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via inline recovery UI
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }
    const isNetwork = isChunkLoadError(this.state.error);
    return (
      <div className="min-h-[260px] border border-[#24344D] bg-[#131E33] p-6 flex flex-col items-center justify-center text-center gap-3">
        <div className="text-sm font-semibold text-[#EDF4FC]">
          {isNetwork
            ? 'No se pudo cargar este módulo por una interrupción temporal.'
            : 'Ocurrió un problema inesperado al abrir este módulo.'}
        </div>
        <p className="text-xs text-[#889DBB] max-w-md leading-relaxed">
          {isNetwork
            ? 'La aplicación puede haberse actualizado o perdido conexión brevemente. Reintenta o recarga la página.'
            : this.state.error.message}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              this.setState({ error: null });
              this.props.onRetry();
            }}
            className="px-3.5 py-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold rounded-sm cursor-pointer"
          >
            Reintentar
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3.5 py-2 bg-[#0F172A] border border-[#24344D] hover:border-[#38BDF8] text-[#BAE6FD] text-xs font-medium rounded-sm cursor-pointer"
          >
            Recargar aplicación
          </button>
        </div>
      </div>
    );
  }
}

function ModuleLoadingFallback() {
  return (
    <div className="min-h-[240px] border border-[#24344D] bg-[#131E33] p-6 flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-xs font-mono-tabular text-[#889DBB]">
        <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-pulse" aria-hidden="true" />
        <span>Cargando módulo...</span>
      </div>
    </div>
  );
}

export default function App() {
  const activeModule = useAppStore((s) => s.activeModule);
  const navTransitionToken = useAppStore((s) => s.navTransitionToken);
  const initPersistence = useAppStore((s) => s.initPersistence);
  const [retryNonce, setRetryNonce] = useState(0);

  // Keep the current view interactive and painted during async module loading instead of flashing a loading screen
  const deferredModule = useDeferredValue(activeModule);
  const isTransitioning = deferredModule !== activeModule;

  useEffect(() => {
    void initPersistence();
  }, [initPersistence]);

  useEffect(() => {
    return scheduleBackgroundModulePreload();
  }, []);

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [deferredModule, navTransitionToken]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobileViewport =
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      Math.min(window.innerWidth, window.innerHeight) < 768;
    if (!isMobileViewport) return;
    const orient = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    orient?.lock?.('portrait').catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const clearTouchFocus = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          !(active instanceof HTMLInputElement) &&
          !(active instanceof HTMLTextAreaElement) &&
          !(active instanceof HTMLSelectElement) &&
          !active.isContentEditable
        ) {
          active.blur();
        }
      });
    };
    document.addEventListener('pointerup', clearTouchFocus, true);
    document.addEventListener('pointercancel', clearTouchFocus, true);
    return () => {
      document.removeEventListener('pointerup', clearTouchFocus, true);
      document.removeEventListener('pointercancel', clearTouchFocus, true);
    };
  }, []);

  const renderModule = () => {
    switch (deferredModule) {
      case 'inicio':
        return <DashboardView />;
      case 'fundamentos':
        return <LazyModules.fundamentos />;
      case 'academia':
        return <LazyModules.academia />;
      case 'simulador':
        return <LazyModules.simulador />;
      case 'biblioteca':
        return <LazyModules.biblioteca />;
      case 'pizarra':
        return <LazyModules.pizarra />;
      case 'bibliografia':
        return <LazyModules.bibliografia />;
      case 'emergencias':
        return <LazyModules.emergencias />;
      case 'evaluaciones':
        return <LazyModules.evaluaciones />;
      case 'progreso':
        return <LazyModules.progreso />;
      case 'perfil':
        return <LazyModules.perfil />;
      case 'configuracion':
        return <LazyModules.configuracion />;
    }
  };

  return (
    <AppShell>
      {isTransitioning && (
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-50 h-[2.5px] bg-[#38BDF8]/25 overflow-hidden pointer-events-none"
        >
          <div className="h-full w-1/2 bg-[#38BDF8] animate-pulse" />
        </div>
      )}
      <ModuleErrorBoundary
        resetKey={`${deferredModule}:${retryNonce}`}
        onRetry={() => setRetryNonce((n) => n + 1)}
      >
        <Suspense fallback={<ModuleLoadingFallback />}>{renderModule()}</Suspense>
      </ModuleErrorBoundary>
    </AppShell>
  );
}
