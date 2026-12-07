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
  GitCompare,
  Library,
  Settings,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ACADEMY_LESSONS } from '../data/academy';
import { BIBLIOGRAPHY_SOURCES, MEGA_CATEGORY_META } from '../data/bibliography';
import { EMERGENCY_SCENARIOS } from '../data/emergencies';
import { ECG_500_CATALOG } from '../data/ecg500';
import { EXAM_MODE_INFO } from '../data/evaluations';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { ModuleId } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';

interface ModuleIndexCard {
  id: ModuleId;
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
  const openMegaCategoryInLibrary = useAppStore((s) => s.openMegaCategoryInLibrary);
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
        id: 'simulador',
        code: '01',
        title: 'Monitor ECG',
        metric: '12 derivaciones',
        description: 'Barrido en tiempo real, calibradores y modo papel milimetrado.',
        icon: Activity,
        accentClass: 'text-[#00F068]',
      },
      {
        id: 'laboratorio',
        code: '02',
        title: 'Laboratorio A/B',
        metric: 'Comparación dual',
        description: 'Modifica PR, QRS, ST, QT y compara dos trazados en paralelo.',
        icon: GitCompare,
        accentClass: 'text-[#38BDF8]',
      },
      {
        id: 'biblioteca',
        code: '03',
        title: 'Biblioteca Clínica',
        metric: `${ECG_500_CATALOG.length} ECG + ${RHYTHM_CATALOG.length} base`,
        description: 'Archivo de 500 trazados, evolución temporal, criterios y citas verificadas.',
        icon: Library,
        accentClass: 'text-[#00F068]',
      },
      {
        id: 'academia',
        code: '04',
        title: 'Academia ECG',
        metric: `${ACADEMY_LESSONS.length} lecciones`,
        description: 'Ruta guiada en 5 niveles desde ondas básicas hasta síndromes.',
        icon: BookOpen,
        accentClass: 'text-[#38BDF8]',
      },
      {
        id: 'emergencias',
        code: '05',
        title: 'Emergencias ACLS',
        metric: `${EMERGENCY_SCENARIOS.length} casos`,
        description: 'Toma de decisiones con desfibrilador, MCP y monitor dinámico.',
        icon: AlertTriangle,
        accentClass: 'text-[#EF4444]',
      },
      {
        id: 'evaluaciones',
        code: '06',
        title: 'Evaluaciones',
        metric: `${EXAM_MODE_INFO.length} modos`,
        description: 'Exámenes aleatorizados, cálculo de FC y lectura en 12 derivaciones.',
        icon: ClipboardCheck,
        accentClass: 'text-[#F59E0B]',
      },
      {
        id: 'bibliografia',
        code: '07',
        title: 'Bibliografía',
        metric: `${BIBLIOGRAPHY_SOURCES.length} fuentes`,
        description: 'Guías clínicas, reglas de medición y carga de documentos PDF.',
        icon: BookMarked,
        accentClass: 'text-[#38BDF8]',
      },
      {
        id: 'progreso',
        code: '08',
        title: 'Progreso y Analítica',
        metric: `${analytics.overallProgressPercent}% global`,
        description: 'Desempeño por categorías, precisión histórica y metas clínicas.',
        icon: BarChart3,
        accentClass: 'text-[#00F068]',
      },
    ],
    [analytics.overallProgressPercent]
  );

  const handleOpenModuleCard = (id: ModuleId) => {
    if (id === 'simulador') {
      setSimulatorMode('monitor');
    }
    setActiveModule(id);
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
      <section className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7 p-4 sm:p-5 space-y-3">
          <div className="text-xs font-mono-tabular text-[#38BDF8]">
            {persisted.profile.role} · Nivel {analytics.computedLevel}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#E6EFF4] text-balance">
            {persisted.profile.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#839BA8] leading-relaxed max-w-2xl">
            Estación de entrenamiento electrocardiográfico con modelado de 12 derivaciones, escenarios de urgencias cardiovasculares y evaluaciones basadas en guías clínicas.
          </p>
          <div className="text-xs text-[#839BA8]">
            Última actividad:{' '}
            <span className="text-[#E6EFF4] font-medium">{persisted.lastActivityLabel}</span>
          </div>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleOpenModuleCard('simulador')}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Abrir Simulador ECG</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenModuleCard('biblioteca')}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-medium text-[#E6EFF4] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <Library className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Biblioteca {ECG_500_CATALOG.length} ECG</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('academia')}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-medium text-[#E6EFF4] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm"
            >
              <BookOpen className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
              <span>Continuar aprendizaje</span>
            </button>
          </div>
        </div>

        <div className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[#192A37] bg-[#050A0E] p-3 sm:p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#839BA8]">
            <span>DERIVACIÓN II · BASAL</span>
            <span className="text-[#00F068]">25 mm/s · 10 mm/mV</span>
          </div>
          <MiniEcgStrip animate height={isMobile ? 110 : 148} lead="II" durationSec={4.0} />
        </div>
      </section>

      {/* Hairline-Divided Telemetry KPI Strip */}
      <section className="border border-[#192A37] bg-[#0A131A] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#192A37]">
        <div className="p-3.5 sm:p-4">
          <div className="text-xs text-[#839BA8]">Progreso general</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#00F068]">
            {analytics.overallProgressPercent}%
          </div>
          <div className="mt-2 h-1 bg-[#192A37] overflow-hidden">
            <div
              className="h-full bg-[#00F068] transition-all"
              style={{ width: `${analytics.overallProgressPercent}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-xs text-[#839BA8]">Lecciones completadas</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#E6EFF4]">
            {analytics.lessonsCompletedCount} / {analytics.totalLessonsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#839BA8]">5 niveles estructurados</div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-xs text-[#839BA8]">Precisión global</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#38BDF8]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#839BA8]">
            {analytics.examCount} evaluaciones
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-xs text-[#839BA8]">Ritmos dominados</div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#E6EFF4]">
            {analytics.rhythmsMasteredCount} / {analytics.totalRhythmsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono-tabular text-[#839BA8]">
            Racha diaria: {persisted.profile.dailyStreak} d
          </div>
        </div>
      </section>

      {/* Workstation Module Index */}
      <section className="border border-[#192A37] bg-[#0A131A]">
        <div className="px-4 py-3 border-b border-[#192A37] flex flex-wrap items-center justify-between gap-2 bg-[#070E14]">
          <div>
            <h3 className="text-sm font-semibold text-[#E6EFF4]">
              Índice General de la Estación ECG
            </h3>
            <p className="text-xs text-[#839BA8]">
              Acceso directo a cada módulo clínico y herramientas de configuración sin conexión.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('configuracion')}
            className="min-h-[36px] px-3 py-1.5 bg-[#050A0E] hover:bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#839BA8] hover:text-[#E6EFF4] inline-flex items-center gap-1.5 rounded-sm transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Configuración</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#192A37]">
          {moduleDirectory.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleOpenModuleCard(mod.id)}
                className="min-h-[84px] p-3.5 sm:p-4 bg-[#0A131A] hover:bg-[#0F1B24] text-left transition-colors flex flex-col justify-between gap-2 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-mono-tabular text-[#839BA8]">
                      {mod.code}
                    </span>
                    <Icon className={`w-4 h-4 shrink-0 ${mod.accentClass}`} aria-hidden="true" />
                    <span className="text-sm font-semibold text-[#E6EFF4] group-hover:text-[#00F068] transition-colors truncate">
                      {mod.title}
                    </span>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#839BA8] group-hover:text-[#00F068] shrink-0 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-xs text-[#839BA8] leading-snug line-clamp-2">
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
      <section className="border border-[#192A37] bg-[#0A131A]">
        <div className="px-4 py-3 border-b border-[#192A37] flex flex-wrap items-center justify-between gap-2 bg-[#070E14]">
          <div>
            <h3 className="text-sm font-semibold text-[#E6EFF4]">
              Índice Temático por Áreas Electrocardiográficas (Secciones A–J)
            </h3>
            <p className="text-xs text-[#839BA8]">
              Selecciona cualquier área clínica para abrir la Biblioteca filtrada directamente en esa sección.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openMegaCategoryInLibrary('all')}
            className="text-xs font-mono-tabular text-[#00F068] hover:underline inline-flex items-center gap-1"
          >
            <span>Ver catálogo completo ({RHYTHM_CATALOG.length})</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[#192A37]">
          {MEGA_CATEGORY_META.map((cat) => {
            const count = megaCategoryCounts.get(cat.id) ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => openMegaCategoryInLibrary(cat.id)}
                className="min-h-[84px] p-3.5 bg-[#070E14] hover:bg-[#0F1B24] text-left transition-colors flex flex-col justify-between gap-1.5 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-tabular font-bold text-[#38BDF8]">
                    SECCIÓN {cat.code}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#00F068]">
                    {count} patrones
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[#E6EFF4] group-hover:text-[#00F068] transition-colors leading-snug">
                  {cat.shortLabel}
                </div>
                <p className="text-[11px] text-[#839BA8] leading-snug line-clamp-2">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Workspace: Daily ECG Challenge + Structured Clinical Queue */}
      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <section className="lg:col-span-7 p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#E6EFF4]">
                Reto diario de reconocimiento
              </h3>
              <p className="text-xs text-[#839BA8]">
                {dailyRhythm.category} · Nivel {dailyRhythm.level}
              </p>
            </div>
            {dailyDoneToday && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00F068]">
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

          <p className="text-xs sm:text-sm font-medium text-[#E6EFF4]">
            {dailyRhythm.exercise.question}
          </p>

          <div className="divide-y divide-[#192A37] border border-[#192A37]">
            {dailyRhythm.exercise.options.map((opt, idx) => {
              const selected = challengeAnswer === idx;
              const isCorrect = idx === dailyRhythm.exercise.correctIndex;
              let btnStyle = 'bg-[#050A0E] text-[#E6EFF4] hover:bg-[#0F1B24]';
              if (challengeAnswer !== null) {
                if (isCorrect) {
                  btnStyle = 'bg-[#00F068]/12 text-[#00F068]';
                } else if (selected) {
                  btnStyle = 'bg-[#EF4444]/12 text-[#EF4444]';
                } else {
                  btnStyle = 'bg-[#050A0E] text-[#839BA8]';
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
            <div className="border border-[#192A37] bg-[#050A0E] p-3.5 text-xs space-y-2">
              <div className="font-semibold text-[#38BDF8]">
                Ritmo del reto: {dailyRhythm.name}
              </div>
              <p className="text-[#839BA8] leading-relaxed">{dailyRhythm.exercise.explanation}</p>
              <button
                type="button"
                onClick={() => loadRhythmInSimulator(dailyRhythm.id, true)}
                className="text-xs font-semibold text-[#00F068] hover:underline inline-flex items-center gap-1"
              >
                <span>Explorar en el Simulador</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 divide-y divide-[#192A37]">
          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
                Siguiente lección sugerida
              </h3>
              <span className="text-xs text-[#38BDF8]">{nextLesson.levelName}</span>
            </div>
            <div className="text-sm font-semibold text-[#E6EFF4]">{nextLesson.title}</div>
            <p className="text-xs text-[#839BA8] leading-relaxed">{nextLesson.summary}</p>
            <button
              type="button"
              onClick={() => setActiveModule('academia')}
              className="min-h-[40px] px-3.5 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-semibold text-[#E6EFF4] transition-colors inline-flex items-center gap-2 rounded-sm"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#00F068]" aria-hidden="true" />
              <span>Abrir Academia ECG</span>
            </button>
          </section>

          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
                Ritmos pendientes de dominar
              </h3>
              <button
                type="button"
                onClick={() => openMegaCategoryInLibrary('all')}
                className="text-xs text-[#38BDF8] hover:underline"
              >
                Ver todos
              </button>
            </div>
            <div className="divide-y divide-[#192A37]">
              {analytics.pendingRhythms.slice(0, 4).map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#E6EFF4] leading-snug">{r.name}</div>
                    <div className="text-[11px] text-[#839BA8]">{r.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadRhythmInSimulator(r.id, true)}
                    className="min-h-[36px] px-3 py-1 bg-[#050A0E] hover:bg-[#0F1B24] border border-[#192A37] text-[11px] font-medium text-[#00F068] shrink-0 rounded-sm"
                  >
                    Simular
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
                Resultados recientes
              </h3>
              <button
                type="button"
                onClick={() => setActiveModule('evaluaciones')}
                className="text-xs text-[#38BDF8] hover:underline"
              >
                Evaluaciones
              </button>
            </div>
            {persisted.examHistory.length === 0 ? (
              <div className="text-xs text-[#839BA8] space-y-2">
                <p>Sin evaluaciones registradas todavía.</p>
                <button
                  type="button"
                  onClick={() => setActiveModule('evaluaciones')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00F068] hover:underline"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Iniciar primera evaluación</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#192A37]">
                {persisted.examHistory.slice(0, 3).map((ex) => (
                  <div key={ex.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <div className="font-medium text-[#E6EFF4] leading-snug">{ex.modeLabel}</div>
                      <div className="text-[11px] font-mono-tabular text-[#839BA8]">
                        {ex.correctCount}/{ex.totalQuestions} · {ex.elapsedSec} s
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular font-bold ${
                        ex.percentage >= 70 ? 'text-[#00F068]' : 'text-[#F59E0B]'
                      }`}
                    >
                      {ex.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
