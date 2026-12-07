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
  Layers,
  Library,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Stethoscope,
  User,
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
  group: 'principal' | 'entrenamiento' | 'cuenta';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Inicio', shortLabel: 'Inicio', group: 'principal', icon: Home },
  { id: 'biblioteca', label: 'Biblioteca 500 ECG', shortLabel: 'Biblioteca', group: 'principal', icon: Library },
  { id: 'simulador', label: 'Simulador ECG', shortLabel: 'Simulador', group: 'principal', icon: Activity },
  { id: 'academia', label: 'Modo Aprendizaje', shortLabel: 'Academia', group: 'entrenamiento', icon: BookOpen },
  { id: 'evaluaciones', label: 'Modo Examen', shortLabel: 'Exámenes', group: 'entrenamiento', icon: ClipboardCheck },
  { id: 'emergencias', label: 'Emergencias ACLS', shortLabel: 'Emergencias', group: 'entrenamiento', icon: AlertTriangle },
  { id: 'bibliografia', label: 'Bibliografía Clínica', shortLabel: 'Bibliografía', group: 'entrenamiento', icon: BookMarked },
  { id: 'progreso', label: 'Estadísticas y Progreso', shortLabel: 'Progreso', group: 'cuenta', icon: BarChart3 },
  { id: 'perfil', label: 'Perfil de Usuario', shortLabel: 'Perfil', group: 'cuenta', icon: User },
  { id: 'configuracion', label: 'Configuración', shortLabel: 'Ajustes', group: 'cuenta', icon: Settings },
];

const MOBILE_PRIMARY_IDS: ModuleId[] = ['inicio', 'biblioteca', 'simulador', 'perfil'];

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const activeModule = useAppStore((s) => s.activeModule);
  const simulatorMode = useAppStore((s) => s.simulatorMode);
  const librarySelectedRhythmId = useAppStore((s) => s.librarySelectedRhythmId);
  const librarySelectedMegaCategory = useAppStore((s) => s.librarySelectedMegaCategory);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openTwelveLeadViewer = useAppStore((s) => s.openTwelveLeadViewer);
  const openClinicalCases = useAppStore((s) => s.openClinicalCases);
  const profile = useAppStore((s) => s.persisted.profile);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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

  const handleOpen12Lead = () => {
    openTwelveLeadViewer();
    setMobileMenuOpen(false);
  };

  const handleOpenCases = () => {
    openClinicalCases();
    setMobileMenuOpen(false);
  };

  const renderDesktopGroup = (title: string, group: NavItem['group']) => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div key={group} className="py-1.5">
        {!sidebarCollapsed && (
          <div className="px-4 pb-1 pt-1.5 text-[11px] font-medium text-[#8FA89F]">
            {title}
          </div>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-4'
              } min-h-[40px] py-2 text-[13px] font-medium transition-colors text-left border-y border-transparent ${
                isActive
                  ? 'bg-[#1F322D] text-[#20D69A] border-y-[#263B35]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF] hover:bg-[#192824]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span className="leading-snug">{item.label}</span>}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#101A18] text-[#EAF3EF] flex flex-col lg:flex-row">
      {/* Desktop Adaptable Sidebar */}
      <aside
        aria-label="Navegación principal"
        className={`hidden lg:flex lg:flex-col shrink-0 border-r border-[#263B35] bg-[#13201D] sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-68'
        }`}
      >
        <div
          className={`px-3.5 py-3.5 border-b border-[#263B35] flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-sm bg-[#20D69A]/15 border border-[#20D69A]/45 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-bold tracking-tight text-[#EAF3EF] whitespace-nowrap">
                  ECG PROFESSIONAL
                </div>
                <div className="text-[11px] text-[#8FA89F] whitespace-nowrap">
                  Simulador Clínico
                </div>
              </div>
            )}
          </div>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Contraer barra lateral"
              title="Contraer barra lateral"
              className="p-1.5 text-[#8FA89F] hover:text-[#EAF3EF] hover:bg-[#192824] rounded-sm transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto divide-y divide-[#263B35]/60">
          {renderDesktopGroup('Estación Principal', 'principal')}
          <div className="py-1.5">
            {!sidebarCollapsed && (
              <div className="px-4 pb-1 pt-1.5 text-[11px] font-medium text-[#8FA89F]">
                Accesos Directos
              </div>
            )}
            <button
              type="button"
              onClick={handleOpen12Lead}
              title={sidebarCollapsed ? 'Visor 12 Derivaciones' : undefined}
              aria-label="Visor 12 Derivaciones"
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-4'
              } min-h-[38px] py-2 text-[13px] font-medium text-[#B8F3D9] hover:text-[#20D69A] hover:bg-[#192824] transition-colors text-left`}
            >
              <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span className="leading-snug">Visor 12 Derivaciones</span>}
            </button>
            <button
              type="button"
              onClick={handleOpenCases}
              title={sidebarCollapsed ? 'Casos Clínicos' : undefined}
              aria-label="Casos Clínicos"
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-4'
              } min-h-[38px] py-2 text-[13px] font-medium text-[#B8F3D9] hover:text-[#20D69A] hover:bg-[#192824] transition-colors text-left`}
            >
              <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span className="leading-snug">Casos Clínicos</span>}
            </button>
          </div>
          {renderDesktopGroup('Formación Clínica', 'entrenamiento')}
          {renderDesktopGroup('Usuario y Sistema', 'cuenta')}
        </nav>

        <div className="p-3.5 border-t border-[#263B35] bg-[#0D1614]">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expandir barra lateral"
              title="Expandir barra lateral"
              className="w-full min-h-[36px] flex items-center justify-center text-[#8FA89F] hover:text-[#EAF3EF] hover:bg-[#192824] rounded-sm transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleSelect('perfil')}
                className="w-full text-left p-2 -mx-1 hover:bg-[#192824] rounded-sm transition-colors space-y-0.5"
              >
                <div className="text-xs font-semibold text-[#EAF3EF] leading-snug break-words">
                  {profile.name}
                </div>
                <div className="text-[11px] font-mono-tabular text-[#8FA89F] leading-snug">
                  {profile.learningLevel} · Racha {profile.dailyStreak} d
                </div>
              </button>
              <p className="text-[11px] leading-relaxed text-[#8FA89F]">
                Simulación electrocardiográfica educativa. No es un dispositivo médico certificado.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Compact App Header */}
      <header className="lg:hidden mobile-landscape-header sticky top-0 z-30 min-h-[48px] px-3 py-1.5 flex items-center justify-between gap-2 bg-[#13201D] border-b border-[#263B35]">
        <div className="flex items-center gap-2 min-w-0">
          {activeModule !== 'inicio' && (
            <button
              type="button"
              onClick={() => handleSelect('inicio')}
              aria-label="Volver a inicio"
              className="w-8 h-8 rounded-sm border border-[#263B35] bg-[#192824] text-[#EAF3EF] hover:border-[#20D69A] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <div className="w-6 h-6 rounded-sm bg-[#20D69A]/15 border border-[#20D69A]/45 flex items-center justify-center shrink-0">
            <Activity className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-1.5 min-w-0 flex-wrap">
            <span className="text-xs font-bold tracking-tight text-[#EAF3EF] whitespace-nowrap">
              {activeModule === 'inicio' ? 'ECG PROFESSIONAL' : activeItem.shortLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Cerrar menú de módulos' : 'Abrir menú de módulos'}
            aria-expanded={mobileMenuOpen}
            className="min-h-[36px] px-2.5 py-1.5 border border-[#263B35] bg-[#192824] text-xs font-medium text-[#EAF3EF] flex items-center gap-1.5 whitespace-nowrap rounded-sm transition-colors"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Menú</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Sheet Drawer (All 12 Screens) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#080E0C]/80"
          />
          <div className="relative z-10 bg-[#13201D] border-t border-[#263B35] max-h-[84vh] flex flex-col">
            <div className="min-h-[52px] px-4 py-2.5 flex items-center justify-between border-b border-[#263B35] shrink-0">
              <div>
                <div className="text-xs font-bold text-[#EAF3EF]">ECG PROFESSIONAL</div>
                <div className="text-[11px] text-[#8FA89F]">Todas las pantallas y modos clínicos</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="w-9 h-9 flex items-center justify-center text-[#8FA89F] hover:text-[#EAF3EF] border border-[#263B35] bg-[#192824] rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto divide-y divide-[#263B35]">
              <button
                type="button"
                onClick={handleOpen12Lead}
                className="w-full min-h-[48px] flex items-center justify-between px-4 py-3 text-sm font-medium text-left bg-[#13201D] text-[#B8F3D9] active:bg-[#192824]"
              >
                <span className="flex items-center gap-3">
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Visor ECG 12 Derivaciones</span>
                </span>
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">Directo</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCases}
                className="w-full min-h-[48px] flex items-center justify-between px-4 py-3 text-sm font-medium text-left bg-[#13201D] text-[#B8F3D9] active:bg-[#192824]"
              >
                <span className="flex items-center gap-3">
                  <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Casos Clínicos</span>
                </span>
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">500 ECG</span>
              </button>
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
                        ? 'bg-[#1F322D] text-[#20D69A]'
                        : 'bg-[#13201D] text-[#EAF3EF] active:bg-[#192824]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-mono-tabular text-[#20D69A]">Activo</span>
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
        {/* Desktop Top Ribbon */}
        <div className="hidden lg:flex items-center justify-between gap-6 px-5 h-12 border-b border-[#263B35] bg-[#13201D]">
          <div className="flex items-center gap-3 min-w-0">
            {activeModule !== 'inicio' && (
              <button
                type="button"
                onClick={() => handleSelect('inicio')}
                aria-label="Volver a inicio"
                className="px-2.5 py-1.5 border border-[#263B35] bg-[#192824] hover:border-[#20D69A] text-[#8FA89F] hover:text-[#EAF3EF] text-xs font-medium inline-flex items-center gap-1.5 rounded-sm transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inicio</span>
              </button>
            )}
            <h1 className="text-sm font-semibold text-[#EAF3EF] whitespace-nowrap">
              {activeItem.label}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton />
            {activeModule !== 'simulador' && (
              <button
                type="button"
                onClick={() => handleSelect('simulador')}
                className="px-3.5 py-1.5 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold transition-colors whitespace-nowrap rounded-sm"
              >
                Abrir Simulador
              </button>
            )}
          </div>
        </div>

        <main
          ref={mainRef}
          className="flex-1 min-w-0 p-3 sm:p-4 lg:p-5 max-w-[1440px] w-full mx-auto"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation: Inicio, Biblioteca, Simulador, Perfil + Más */}
      <nav
        aria-label="Navegación principal móvil"
        className="lg:hidden mobile-landscape-nav fixed bottom-0 inset-x-0 z-30 h-15 pb-[env(safe-area-inset-bottom)] bg-[#13201D] border-t border-[#263B35] grid grid-cols-5"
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
              className={`flex flex-col items-center justify-center gap-0.5 font-medium transition-colors border-t-2 ${
                isActive
                  ? 'text-[#20D69A] border-t-[#20D69A] bg-[#192824]'
                  : 'text-[#8FA89F] border-t-transparent active:bg-[#192824]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="mobile-landscape-nav-label text-[11px] leading-tight text-center whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Más módulos"
          className={`flex flex-col items-center justify-center gap-0.5 font-medium transition-colors border-t-2 ${
            !MOBILE_PRIMARY_IDS.includes(activeModule)
              ? 'text-[#B8F3D9] border-t-[#B8F3D9] bg-[#192824]'
              : 'text-[#8FA89F] border-t-transparent active:bg-[#192824]'
          }`}
        >
          <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="mobile-landscape-nav-label text-[11px] leading-tight text-center whitespace-nowrap">
            Más
          </span>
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
            className="absolute inset-0 bg-[#080E0C]/80 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-sm border border-[#263B35] bg-[#192824] shadow-2xl divide-y divide-[#263B35]">
            <div className="p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-[#E34F55]/15 border border-[#E34F55]/45 flex items-center justify-center shrink-0 mt-0.5">
                <LogOut className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h2 id="exit-modal-title" className="text-sm font-bold text-[#EAF3EF]">
                  ¿Salir de ECG PROFESSIONAL?
                </h2>
                <p className="text-xs text-[#8FA89F] leading-relaxed">
                  Tu progreso y puntuaciones guardadas permanecerán almacenados de forma segura en este dispositivo.
                </p>
              </div>
            </div>
            <div className="p-3.5 bg-[#101A18] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="min-h-[40px] px-4 py-2 bg-[#1F322D] border border-[#263B35] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] rounded-sm transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="min-h-[40px] px-4 py-2 bg-[#E34F55] hover:bg-[#CF4147] text-xs font-semibold text-white rounded-sm transition-colors"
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
