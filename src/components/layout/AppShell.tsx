import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Compass,
  Home,
  Library,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { ModuleId } from '../../types/ecg';
import { OfflineIndicator } from '../pwa/OfflineIndicator';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { resetScrollToTop } from '../../utils/scrollUtils';
import { runBackInterceptors, setBrowserBackGuardArmer } from '../../utils/backNavigation';
import { getStreakStatus } from '../../utils/streak';
import { preloadModule } from '../../utils/moduleLoader';
import { StreakFireIcon } from '../ui/StreakFireIcon';
import { ECG_500_CATEGORIES } from '../../data/ecg500/categories';

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

export interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  group: 'principal' | 'entrenamiento' | 'cuenta';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'inicio', label: 'Inicio', shortLabel: 'Inicio', group: 'principal', icon: Home },
  { id: 'simulador', label: 'Simulador ECG', shortLabel: 'Simulador', group: 'principal', icon: Activity },
  { id: 'biblioteca', label: `Biblioteca ${ECG_CATALOG_TOTAL} ECG`, shortLabel: 'Biblioteca', group: 'principal', icon: Library },
  {
    id: 'fundamentos',
    label: 'Fundamentos Visuales',
    shortLabel: 'Fundamentos',
    group: 'principal',
    icon: Compass,
  },
  { id: 'academia', label: 'Academia Guiada', shortLabel: 'Academia', group: 'entrenamiento', icon: BookOpen },
  { id: 'evaluaciones', label: 'Exámenes y Casos', shortLabel: 'Exámenes', group: 'entrenamiento', icon: ClipboardCheck },
  { id: 'emergencias', label: 'Emergencias ACLS', shortLabel: 'Emergencias', group: 'entrenamiento', icon: AlertTriangle },
  { id: 'pizarra', label: 'Pizarra Clínica', shortLabel: 'Pizarra', group: 'entrenamiento', icon: PenTool },
  { id: 'bibliografia', label: 'Bibliografía', shortLabel: 'Bibliografía', group: 'entrenamiento', icon: BookMarked },
  { id: 'progreso', label: 'Estadísticas y Progreso', shortLabel: 'Progreso', group: 'cuenta', icon: BarChart3 },
  { id: 'perfil', label: 'Perfil de Usuario', shortLabel: 'Perfil', group: 'cuenta', icon: User },
  { id: 'configuracion', label: 'Configuración', shortLabel: 'Ajustes', group: 'cuenta', icon: Settings },
];

interface ModuleAccentStyle {
  iconText: string;
  activeNav: string;
  activeIconBox: string;
  bottomActive: string;
  headerBadge: string;
}

const MODULE_ACCENTS: Record<ModuleId, ModuleAccentStyle> = {
  inicio: {
    iconText: 'text-[#38BDF8]',
    activeNav: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    activeIconBox: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
    bottomActive: 'text-[#38BDF8] border-t-[#38BDF8] bg-[#131E33]',
    headerBadge: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
  },
  simulador: {
    iconText: 'text-[#20D69A]',
    activeNav: 'bg-[#20D69A]/15 text-[#20D69A] border-[#20D69A]/40',
    activeIconBox: 'bg-[#20D69A]/15 border-[#20D69A]/35 text-[#20D69A]',
    bottomActive: 'text-[#20D69A] border-t-[#20D69A] bg-[#131E33]',
    headerBadge: 'bg-[#20D69A]/15 border-[#20D69A]/35 text-[#20D69A]',
  },
  biblioteca: {
    iconText: 'text-[#38BDF8]',
    activeNav: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    activeIconBox: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
    bottomActive: 'text-[#38BDF8] border-t-[#38BDF8] bg-[#131E33]',
    headerBadge: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
  },
  fundamentos: {
    iconText: 'text-[#2DD4BF]',
    activeNav: 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/45',
    activeIconBox: 'bg-[#2DD4BF]/15 border-[#2DD4BF]/35 text-[#2DD4BF]',
    bottomActive: 'text-[#2DD4BF] border-t-[#2DD4BF] bg-[#131E33]',
    headerBadge: 'bg-[#2DD4BF]/15 border-[#2DD4BF]/35 text-[#2DD4BF]',
  },
  academia: {
    iconText: 'text-[#E5B85C]',
    activeNav: 'bg-[#E5B85C]/15 text-[#E5B85C] border-[#E5B85C]/40',
    activeIconBox: 'bg-[#E5B85C]/15 border-[#E5B85C]/35 text-[#E5B85C]',
    bottomActive: 'text-[#E5B85C] border-t-[#E5B85C] bg-[#131E33]',
    headerBadge: 'bg-[#E5B85C]/15 border-[#E5B85C]/35 text-[#E5B85C]',
  },
  evaluaciones: {
    iconText: 'text-[#818CF8]',
    activeNav: 'bg-[#818CF8]/15 text-[#818CF8] border-[#818CF8]/45',
    activeIconBox: 'bg-[#818CF8]/15 border-[#818CF8]/35 text-[#818CF8]',
    bottomActive: 'text-[#818CF8] border-t-[#818CF8] bg-[#131E33]',
    headerBadge: 'bg-[#818CF8]/15 border-[#818CF8]/35 text-[#818CF8]',
  },
  emergencias: {
    iconText: 'text-[#E34F55]',
    activeNav: 'bg-[#E34F55]/15 text-[#E34F55] border-[#E34F55]/45',
    activeIconBox: 'bg-[#E34F55]/15 border-[#E34F55]/40 text-[#E34F55]',
    bottomActive: 'text-[#E34F55] border-t-[#E34F55] bg-[#131E33]',
    headerBadge: 'bg-[#E34F55]/15 border-[#E34F55]/40 text-[#E34F55]',
  },
  pizarra: {
    iconText: 'text-[#2DD4BF]',
    activeNav: 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/45',
    activeIconBox: 'bg-[#2DD4BF]/15 border-[#2DD4BF]/35 text-[#2DD4BF]',
    bottomActive: 'text-[#2DD4BF] border-t-[#2DD4BF] bg-[#131E33]',
    headerBadge: 'bg-[#2DD4BF]/15 border-[#2DD4BF]/35 text-[#2DD4BF]',
  },
  bibliografia: {
    iconText: 'text-[#E5B85C]',
    activeNav: 'bg-[#E5B85C]/15 text-[#E5B85C] border-[#E5B85C]/40',
    activeIconBox: 'bg-[#E5B85C]/15 border-[#E5B85C]/35 text-[#E5B85C]',
    bottomActive: 'text-[#E5B85C] border-t-[#E5B85C] bg-[#131E33]',
    headerBadge: 'bg-[#E5B85C]/15 border-[#E5B85C]/35 text-[#E5B85C]',
  },
  progreso: {
    iconText: 'text-[#818CF8]',
    activeNav: 'bg-[#818CF8]/15 text-[#818CF8] border-[#818CF8]/45',
    activeIconBox: 'bg-[#818CF8]/15 border-[#818CF8]/35 text-[#818CF8]',
    bottomActive: 'text-[#818CF8] border-t-[#818CF8] bg-[#131E33]',
    headerBadge: 'bg-[#818CF8]/15 border-[#818CF8]/35 text-[#818CF8]',
  },
  perfil: {
    iconText: 'text-[#38BDF8]',
    activeNav: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    activeIconBox: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
    bottomActive: 'text-[#38BDF8] border-t-[#38BDF8] bg-[#131E33]',
    headerBadge: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
  },
  configuracion: {
    iconText: 'text-[#BAE6FD]',
    activeNav: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    activeIconBox: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
    bottomActive: 'text-[#38BDF8] border-t-[#38BDF8] bg-[#131E33]',
    headerBadge: 'bg-[#38BDF8]/15 border-[#38BDF8]/35 text-[#38BDF8]',
  },
};

const MOBILE_PRIMARY_IDS: ModuleId[] = ['inicio', 'biblioteca', 'simulador', 'perfil'];
const APP_LOGO_SRC = `${import.meta.env.BASE_URL}icon.svg`;

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const activeModule = useAppStore((s) => s.activeModule);
  const navigationHistory = useAppStore((s) => s.navigationHistory);
  const navTransitionToken = useAppStore((s) => s.navTransitionToken);
  const viewMode = useAppStore((s) => s.monitorSettings.viewMode);
  const librarySelectedRhythmId = useAppStore((s) => s.librarySelectedRhythmId);
  const librarySelectedMegaCategory = useAppStore((s) => s.librarySelectedMegaCategory);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const goBack = useAppStore((s) => s.goBack);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);
  const profile = useAppStore((s) => s.persisted.profile);
  const uiTheme = useAppStore((s) => s.persisted.settings.uiTheme ?? 'dark');

  const toggleUiTheme = () => {
    const next = uiTheme === 'light' ? 'dark' : 'light';
    void updateAppSettings({ uiTheme: next });
  };

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    const isLight = uiTheme === 'light';
    const root = document.documentElement;
    root.classList.toggle('theme-light', isLight);
    root.style.removeProperty('background-color');
    root.style.removeProperty('color-scheme');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isLight ? '#D8E4F2' : '#0E1624');
    }
  }, [uiTheme]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const activeModuleRef = useRef<ModuleId>(activeModule);
  const mobileMenuOpenRef = useRef(mobileMenuOpen);
  const exitModalOpenRef = useRef(exitModalOpen);
  const allowExitRef = useRef(false);
  const guardArmedWithGestureRef = useRef(false);
  const lastBackAtRef = useRef(0);

  activeModuleRef.current = activeModule;
  mobileMenuOpenRef.current = mobileMenuOpen;
  exitModalOpenRef.current = exitModalOpen;

  const armHistoryGuard = useCallback((forceNewEntry = false) => {
    if (typeof window === 'undefined' || allowExitRef.current) return;
    try {
      const st = window.history.state as { ecgProGuard?: boolean; seq?: number } | null;
      if (forceNewEntry || !st?.ecgProGuard) {
        const nextSeq = (st?.seq ?? 0) + 1;
        window.history.pushState(
          { ecgProGuard: true, seq: nextSeq, module: activeModuleRef.current },
          '',
          `#${activeModuleRef.current}`
        );
      }
    } catch {
      // ignore restricted history environments
    }
  }, []);

  const handleBackAction = useCallback((fromSystemEvent = false) => {
    const now = Date.now();
    if (fromSystemEvent && now - lastBackAtRef.current < 160) {
      return;
    }
    lastBackAtRef.current = now;

    if (exitModalOpenRef.current) {
      setExitModalOpen(false);
      return;
    }
    if (mobileMenuOpenRef.current) {
      setMobileMenuOpen(false);
      return;
    }
    if (runBackInterceptors()) {
      return;
    }
    const navigatedBack = goBack();
    if (navigatedBack) {
      resetScrollToTop([mainRef.current]);
      return;
    }
    setExitModalOpen(true);
  }, [goBack]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {
      // ignore
    }

    setBrowserBackGuardArmer(() => {
      guardArmedWithGestureRef.current = true;
      armHistoryGuard(true);
    });

    try {
      const currentState = window.history.state as { ecgProRoot?: boolean; ecgProGuard?: boolean } | null;
      if (!currentState?.ecgProGuard) {
        window.history.replaceState({ ecgProRoot: true, seq: 0 }, '', '#inicio');
        window.history.pushState({ ecgProGuard: true, seq: 1, module: activeModuleRef.current }, '', `#${activeModuleRef.current}`);
      }
    } catch {
      // ignore restricted history environments
    }

    const onFirstUserGesture = () => {
      if (allowExitRef.current) return;
      if (!guardArmedWithGestureRef.current) {
        guardArmedWithGestureRef.current = true;
        armHistoryGuard(true);
      }
    };

    const onPopState = () => {
      if (allowExitRef.current) return;
      guardArmedWithGestureRef.current = false;
      handleBackAction(true);
      armHistoryGuard(true);
    };

    const onDocumentBackButton = (event: Event) => {
      event.preventDefault();
      handleBackAction(true);
    };

    window.addEventListener('pointerdown', onFirstUserGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onFirstUserGesture, { passive: true, capture: true });
    window.addEventListener('popstate', onPopState);
    document.addEventListener('backbutton', onDocumentBackButton, false);

    type CapacitorAppPlugin = {
      addListener?: (
        eventName: 'backButton',
        listenerFunc: (data?: { canGoBack?: boolean }) => void
      ) => Promise<{ remove: () => Promise<void> | void }> | { remove: () => Promise<void> | void };
      exitApp?: () => Promise<void> | void;
    };
    type CapacitorGlobal = {
      Plugins?: { App?: CapacitorAppPlugin };
      isNativePlatform?: () => boolean;
      registerPlugin?: (name: string) => CapacitorAppPlugin;
    };

    let removeCapListener: (() => void) | null = null;
    let capAttached = false;

    const attachCapacitorBackListener = () => {
      if (capAttached) return;
      const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
      if (!cap) return;
      const capApp = cap.Plugins?.App ?? (cap.isNativePlatform?.() ? cap.registerPlugin?.('App') : undefined);
      if (!capApp?.addListener) return;

      capAttached = true;
      const handleOrPromise = capApp.addListener('backButton', () => {
        handleBackAction(true);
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
    };

    attachCapacitorBackListener();
    document.addEventListener('deviceready', attachCapacitorBackListener, false);
    const capRetryTimer = window.setTimeout(attachCapacitorBackListener, 350);

    return () => {
      setBrowserBackGuardArmer(null);
      window.removeEventListener('pointerdown', onFirstUserGesture, true);
      window.removeEventListener('keydown', onFirstUserGesture, true);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('backbutton', onDocumentBackButton, false);
      document.removeEventListener('deviceready', attachCapacitorBackListener, false);
      window.clearTimeout(capRetryTimer);
      removeCapListener?.();
    };
  }, [armHistoryGuard, handleBackAction]);

  const prevHistoryLenRef = useRef(navigationHistory.length);

  useEffect(() => {
    if (typeof window === 'undefined' || allowExitRef.current) return;
    const grew = navigationHistory.length > prevHistoryLenRef.current;
    prevHistoryLenRef.current = navigationHistory.length;
    if (grew || (activeModule !== 'inicio' && !guardArmedWithGestureRef.current)) {
      guardArmedWithGestureRef.current = true;
      armHistoryGuard(true);
    }
  }, [activeModule, navigationHistory.length, armHistoryGuard]);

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

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!mobileMenuOpen && !exitModalOpen) return;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const lockedModule = activeModuleRef.current;
    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overscrollBehavior = 'none';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      if (activeModuleRef.current === lockedModule) {
        window.scrollTo(0, scrollY);
      } else {
        window.scrollTo(0, 0);
      }
    };
  }, [mobileMenuOpen, exitModalOpen]);

  const handleConfirmExit = () => {
    setExitModalOpen(false);
    const cap = (
      window as unknown as {
        Capacitor?: {
          Plugins?: { App?: { exitApp?: () => Promise<void> | void } };
          isNativePlatform?: () => boolean;
          registerPlugin?: (name: string) => { exitApp?: () => Promise<void> | void };
        };
      }
    ).Capacitor;
    const capApp = cap?.Plugins?.App ?? (cap?.isNativePlatform?.() ? cap?.registerPlugin?.('App') : undefined);

    if (capApp?.exitApp) {
      void capApp.exitApp();
      return;
    }

    allowExitRef.current = true;
    window.close();
    const depth = Math.max(2, window.history.length);
    window.history.go(-depth);

    window.setTimeout(() => {
      allowExitRef.current = false;
      guardArmedWithGestureRef.current = false;
      armHistoryGuard(true);
    }, 700);
  };

  useLayoutEffect(() => {
    resetScrollToTop([mainRef.current]);
  }, [
    activeModule,
    navTransitionToken,
    viewMode,
    librarySelectedRhythmId,
    librarySelectedMegaCategory,
  ]);

  const activeItem = NAV_ITEMS.find((i) => i.id === activeModule) ?? NAV_ITEMS[0];
  const canGoBack = navigationHistory.length > 0 || activeModule !== 'inicio';
  const previousEntry =
    navigationHistory.length > 0 ? navigationHistory[navigationHistory.length - 1] : null;
  const backTargetLabel = (() => {
    if (!previousEntry) return 'Inicio';
    if (previousEntry.module === 'simulador' && activeModule === 'simulador') {
      if (previousEntry.viewMode === 'twelve') return '12 Deriv.';
      if (previousEntry.viewMode === 'extended') return 'V3R–V9';
      if (previousEntry.viewMode === 'six') return '6 Deriv.';
      return 'Simulador';
    }
    return NAV_ITEMS.find((i) => i.id === previousEntry.module)?.shortLabel ?? 'Atrás';
  })();

  const handleSelect = (id: ModuleId) => {
    preloadModule(id);
    setActiveModule(id);
    setMobileMenuOpen(false);
    resetScrollToTop([mainRef.current]);
  };

  const handleIntentPrefetch = (id: ModuleId) => {
    preloadModule(id);
  };

  const handleMenuIntentPrefetch = () => {
    preloadModule('fundamentos');
    preloadModule('academia');
    preloadModule('evaluaciones');
    preloadModule('emergencias');
    preloadModule('pizarra');
  };

  const renderDesktopGroup = (title: string, group: NavItem['group']) => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div key={group} className="px-2 py-2.5 space-y-0.5">
        {!sidebarCollapsed && (
          <div className="px-2.5 pb-1 text-[11px] font-medium text-[#889DBB]">
            {title}
          </div>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const accent = MODULE_ACCENTS[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => handleIntentPrefetch(item.id)}
              onMouseEnter={() => handleIntentPrefetch(item.id)}
              onFocus={() => handleIntentPrefetch(item.id)}
              onClick={() => handleSelect(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
              } min-h-[38px] py-1.5 text-[13px] font-medium transition-colors text-left rounded-md border touch-manipulation ${
                isActive
                  ? accent.activeNav
                  : 'text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33] border-transparent'
              }`}
            >
              <span
                className={`w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors ${
                  isActive ? `${accent.activeIconBox} border` : `${accent.iconText} opacity-85`
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              {!sidebarCollapsed && <span className="leading-snug">{item.label}</span>}
            </button>
          );
        })}
      </div>
    );
  };

  const renderMobileGroup = (title: string, group: NavItem['group']) => {
    const items = NAV_ITEMS.filter((item) => item.group === group);
    return (
      <div key={group} className="py-1">
        <div className="px-4 py-1.5 text-[11px] font-medium text-[#889DBB] bg-[#0B1220]">
          {title}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const accent = MODULE_ACCENTS[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={() => handleIntentPrefetch(item.id)}
              onTouchStart={() => handleIntentPrefetch(item.id)}
              onClick={() => handleSelect(item.id)}
              className={`w-full min-h-[46px] flex items-center justify-between px-4 py-2.5 text-sm font-medium text-left transition-colors touch-manipulation ${
                isActive
                  ? 'bg-[#1B2942] text-[#EDF4FC]'
                  : 'bg-[#0F172A] text-[#EDF4FC] active:bg-[#131E33]'
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 border ${
                    isActive
                      ? accent.activeIconBox
                      : `bg-[#131E33] border-[#24344D] ${accent.iconText}`
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>{item.label}</span>
              </span>
              {isActive && (
                <span className={`text-[11px] font-mono-tabular font-semibold ${accent.iconText}`}>
                  Activo
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] max-w-full overflow-x-clip bg-[#0B1220] text-[#EDF4FC] flex flex-col lg:flex-row">
      {/* Desktop Adaptable Sidebar */}
      <aside
        aria-label="Navegación principal"
        className={`hidden lg:flex lg:flex-col shrink-0 border-r border-[#24344D] bg-[#0F172A] sticky top-0 h-[100dvh] transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
        }`}
      >
        <div
          className={`px-3.5 py-3.5 border-b border-[#24344D] flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect('inicio')}
            aria-label="Ir a inicio — ECG PROFESSIONAL"
            className="flex items-center gap-2.5 min-w-0 text-left rounded-md focus-visible:outline-2"
          >
            <img
              src={APP_LOGO_SRC}
              alt="Logo ECG PROFESSIONAL"
              className="w-8 h-8 rounded-md border border-[#38BDF8]/40 shrink-0 object-cover"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-bold tracking-tight text-[#EDF4FC] whitespace-nowrap">
                  ECG PROFESSIONAL
                </div>
                <div className="text-[11px] text-[#889DBB] whitespace-nowrap">
                  Simulador Clínico
                </div>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Contraer barra lateral"
              title="Contraer barra lateral"
              className="p-1.5 text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33] rounded-md transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto divide-y divide-[#24344D]/60">
          {renderDesktopGroup('Estación Clínica', 'principal')}
          {renderDesktopGroup('Formación Clínica', 'entrenamiento')}
          {renderDesktopGroup('Usuario y Sistema', 'cuenta')}
        </nav>

        <div className="p-3 border-t border-[#24344D] bg-[#080E1A]">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expandir barra lateral"
              title="Expandir barra lateral"
              className="w-full min-h-[36px] flex items-center justify-center text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33] rounded-md transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onPointerDown={() => handleIntentPrefetch('perfil')}
                onMouseEnter={() => handleIntentPrefetch('perfil')}
                onClick={() => handleSelect('perfil')}
                className="w-full text-left px-2 py-1.5 hover:bg-[#131E33] rounded-md transition-colors space-y-0.5 touch-manipulation"
              >
                <div className="text-xs font-semibold text-[#EDF4FC] leading-snug break-words">
                  {profile.name}
                </div>
                <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug flex items-center gap-1 flex-wrap">
                  <span>{profile.learningLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <StreakFireIcon active={getStreakStatus(profile).isActive} className="w-3.5 h-3.5" />
                    <span>Racha {getStreakStatus(profile).days} d</span>
                  </span>
                </div>
              </button>
              <p className="px-2 text-[10px] leading-relaxed text-[#647A99]">
                Simulación educativa ECG. No es dispositivo médico certificado.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Compact App Header */}
      <header className="lg:hidden sticky top-0 z-30 min-h-[48px] [@media(max-height:500px)]:min-h-[42px] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:px-3 py-1.5 [@media(max-height:500px)]:py-1 flex items-center justify-between gap-1.5 sm:gap-2 bg-[#0F172A] border-b border-[#24344D] pt-[max(0.375rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => handleSelect('inicio')}
            aria-label="Ir a inicio — ECG PROFESSIONAL"
            title="ECG PROFESSIONAL"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-md overflow-hidden border border-[#38BDF8]/45 shrink-0 flex items-center justify-center bg-[#0B1220]"
          >
            <img
              src={APP_LOGO_SRC}
              alt="Logo ECG PROFESSIONAL"
              className="w-full h-full object-cover"
            />
          </button>
          {canGoBack && (
            <button
              type="button"
              onClick={() => handleBackAction(false)}
              aria-label={`Volver a ${backTargetLabel}`}
              title={`Volver a ${backTargetLabel}`}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-md border border-[#24344D] bg-[#131E33] text-[#EDF4FC] hover:border-[#38BDF8] flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </button>
          )}
          <span className="text-[11px] sm:text-xs font-bold tracking-tight text-[#EDF4FC] leading-tight min-w-0 break-words">
            {activeModule === 'inicio' ? 'ECG PROFESSIONAL' : activeItem.shortLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={toggleUiTheme}
            aria-label={uiTheme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo luz'}
            title={uiTheme === 'light' ? 'Modo oscuro' : 'Modo luz'}
            className="w-8 h-8 sm:w-9 sm:h-9 border border-[#24344D] bg-[#131E33] text-[#EDF4FC] hover:border-[#38BDF8] flex items-center justify-center rounded-md transition-colors shrink-0"
          >
            {uiTheme === 'light' ? (
              <Moon className="w-4 h-4 text-[#075985]" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onPointerDown={handleMenuIntentPrefetch}
            onTouchStart={handleMenuIntentPrefetch}
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Cerrar menú de módulos' : 'Abrir menú de módulos'}
            aria-expanded={mobileMenuOpen}
            className="min-h-[32px] sm:min-h-[36px] px-2 sm:px-2.5 py-1 border border-[#24344D] bg-[#131E33] text-[11px] sm:text-xs font-medium text-[#EDF4FC] flex items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-md transition-colors shrink-0 touch-manipulation"
          >
            {mobileMenuOpen ? <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            <span>Menú</span>
          </button>
        </div>
      </header>

      {/* Mobile Bottom Sheet Drawer (Grouped, Zero Duplication) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end overscroll-none pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#060B14]/80 touch-none"
          />
          <div className="relative z-10 bg-[#0F172A] border-t border-[#24344D] max-h-[min(86dvh,calc(100dvh-1rem))] flex flex-col rounded-t-xl overflow-hidden overscroll-contain pb-[env(safe-area-inset-bottom)]">
            <div className="min-h-[52px] px-4 py-2.5 flex items-center justify-between border-b border-[#24344D] shrink-0 touch-none">
              <div className="flex items-center gap-2.5">
                <img
                  src={APP_LOGO_SRC}
                  alt="Logo ECG PROFESSIONAL"
                  className="w-8 h-8 rounded-md border border-[#38BDF8]/40 shrink-0 object-cover"
                />
                <div>
                  <div className="text-xs font-bold text-[#EDF4FC]">ECG PROFESSIONAL</div>
                  <div className="text-[11px] text-[#889DBB]">Módulos clínicos y estudio</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Cerrar menú"
                className="w-9 h-9 flex items-center justify-center text-[#889DBB] hover:text-[#EDF4FC] border border-[#24344D] bg-[#131E33] rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto overscroll-contain touch-pan-y divide-y divide-[#24344D]">
              {renderMobileGroup('Estación Clínica', 'principal')}
              {renderMobileGroup('Formación Clínica', 'entrenamiento')}
              {renderMobileGroup('Usuario y Sistema', 'cuenta')}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-[calc(4.75rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:pb-[calc(3.25rem+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Desktop Top Ribbon */}
        <div className="hidden lg:flex items-center justify-between gap-6 px-5 min-h-[50px] py-1.5 border-b border-[#24344D] bg-[#0F172A]">
          <div className="flex items-center gap-2.5 min-w-0">
            {canGoBack && (
              <button
                type="button"
                onClick={() => handleBackAction(false)}
                aria-label={`Volver a ${backTargetLabel}`}
                className="px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#889DBB] hover:text-[#EDF4FC] text-xs font-medium inline-flex items-center gap-1.5 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{backTargetLabel}</span>
              </button>
            )}
            {(() => {
              const ActiveIcon = activeItem.icon;
              const accent = MODULE_ACCENTS[activeItem.id];
              return (
                <span
                  className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 ${accent.headerBadge}`}
                >
                  <ActiveIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              );
            })()}
            <h1 className="text-sm font-semibold text-[#EDF4FC] leading-snug">
              {activeItem.label}
            </h1>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={toggleUiTheme}
              aria-label={uiTheme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo luz'}
              className="px-2.5 py-1.5 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#EDF4FC] text-xs font-medium inline-flex items-center gap-1.5 rounded-md transition-colors whitespace-nowrap"
            >
              {uiTheme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Oscuro</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E5B85C]" aria-hidden="true" />
                  <span>Luz</span>
                </>
              )}
            </button>
            {activeModule !== 'simulador' && (
              <button
                type="button"
                onPointerDown={() => handleIntentPrefetch('simulador')}
                onMouseEnter={() => handleIntentPrefetch('simulador')}
                onClick={() => handleSelect('simulador')}
                className="px-3.5 py-1.5 bg-[#20D69A] text-[#061221] hover:bg-[#34E5AA] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap rounded-md shadow-sm touch-manipulation"
              >
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir Simulador</span>
              </button>
            )}
          </div>
        </div>

        <main
          ref={mainRef}
          className="flex-1 min-w-0 overflow-x-clip pl-[max(0.25rem,env(safe-area-inset-left))] pr-[max(0.25rem,env(safe-area-inset-right))] sm:pl-[max(0.75rem,env(safe-area-inset-left))] sm:pr-[max(0.75rem,env(safe-area-inset-right))] py-2 sm:py-3 lg:px-4 lg:py-3 w-full"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegación principal móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-[58px] [@media(max-height:500px)]:min-h-[42px] pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] bg-[#0F172A] border-t border-[#24344D] grid grid-cols-5"
      >
        {MOBILE_PRIMARY_IDS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const isActive = activeModule === id;
          const accent = MODULE_ACCENTS[id];
          return (
            <button
              key={id}
              type="button"
              onPointerDown={() => handleIntentPrefetch(id)}
              onTouchStart={() => handleIntentPrefetch(id)}
              onClick={() => handleSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-w-0 px-0.5 py-1 [@media(max-height:500px)]:py-0.5 flex flex-col [@media(max-height:500px)]:flex-row items-center justify-center gap-0.5 [@media(max-height:500px)]:gap-1 font-medium transition-colors border-t-2 touch-manipulation ${
                isActive
                  ? accent.bottomActive
                  : 'text-[#889DBB] border-t-transparent active:bg-[#131E33]'
              }`}
            >
              <Icon
                className={`w-4 h-4 [@media(max-height:500px)]:w-3.5 [@media(max-height:500px)]:h-3.5 shrink-0 ${
                  isActive ? '' : accent.iconText
                }`}
                aria-hidden="true"
              />
              <span className="text-[10px] sm:text-[11px] leading-tight text-center max-w-full break-words">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onPointerDown={handleMenuIntentPrefetch}
          onTouchStart={handleMenuIntentPrefetch}
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Más módulos"
          className={`min-w-0 px-0.5 py-1 [@media(max-height:500px)]:py-0.5 flex flex-col [@media(max-height:500px)]:flex-row items-center justify-center gap-0.5 [@media(max-height:500px)]:gap-1 font-medium transition-colors border-t-2 touch-manipulation ${
            !MOBILE_PRIMARY_IDS.includes(activeModule)
              ? MODULE_ACCENTS[activeModule].bottomActive
              : 'text-[#889DBB] border-t-transparent active:bg-[#131E33]'
          }`}
        >
          <Menu className="w-4 h-4 [@media(max-height:500px)]:w-3.5 [@media(max-height:500px)]:h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-[10px] sm:text-[11px] leading-tight text-center max-w-full break-words">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] overflow-y-auto"
        >
          <button
            type="button"
            aria-label="Cancelar salida"
            onClick={() => setExitModalOpen(false)}
            className="absolute inset-0 bg-[#060B14]/80 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-sm max-h-[calc(100dvh-1.5rem)] rounded-lg border border-[#24344D] bg-[#131E33] shadow-2xl divide-y divide-[#24344D] overflow-y-auto">
            <div className="p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-md bg-[#E34F55]/15 border border-[#E34F55]/45 flex items-center justify-center shrink-0 mt-0.5">
                <LogOut className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h2 id="exit-modal-title" className="text-sm font-bold text-[#EDF4FC]">
                  ¿Salir de ECG PROFESSIONAL?
                </h2>
                <p className="text-xs text-[#889DBB] leading-relaxed">
                  Tu progreso y puntuaciones guardadas permanecerán almacenados de forma segura en este dispositivo.
                </p>
              </div>
            </div>
            <div className="p-3.5 bg-[#0B1220] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="min-h-[40px] px-4 py-2 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-xs font-medium text-[#EDF4FC] rounded-md transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="min-h-[40px] px-4 py-2 bg-[#E34F55] hover:bg-[#CF4147] text-xs font-semibold text-white rounded-md transition-colors"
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
