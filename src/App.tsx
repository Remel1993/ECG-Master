import { lazy, Suspense, useEffect } from 'react';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './modules/DashboardView';
import { useAppStore } from './store/useAppStore';

const VisualFundamentalsView = lazy(() =>
  import('./modules/VisualFundamentalsView').then((m) => ({ default: m.VisualFundamentalsView }))
);
const AcademyView = lazy(() =>
  import('./modules/AcademyView').then((m) => ({ default: m.AcademyView }))
);
const SimulatorView = lazy(() =>
  import('./modules/SimulatorView').then((m) => ({ default: m.SimulatorView }))
);
const LibraryView = lazy(() =>
  import('./modules/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const WhiteboardView = lazy(() =>
  import('./modules/WhiteboardView').then((m) => ({ default: m.WhiteboardView }))
);
const BibliographyView = lazy(() =>
  import('./modules/BibliographyView').then((m) => ({ default: m.BibliographyView }))
);
const EmergenciesView = lazy(() =>
  import('./modules/EmergenciesView').then((m) => ({ default: m.EmergenciesView }))
);
const EvaluationsView = lazy(() =>
  import('./modules/EvaluationsView').then((m) => ({ default: m.EvaluationsView }))
);
const ProgressView = lazy(() =>
  import('./modules/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const ProfileView = lazy(() =>
  import('./modules/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const SettingsView = lazy(() =>
  import('./modules/SettingsView').then((m) => ({ default: m.SettingsView }))
);

function ModuleLoadingFallback() {
  return (
    <div className="min-h-[240px] border border-[#263B35] bg-[#192824] p-6 flex items-center justify-center">
      <div className="flex items-center gap-2.5 text-xs font-mono-tabular text-[#8FA89F]">
        <span className="w-2 h-2 rounded-full bg-[#20D69A] animate-pulse" aria-hidden="true" />
        <span>Cargando módulo...</span>
      </div>
    </div>
  );
}

export default function App() {
  const activeModule = useAppStore((s) => s.activeModule);
  const initPersistence = useAppStore((s) => s.initPersistence);

  useEffect(() => {
    void initPersistence();
  }, [initPersistence]);

  const renderModule = () => {
    switch (activeModule) {
      case 'inicio':
        return <DashboardView />;
      case 'fundamentos':
        return <VisualFundamentalsView />;
      case 'academia':
        return <AcademyView />;
      case 'simulador':
      case 'laboratorio':
        return <SimulatorView />;
      case 'biblioteca':
        return <LibraryView />;
      case 'pizarra':
        return <WhiteboardView />;
      case 'bibliografia':
        return <BibliographyView />;
      case 'emergencias':
        return <EmergenciesView />;
      case 'evaluaciones':
        return <EvaluationsView />;
      case 'progreso':
        return <ProgressView />;
      case 'perfil':
        return <ProfileView />;
      case 'configuracion':
        return <SettingsView />;
    }
  };

  return (
    <AppShell>
      <Suspense fallback={<ModuleLoadingFallback />}>{renderModule()}</Suspense>
    </AppShell>
  );
}
