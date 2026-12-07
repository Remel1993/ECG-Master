import { useEffect } from 'react';
import { AppShell } from './components/layout/AppShell';
import { AcademyView } from './modules/AcademyView';
import { BibliographyView } from './modules/BibliographyView';
import { DashboardView } from './modules/DashboardView';
import { EmergenciesView } from './modules/EmergenciesView';
import { EvaluationsView } from './modules/EvaluationsView';
import { LibraryView } from './modules/LibraryView';
import { ProfileView } from './modules/ProfileView';
import { ProgressView } from './modules/ProgressView';
import { SettingsView } from './modules/SettingsView';
import { SimulatorView } from './modules/SimulatorView';
import { VisualFundamentalsView } from './modules/VisualFundamentalsView';
import { WhiteboardView } from './modules/WhiteboardView';
import { useAppStore } from './store/useAppStore';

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

  return <AppShell>{renderModule()}</AppShell>;
}
