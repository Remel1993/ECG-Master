import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  GitCompare,
  Layers,
  Library,
  Settings,
  Stethoscope,
  User,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ACADEMY_LESSONS } from '../data/academy';
import { BIBLIOGRAPHY_ATLAS_PLATES, BIBLIOGRAPHY_SOURCES, MEGA_CATEGORY_META } from '../data/bibliography';
import { EMERGENCY_SCENARIOS } from '../data/emergencies';
import { ECG_500_CATEGORIES } from '../data/ecg500/categories';
import { EXAM_MODE_INFO } from '../data/evaluations';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { ModuleId } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';

interface ModuleIndexCard {
  key: string;
  id: ModuleId;
  action?: 'twelve' | 'cases';
  code: string;
  title: string;
  metric: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

export const DashboardView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const persisted = useAppStore((s) => s.persisted);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const setSimulatorMode = useAppStore((s) => s.setSimulatorMode);
  const openTwelveLeadViewer = useAppStore((s) => s.openTwelveLeadViewer);
  const openClinicalCases = useAppStore((s) => s.openClinicalCases);
  const openMegaCategoryInLibrary = useAppStore((s) => s.openMegaCategoryInLibrary);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const openAcademyLesson = useAppStore((s) => s.openAcademyLesson);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const completeDailyChallenge = useAppStore((s) => s.completeDailyChallenge);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);

  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);

  const dailyRhythm = useMemo(() => {
    const now = new Date();
    const dayIdx = Math.floor(now.getTime() / 86400000);
    return RHYTHM_CATALOG[dayIdx % RHYTHM_CATALOG.length];
  }, []);

  const [challengeAnswer, setChallengeAnswer] = useState<number | null>(null);
  const todayStr = new Date().toISOString().slice(0, 10);
  const dailyDoneToday =
    persisted.profile.lastDailyChallengeDate === todayStr &&
    persisted.profile.dailyChallengeCompleted;

  const nextLesson = useMemo(
    () =>
      ACADEMY_LESSONS.find((l) => !persisted.completedLessons.includes(l.id)) ??
      ACADEMY_LESSONS[0],
    [persisted.completedLessons]
  );

  const megaCategoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of RHYTHM_CATALOG) {
      if (r.megaCategory) {
        map.set(r.megaCategory, (map.get(r.megaCategory) ?? 0) + 1);
      }
    }
    return map;
  }, []);

  const moduleDirectory: ModuleIndexCard[] = useMemo(
    () => [
      {
        key: 'fundamentos',
        id: 'fundamentos',
        code: '01',
        title: 'Fundamentos Visuales ECG',
        metric: '20 atlas · 5 niveles',
        description: 'Anatomía, potencial de acción, vectores, trazado, coronarias, hipertrofias y artefactos.',
        icon: Compass,
        accentClass: 'text-[#20D69A]',
      },
      {
        key: 'biblioteca',
        id: 'biblioteca',
        code: '02',
        title: `Biblioteca ${ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0)} ECG`,
        metric: `${ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0)} ECG + ${RHYTHM_CATALOG.length} base`,
        description: 'Archivo con buscador y filtros avanzados, evolución temporal y citas.',
        icon: Library,
        accentClass: 'text-[#20D69A]',
      },
      {
        key: 'visor12',
        id: 'simulador',
        action: 'twelve',
        code: '02',
        title: 'Visor 12 Derivaciones',
        metric: 'Formato estándar 12D',
        description: 'Inspección simultánea de las 12 derivaciones con cuadrícula clínica.',
        icon: Layers,
        accentClass: 'text-[#B8F3D9]',
      },
      {
        key: 'simulador',
        id: 'simulador',
        code: '03',
        title: 'Simulador en Tiempo Real',
        metric: 'Monitor y calibradores',
        description: 'Barrido dinámico, velocidad, ganancia, zoom y modo papel ECG.',
        icon: Activity,
        accentClass: 'text-[#20D69A]',
      },
      {
        key: 'laboratorio',
        id: 'laboratorio',
        code: '04',
        title: 'Laboratorio A/B',
        metric: 'Comparación dual',
        description: 'Ajusta FC, PR, QRS, ST y QT comparando dos trazados en paralelo.',
        icon: GitCompare,
        accentClass: 'text-[#B8F3D9]',
      },
      {
        key: 'academia',
        id: 'academia',
        code: '05',
        title: 'Modo Aprendizaje',
        metric: `${ACADEMY_LESSONS.length} lecciones`,
        description: 'Ruta guiada en 5 niveles desde ondas básicas hasta síndromes.',
        icon: BookOpen,
        accentClass: 'text-[#B8F3D9]',
      },
      {
        key: 'evaluaciones',
        id: 'evaluaciones',
        code: '06',
        title: 'Modo Examen',
        metric: `${EXAM_MODE_INFO.length + 6} modalidades`,
        description: 'Exámenes con puntuación guardada, contrarreloj y cálculo de FC.',
        icon: ClipboardCheck,
        accentClass: 'text-[#E5B85C]',
      },
      {
        key: 'casos',
        id: 'evaluaciones',
        action: 'cases',
        code: '07',
        title: 'Casos Clínicos',
        metric: 'Correlación ECG',
        description: 'Viñetas clínicas realistas con trazado ciego y análisis paso a paso.',
        icon: Stethoscope,
        accentClass: 'text-[#20D69A]',
      },
      {
        key: 'emergencias',
        id: 'emergencias',
        code: '08',
        title: 'Emergencias ACLS',
        metric: `${EMERGENCY_SCENARIOS.length} escenarios`,
        description: 'Toma de decisiones con desfibrilador, marcapasos y monitor vivo.',
        icon: AlertTriangle,
        accentClass: 'text-[#E34F55]',
      },
      {
        key: 'progreso',
        id: 'progreso',
        code: '09',
        title: 'Estadísticas y Progreso',
        metric: `${analytics.overallProgressPercent}% global`,
        description: 'Precisión histórica, errores recurrentes y mejores marcas guardadas.',
        icon: BarChart3,
        accentClass: 'text-[#20D69A]',
      },
      {
        key: 'bibliografia',
        id: 'bibliografia',
        code: '10',
        title: 'Bibliografía Clínica',
        metric: `${BIBLIOGRAPHY_SOURCES.length} fuentes · ${BIBLIOGRAPHY_ATLAS_PLATES.length} láminas`,
        description: 'Tratados, guías clínicas, atlas visual HD, reglas y carga de PDF.',
        icon: BookMarked,
        accentClass: 'text-[#B8F3D9]',
      },
      {
        key: 'perfil',
        id: 'perfil',
        code: '11',
        title: 'Perfil de Usuario',
        metric: `Nivel ${persisted.profile.learningLevel}`,
        description: 'Identidad clínica, nivel objetivo, racha y marcas personales.',
        icon: User,
        accentClass: 'text-[#B8F3D9]',
      },
      {
        key: 'configuracion',
        id: 'configuracion',
        code: '12',
        title: 'Configuración',
        metric: 'Monitor y respaldos',
        description: 'Calibración por defecto, audio QRS y respaldo local JSON.',
        icon: Settings,
        accentClass: 'text-[#8FA89F]',
      },
    ],
    [analytics.overallProgressPercent, persisted.profile.learningLevel]
  );

  const handleOpenModuleCard = (mod: Pick<ModuleIndexCard, 'id' | 'action'>) => {
    if (mod.action === 'twelve') {
      openTwelveLeadViewer();
      return;
    }
    if (mod.action === 'cases') {
      openClinicalCases();
      return;
    }
    if (mod.id === 'simulador') {
      setSimulatorMode('monitor');
    }
    setActiveModule(mod.id);
  };

  const handleDailyAnswer = async (idx: number) => {
    if (challengeAnswer !== null) return;
    setChallengeAnswer(idx);
    const isCorrect = idx === dailyRhythm.exercise.correctIndex;
    await recordRhythmPractice(dailyRhythm.id, isCorrect, 6);
    await completeDailyChallenge(isCorrect);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Clinical Workstation Hero Console */}
      <section className="border border-[#263B35] bg-[#192824] grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7 p-4 sm:p-5 space-y-3">
          <button
            type="button"
            onClick={() => setActiveModule('perfil')}
            className="text-xs font-mono-tabular text-[#B8F3D9] hover:text-[#20D69A] hover:underline transition-colors cursor-pointer"
          >
            {persisted.profile.role} · Nivel {analytics.computedLevel}
          </button>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#EAF3EF] text-balance">
            {persisted.profile.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#8FA89F] leading-relaxed max-w-2xl">
            Estación de entrenamiento electrocardiográfico con modelado de 12 derivaciones, escenarios de urgencias cardiovasculares y evaluaciones basadas en guías clínicas.
          </p>
          <div className="text-xs text-[#8FA89F]">
            Última actividad:{' '}
            <button
              type="button"
              onClick={() => setActiveModule('progreso')}
              className="text-[#EAF3EF] hover:text-[#20D69A] font-medium hover:underline transition-colors cursor-pointer"
            >
              {persisted.lastActivityLabel}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleOpenModuleCard({ id: 'simulador' })}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Abrir Simulador ECG</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenModuleCard({ id: 'biblioteca' })}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <Library className="w-4 h-4 text-[#B8F3D9]" aria-hidden="true" />
              <span>Biblioteca {ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0)} ECG</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('academia')}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <BookOpen className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
              <span>Continuar aprendizaje</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleOpenModuleCard({ id: 'simulador' })}
          aria-label="Abrir monitor ECG en tiempo real"
          className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[#263B35] bg-[#101A18] hover:bg-[#13201D] p-3 sm:p-4 flex flex-col justify-between gap-2 text-left group transition-colors cursor-pointer"
        >
          <div className="w-full flex items-center justify-between text-[11px] font-mono-tabular text-[#8FA89F]">
            <span className="group-hover:text-[#EAF3EF] transition-colors">DERIVACIÓN II · BASAL</span>
            <span className="text-[#20D69A] inline-flex items-center gap-1">
              <span>25 mm/s · 10 mm/mV</span>
              <ArrowRight className="w-3 h-3 opacity-70 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </span>
          </div>
          <div className="w-full pointer-events-none">
            <MiniEcgStrip animate height={isMobile ? 110 : 148} lead="II" durationSec={4.0} />
          </div>
        </button>
      </section>

      {/* Hairline-Divided Telemetry KPI Strip */}
      <section className="border border-[#263B35] bg-[#192824] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#263B35]">
        <button
          type="button"
          onClick={() => setActiveModule('progreso')}
          className="p-3.5 sm:p-4 text-left hover:bg-[#1F322D] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#8FA89F] group-hover:text-[#EAF3EF]">
            <span>Progreso general</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#20D69A] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
            {analytics.overallProgressPercent}%
          </div>
          <div className="mt-2 h-1 bg-[#263B35] overflow-hidden">
            <div
              className="h-full bg-[#20D69A] transition-all"
              style={{ width: `${analytics.overallProgressPercent}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academia')}
          className="p-3.5 sm:p-4 text-left hover:bg-[#1F322D] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#8FA89F] group-hover:text-[#EAF3EF]">
            <span>Lecciones completadas</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#20D69A] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#EAF3EF]">
            {analytics.lessonsCompletedCount} / {analytics.totalLessonsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#8FA89F]">5 niveles estructurados</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-3.5 sm:p-4 text-left hover:bg-[#1F322D] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#8FA89F] group-hover:text-[#EAF3EF]">
            <span>Precisión global</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#B8F3D9] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#B8F3D9]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#8FA89F]">
            {analytics.examCount} evaluaciones
          </div>
        </button>

        <button
          type="button"
          onClick={() => openMegaCategoryInLibrary('all')}
          className="p-3.5 sm:p-4 text-left hover:bg-[#1F322D] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#8FA89F] group-hover:text-[#EAF3EF]">
            <span>Ritmos dominados</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#20D69A] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#EAF3EF]">
            {analytics.rhythmsMasteredCount} / {analytics.totalRhythmsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono-tabular text-[#8FA89F]">
            Racha diaria: {persisted.profile.dailyStreak} d
          </div>
        </button>
      </section>

      {/* Workstation Module Index */}
      <section className="border border-[#263B35] bg-[#192824]">
        <div className="px-4 py-3 border-b border-[#263B35] flex flex-wrap items-center justify-between gap-2 bg-[#13201D]">
          <div>
            <h3 className="text-sm font-semibold text-[#EAF3EF]">
              Índice General de la Estación ECG
            </h3>
            <p className="text-xs text-[#8FA89F]">
              Acceso directo a cada módulo clínico y herramientas de configuración sin conexión.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('configuracion')}
            className="min-h-[36px] px-3 py-1.5 bg-[#101A18] hover:bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#8FA89F] hover:text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Configuración</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#263B35]">
          {moduleDirectory.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => handleOpenModuleCard(mod)}
                className="min-h-[112px] p-4 bg-[#192824] hover:bg-[#1F322D] text-left transition-colors flex flex-col justify-between gap-2.5 group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="text-[11px] font-mono-tabular text-[#8FA89F] pt-0.5 shrink-0">
                      {mod.code}
                    </span>
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${mod.accentClass}`} aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors leading-snug">
                      {mod.title}
                    </span>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#8FA89F] group-hover:text-[#20D69A] shrink-0 mt-0.5 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-[#8FA89F] leading-relaxed">
                  {mod.description}
                </p>
                <div className={`text-[11px] font-mono-tabular ${mod.accentClass}`}>
                  {mod.metric}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clinical ECG Sections Index (A - J) */}
      <section className="border border-[#263B35] bg-[#192824]">
        <div className="px-4 py-3 border-b border-[#263B35] flex flex-wrap items-center justify-between gap-2 bg-[#13201D]">
          <div>
            <h3 className="text-sm font-semibold text-[#EAF3EF]">
              Índice Temático por Áreas Electrocardiográficas (Secciones A–J)
            </h3>
            <p className="text-xs text-[#8FA89F]">
              Selecciona cualquier área clínica para abrir la Biblioteca filtrada directamente en esa sección.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openMegaCategoryInLibrary('all')}
            className="text-xs font-mono-tabular text-[#20D69A] hover:underline inline-flex items-center gap-1"
          >
            <span>Ver catálogo completo ({RHYTHM_CATALOG.length})</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[#263B35]">
          {MEGA_CATEGORY_META.map((cat) => {
            const count = megaCategoryCounts.get(cat.id) ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => openMegaCategoryInLibrary(cat.id)}
                className="min-h-[84px] p-3.5 bg-[#13201D] hover:bg-[#1F322D] text-left transition-colors flex flex-col justify-between gap-1.5 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-tabular font-bold text-[#B8F3D9]">
                    SECCIÓN {cat.code}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#20D69A]">
                    {count} patrones
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors leading-snug">
                  {cat.shortLabel}
                </div>
                <p className="text-[11px] text-[#8FA89F] leading-snug line-clamp-2">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Workspace: Daily ECG Challenge + Structured Clinical Queue */}
      <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35]">
        <section className="lg:col-span-7 p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF3EF]">
                Reto diario de reconocimiento
              </h3>
              <p className="text-xs text-[#8FA89F]">
                {dailyRhythm.category} · Nivel {dailyRhythm.level}
              </p>
            </div>
            {dailyDoneToday && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#20D69A]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Completado hoy
              </span>
            )}
          </div>

          <MiniEcgStrip
            params={dailyRhythm.defaultParams}
            height={isMobile ? 112 : 132}
            durationSec={4.2}
          />

          <p className="text-xs sm:text-sm font-medium text-[#EAF3EF]">
            {dailyRhythm.exercise.question}
          </p>

          <div className="divide-y divide-[#263B35] border border-[#263B35]">
            {dailyRhythm.exercise.options.map((opt, idx) => {
              const selected = challengeAnswer === idx;
              const isCorrect = idx === dailyRhythm.exercise.correctIndex;
              let btnStyle = 'bg-[#101A18] text-[#EAF3EF] hover:bg-[#1F322D]';
              if (challengeAnswer !== null) {
                if (isCorrect) {
                  btnStyle = 'bg-[#20D69A]/12 text-[#20D69A]';
                } else if (selected) {
                  btnStyle = 'bg-[#E34F55]/12 text-[#E34F55]';
                } else {
                  btnStyle = 'bg-[#101A18] text-[#8FA89F]';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={challengeAnswer !== null}
                  onClick={() => handleDailyAnswer(idx)}
                  className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs sm:text-sm transition-colors ${btnStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {challengeAnswer !== null && (
            <div className="border border-[#263B35] bg-[#101A18] p-3.5 text-xs space-y-2">
              <div className="font-semibold text-[#B8F3D9]">
                Ritmo del reto: {dailyRhythm.name}
              </div>
              <p className="text-[#8FA89F] leading-relaxed">{dailyRhythm.exercise.explanation}</p>
              <button
                type="button"
                onClick={() => loadRhythmInSimulator(dailyRhythm.id, true)}
                className="text-xs font-semibold text-[#20D69A] hover:underline inline-flex items-center gap-1"
              >
                <span>Explorar en el Simulador</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 divide-y divide-[#263B35]">
          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
                Siguiente lección sugerida
              </h3>
              <button
                type="button"
                onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
                className="text-xs text-[#B8F3D9] hover:text-[#20D69A] hover:underline cursor-pointer"
              >
                {nextLesson.levelName}
              </button>
            </div>
            <button
              type="button"
              onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
              className="block text-left group cursor-pointer space-y-1"
            >
              <div className="text-sm font-semibold text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors">
                {nextLesson.title}
              </div>
              <p className="text-xs text-[#8FA89F] leading-relaxed">{nextLesson.summary}</p>
            </button>
            <button
              type="button"
              onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
              className="min-h-[40px] px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] hover:border-[#20D69A] text-xs font-semibold text-[#EAF3EF] transition-colors inline-flex items-center gap-2 rounded-sm cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
              <span>Abrir lección en Academia</span>
            </button>
          </section>

          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
                Ritmos pendientes de dominar
              </h3>
              <button
                type="button"
                onClick={() => openMegaCategoryInLibrary('all')}
                className="text-xs text-[#B8F3D9] hover:underline cursor-pointer"
              >
                Ver todos
              </button>
            </div>
            <div className="divide-y divide-[#263B35]">
              {analytics.pendingRhythms.slice(0, 4).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openRhythmInLibrary(r.id)}
                    className="min-w-0 flex-1 text-left group cursor-pointer"
                  >
                    <div className="text-xs font-medium text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors leading-snug">
                      {r.name}
                    </div>
                    <div className="text-[11px] text-[#8FA89F]">{r.category} · Ver ficha</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => loadRhythmInSimulator(r.id, true)}
                    className="min-h-[36px] px-3 py-1 bg-[#101A18] hover:bg-[#1F322D] border border-[#263B35] hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] shrink-0 rounded-sm cursor-pointer"
                  >
                    Simular
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
                Resultados recientes
              </h3>
              <button
                type="button"
                onClick={() => setActiveModule('evaluaciones')}
                className="text-xs text-[#B8F3D9] hover:underline"
              >
                Evaluaciones
              </button>
            </div>
            {persisted.examHistory.length === 0 ? (
              <div className="text-xs text-[#8FA89F] space-y-2">
                <p>Sin evaluaciones registradas todavía.</p>
                <button
                  type="button"
                  onClick={() => setActiveModule('evaluaciones')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20D69A] hover:underline"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Iniciar primera evaluación</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#263B35]">
                {persisted.examHistory.slice(0, 3).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setActiveModule('progreso')}
                    className="w-full py-2 flex items-center justify-between text-xs text-left hover:bg-[#1F322D] px-1.5 -mx-1.5 rounded-sm transition-colors group cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors leading-snug">
                        {ex.modeLabel}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
                        {ex.correctCount}/{ex.totalQuestions} · {ex.elapsedSec} s
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular font-bold ${
                        ex.percentage >= 70 ? 'text-[#20D69A]' : 'text-[#E5B85C]'
                      }`}
                    >
                      {ex.percentage}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
