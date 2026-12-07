import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Home,
  Library,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { ModuleId } from '../../types/ecg';
import { OfflineIndicator } from '../pwa/OfflineIndicator';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { resetScrollToTop } from '../../utils/scrollUtils';

export interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Inicio', shortLabel: 'Inicio', icon: Home },
  { id: 'academia', label: 'Academia ECG', shortLabel: 'Academia', icon: BookOpen },
  { id: 'simulador', label: 'Simulador y Lab ECG', shortLabel: 'Simulador', icon: Activity },
  { id: 'biblioteca', label: 'Biblioteca de Arritmias', shortLabel: 'Biblioteca', icon: Library },
  { id: 'bibliografia', label: 'Bibliografía y Documentos', shortLabel: 'Bibliografía', icon: BookMarked },
  { id: 'emergencias', label: 'Emergencias Cardiovasculares', shortLabel: 'Emergencias', icon: AlertTriangle },
  { id: 'evaluaciones', label: 'Evaluaciones', shortLabel: 'Exámenes', icon: ClipboardCheck },
  { id: 'progreso', label: 'Progreso y Estadísticas', shortLabel: 'Progreso', icon: BarChart3 },
  { id: 'configuracion', label: 'Configuración', shortLabel: 'Ajustes', icon: Settings },
];

const MOBILE_PRIMARY_IDS: ModuleId[] = ['inicio', 'simulador', 'academia', 'evaluaciones'];

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const activeModule = useAppStore((s) => s.activeModule);
  const simulatorMode = useAppStore((s) => s.simulatorMode);
  const librarySelectedRhythmId = useAppStore((s) => s.librarySelectedRhythmId);
  const librarySelectedMegaCategory = useAppStore((s) => s.librarySelectedMegaCategory);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const profile = useAppStore((s) => s.persisted.profile);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const activeModuleRef = useRef<ModuleId>(activeModule);
  const mobileMenuOpenRef = useRef(mobileMenuOpen);
  const exitModalOpenRef = useRef(exitModalOpen);
  const allowExitRef = useRef(false);

  activeModuleRef.current = activeModule;
  mobileMenuOpenRef.current = mobileMenuOpen;
  exitModalOpenRef.current = exitModalOpen;

  const handleBackAction = useCallback(() => {
    if (exitModalOpenRef.current) {
      setExitModalOpen(false);
      return;
    }
    if (mobileMenuOpenRef.current) {
      setMobileMenuOpen(false);
      return;
    }
    if (activeModuleRef.current !== 'inicio') {
      setActiveModule('inicio');
      return;
    }
    setExitModalOpen(true);
  }, [setActiveModule]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentState = window.history.state as { ecgMaster?: string } | null;
    if (currentState?.ecgMaster !== 'guard') {
      window.history.replaceState({ ...(currentState ?? {}), ecgMaster: 'root' }, '');
      window.history.pushState({ ecgMaster: 'guard' }, '');
    }

    const onPopState = () => {
      if (allowExitRef.current) return;
      handleBackAction();
      window.history.pushState({ ecgMaster: 'guard' }, '');
    };

    const onDocumentBackButton = (event: Event) => {
      event.preventDefault();
      handleBackAction();
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('backbutton', onDocumentBackButton, false);

    type CapacitorAppPlugin = {
      addListener?: (
        eventName: 'backButton',
        listenerFunc: () => void
      ) => Promise<{ remove: () => Promise<void> | void }> | { remove: () => Promise<void> | void };
      exitApp?: () => Promise<void> | void;
    };
    const capApp = (window as unknown as { Capacitor?: { Plugins?: { App?: CapacitorAppPlugin } } })
      .Capacitor?.Plugins?.App;
    let removeCapListener: (() => void) | null = null;
    if (capApp?.addListener) {
      const handleOrPromise = capApp.addListener('backButton', () => {
        handleBackAction();
      });
      if (handleOrPromise && typeof (handleOrPromise as Promise<unknown>).then === 'function') {
        void (handleOrPromise as Promise<{ remove: () => Promise<void> | void }>).then((h) => {
          removeCapListener = () => {
            void h.remove();
          };
        });
      } else if (handleOrPromise && 'remove' in handleOrPromise) {
        removeCapListener = () => {
          void handleOrPromise.remove();
        };
      }
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('backbutton', onDocumentBackButton, false);
      removeCapListener?.();
    };
  }, [handleBackAction]);

  useEffect(() => {
    if (!exitModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExitModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitModalOpen]);

  const handleConfirmExit = () => {
    setExitModalOpen(false);
    const capApp = (
      window as unknown as {
        Capacitor?: { Plugins?: { App?: { exitApp?: () => Promise<void> | void } } };
      }
    ).Capacitor?.Plugins?.App;

    if (capApp?.exitApp) {
      void capApp.exitApp();
      return;
    }

    allowExitRef.current = true;
    window.close();
    window.history.go(-2);

    // If browser/iframe stayed open (no previous page in stack), re-arm guard
    window.setTimeout(() => {
      allowExitRef.current = false;
      const st = window.history.state as { ecgMaster?: string } | null;
      if (st?.ecgMaster !== 'guard') {
        window.history.pushState({ ecgMaster: 'guard' }, '');
      }
    }, 600);
  };

  useLayoutEffect(() => {
    resetScrollToTop([mainRef.current]);
  }, [activeModule, simulatorMode, librarySelectedRhythmId, librarySelectedMegaCategory]);

  const activeItem = NAV_ITEMS.find((i) => i.id === activeModule) ?? NAV_ITEMS[0];

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#050A0E] text-[#E6EFF4] flex flex-col lg:flex-row">
      {/* Desktop Clinical Workstation Sidebar */}
      <aside
        aria-label="Navegación principal"
        className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 border-r border-[#192A37] bg-[#070E14] sticky top-0 h-screen"
      >
        <div className="px-4 py-4 border-b border-[#192A37] flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-[#00F068]/10 border border-[#00F068]/40 flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-[#E6EFF4] whitespace-nowrap">
              ECG MASTER
            </div>
            <div className="text-[11px] text-[#839BA8] whitespace-nowrap">
              Aprende. Interpreta. Responde.
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium transition-colors text-left border-y border-transparent ${
                  isActive
                    ? 'bg-[#0F1B24] text-[#00F068] border-y-[#192A37]'
                    : 'text-[#839BA8] hover:text-[#E6EFF4] hover:bg-[#0A131A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="leading-snug">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#192A37] space-y-2 bg-[#060B10]">
          <div className="text-xs space-y-0.5">
            <div className="font-medium text-[#E6EFF4] leading-snug break-words">{profile.name}</div>
            <div className="text-[11px] font-mono-tabular text-[#839BA8] leading-snug">
              {profile.learningLevel} · Racha {profile.dailyStreak} d
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-[#839BA8]">
            Plataforma educativa de simulación sintética. No es un dispositivo médico certificado.
          </p>
        </div>
      </aside>

      {/* Mobile Compact App Header */}
      <header className="lg:hidden sticky top-0 z-30 min-h-[48px] px-3 py-1.5 flex items-center justify-between gap-2 bg-[#070E14] border-b border-[#192A37]">
        <div className="flex items-center gap-1.5 min-w-0">
          {activeModule !== 'inicio' && (
            <button
              type="button"
              onClick={() => handleSelect('inicio')}
              aria-label="Volver a inicio"
              className="w-7 h-7 rounded-sm border border-[#192A37] bg-[#0A131A] text-[#E6EFF4] hover:border-[#38BDF8] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <div className="w-6 h-6 rounded bg-[#00F068]/10 border border-[#00F068]/40 flex items-center justify-center shrink-0">
            <Activity className="w-3.5 h-3.5 text-[#00F068]" aria-hidden="true" />
          </div>
          <span className="text-xs font-bold tracking-tight text-[#E6EFF4] whitespace-nowrap shrink-0">
            ECG MASTER
          </span>
          <span className="text-[#839BA8] text-xs shrink-0" aria-hidden="true">·</span>
          <span className="text-xs font-medium text-[#38BDF8] leading-tight truncate">{activeItem.shortLabel}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />
          {activeModule !== 'simulador' && (
            <button
              type="button"
              onClick={() => handleSelect('simulador')}
              className="px-2 py-1.5 bg-[#00F068] text-[#041008] text-[11px] font-semibold rounded-sm whitespace-nowrap"
            >
              Simulador
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Cerrar menú de módulos' : 'Abrir menú de módulos'}
            aria-expanded={mobileMenuOpen}
            className="px-2 py-1.5 border border-[#192A37] bg-[#0A131A] text-xs font-medium text-[#E6EFF4] flex items-center gap-1 whitespace-nowrap rounded-sm"
          >
            {mobileMenuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
            <span className="hidden min-[400px]:inline">Módulos</span>
          </button>
        </div>
      </header>

      {/* Mobile Thumb-Reachable Bottom Sheet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#020508]/80"
          />
          <div className="relative z-10 bg-[#070E14] border-t border-[#192A37] max-h-[82vh] flex flex-col">
            <div className="h-12 px-4 flex items-center justify-between border-b border-[#192A37] shrink-0">
              <div>
                <div className="text-xs font-semibold text-[#E6EFF4]">Módulos ECG MASTER</div>
                <div className="text-[11px] text-[#839BA8]">Simulación educativa · Uso no diagnóstico</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="p-2 text-[#839BA8] hover:text-[#E6EFF4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto divide-y divide-[#192A37]">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full min-h-[48px] flex items-center justify-between px-4 py-3 text-sm font-medium text-left transition-colors ${
                      isActive
                        ? 'bg-[#0F1B24] text-[#00F068]'
                        : 'bg-[#070E14] text-[#E6EFF4] active:bg-[#0A131A]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-mono-tabular text-[#00F068]">Activo</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-18 lg:pb-0">
        {/* Desktop Clinical Top Ribbon */}
        <div className="hidden lg:flex items-center justify-between gap-6 px-5 h-11 border-b border-[#192A37] bg-[#070E14]">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeModule !== 'inicio' && (
              <button
                type="button"
                onClick={() => handleSelect('inicio')}
                aria-label="Volver a inicio"
                className="px-2 py-1 border border-[#192A37] bg-[#0A131A] hover:border-[#38BDF8] text-[#839BA8] hover:text-[#E6EFF4] text-xs font-medium inline-flex items-center gap-1 rounded-sm transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inicio</span>
              </button>
            )}
            <h1 className="text-sm font-semibold text-[#E6EFF4] whitespace-nowrap">
              {activeItem.label}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton />
            {activeModule !== 'simulador' && (
              <button
                type="button"
                onClick={() => handleSelect('simulador')}
                className="px-3 py-1 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold transition-colors whitespace-nowrap rounded-sm"
              >
                Abrir Simulador
              </button>
            )}
          </div>
        </div>

        <main
          ref={mainRef}
          className="flex-1 min-w-0 p-2.5 sm:p-4 lg:p-5 max-w-[1440px] w-full mx-auto"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Navegación rápida móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 pb-[env(safe-area-inset-bottom)] bg-[#070E14] border-t border-[#192A37] grid grid-cols-5"
      >
        {MOBILE_PRIMARY_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const isActive = activeModule === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors border-t-2 ${
                isActive
                  ? 'text-[#00F068] border-t-[#00F068] bg-[#0A131A]'
                  : 'text-[#839BA8] border-t-transparent'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="text-[10px] sm:text-[11px] leading-tight text-center">{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Más módulos"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors border-t-2 ${
            !MOBILE_PRIMARY_IDS.includes(activeModule)
              ? 'text-[#38BDF8] border-t-[#38BDF8] bg-[#0A131A]'
              : 'text-[#839BA8] border-t-transparent'
          }`}
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>Más</span>
        </button>
      </nav>
      <OfflineIndicator />

      {/* Exit Confirmation Modal */}
      {exitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Cancelar salida"
            onClick={() => setExitModalOpen(false)}
            className="absolute inset-0 bg-[#020508]/80 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-sm border border-[#192A37] bg-[#070E14] shadow-2xl divide-y divide-[#192A37]">
            <div className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-sm bg-[#EF4444]/10 border border-[#EF4444]/40 flex items-center justify-center shrink-0 mt-0.5">
                <LogOut className="w-4 h-4 text-[#EF4444]" aria-hidden="true" />
              </div>
              <div className="space-y-1 min-w-0">
                <h2 id="exit-modal-title" className="text-sm font-bold text-[#E6EFF4]">
                  ¿Salir de ECG MASTER?
                </h2>
                <p className="text-xs text-[#839BA8] leading-relaxed">
                  Tu progreso y puntuaciones guardadas permanecerán almacenados en este dispositivo.
                </p>
              </div>
            </div>
            <div className="p-3 bg-[#050A0E] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="min-h-[38px] px-4 py-1.5 bg-[#0F1B24] border border-[#192A37] hover:border-[#38BDF8] text-xs font-medium text-[#E6EFF4] rounded-sm transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="min-h-[38px] px-4 py-1.5 bg-[#EF4444] hover:bg-[#DC2626] text-xs font-semibold text-white rounded-sm transition-colors"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
