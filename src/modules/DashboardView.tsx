import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Library,
  PenTool,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ACADEMY_LESSONS } from '../data/academy';
import { ECG_500_CATEGORIES } from '../data/ecg500/categories';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { computeUserAnalytics } from '../utils/analytics';

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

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

  const handleOpenSimulator = () => {
    setSimulatorMode('monitor');
    setActiveModule('simulador');
  };

  const handleDailyAnswer = async (idx: number) => {
    if (challengeAnswer !== null) return;
    setChallengeAnswer(idx);
    const isCorrect = idx === dailyRhythm.exercise.correctIndex;
    await recordRhythmPractice(dailyRhythm.id, isCorrect, 6);
    await completeDailyChallenge(isCorrect);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Compact Clinical Workstation Hero */}
      <section className="rounded-lg border border-[#24344D] bg-[#131E33] overflow-hidden grid grid-cols-1 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-7 p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#889DBB]">
              <button
                type="button"
                onClick={() => setActiveModule('perfil')}
                className="text-[#BAE6FD] hover:text-[#38BDF8] hover:underline transition-colors cursor-pointer"
              >
                {persisted.profile.role} · Nivel {analytics.computedLevel}
              </button>
              <span aria-hidden="true">·</span>
              <span>Racha {persisted.profile.dailyStreak} d</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#EDF4FC] text-balance">
              {persisted.profile.name}
            </h2>

            <p className="text-xs sm:text-sm text-[#889DBB] leading-relaxed max-w-2xl">
              Estación de simulación electrocardiográfica de 12 derivaciones, archivo clínico de {ECG_CATALOG_TOTAL} trazados y práctica guiada.
            </p>

            <div className="text-xs text-[#889DBB]">
              Última actividad:{' '}
              <button
                type="button"
                onClick={() => setActiveModule('progreso')}
                className="text-[#EDF4FC] hover:text-[#38BDF8] font-medium hover:underline transition-colors cursor-pointer"
              >
                {persisted.lastActivityLabel}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleOpenSimulator}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md"
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Abrir Simulador ECG</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('biblioteca')}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#EDF4FC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md"
            >
              <Library className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />
              <span>Biblioteca {ECG_CATALOG_TOTAL} ECG</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('academia')}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#EDF4FC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md"
            >
              <BookOpen className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Continuar Academia</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenSimulator}
          aria-label="Abrir monitor ECG en tiempo real"
          className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[#24344D] bg-[#080E1A] hover:bg-[#0F172A] p-4 sm:p-5 flex flex-col justify-between gap-2.5 text-left group transition-colors cursor-pointer"
        >
          <div className="w-full flex items-center justify-between text-[11px] font-mono-tabular text-[#889DBB]">
            <span className="group-hover:text-[#EDF4FC] transition-colors">DERIVACIÓN II · BASAL</span>
            <span className="text-[#38BDF8] inline-flex items-center gap-1">
              <span>25 mm/s · 10 mm/mV</span>
              <ArrowRight className="w-3 h-3 opacity-75 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </span>
          </div>
          <div className="w-full pointer-events-none">
            <MiniEcgStrip animate height={isMobile ? 112 : 152} lead="II" durationSec={4.0} />
          </div>
        </button>
      </section>

      {/* 2. Telemetry Progress KPI Strip */}
      <section className="rounded-lg border border-[#24344D] bg-[#131E33] overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#24344D]">
        <button
          type="button"
          onClick={() => setActiveModule('progreso')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span>Progreso general</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#38BDF8]">
            {analytics.overallProgressPercent}%
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
            <div
              className="h-full bg-[#38BDF8] transition-all"
              style={{ width: `${analytics.overallProgressPercent}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academia')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span>Lecciones completadas</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
            {analytics.lessonsCompletedCount} / {analytics.totalLessonsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#889DBB]">5 niveles estructurados</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span>Precisión global</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#BAE6FD] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#BAE6FD]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs text-[#889DBB]">
            {analytics.examCount} evaluaciones
          </div>
        </button>

        <button
          type="button"
          onClick={() => openMegaCategoryInLibrary('all')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span>Ritmos dominados</span>
            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
            {analytics.rhythmsMasteredCount} / {analytics.totalRhythmsCount}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono-tabular text-[#889DBB]">
            Catálogo base {RHYTHM_CATALOG.length} ritmos
          </div>
        </button>
      </section>

      {/* 3. Two-Column Action Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: Daily Challenge */}
        <section className="lg:col-span-7 rounded-lg border border-[#24344D] bg-[#131E33] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#EDF4FC]">
                Reto diario de reconocimiento
              </h3>
              <p className="text-xs text-[#889DBB]">
                {dailyRhythm.category} · Nivel {dailyRhythm.level}
              </p>
            </div>
            {dailyDoneToday && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Completado hoy
              </span>
            )}
          </div>

          <div className="rounded-md overflow-hidden border border-[#24344D]">
            <MiniEcgStrip
              params={dailyRhythm.defaultParams}
              height={isMobile ? 116 : 140}
              durationSec={4.2}
            />
          </div>

          <p className="text-xs sm:text-sm font-medium text-[#EDF4FC]">
            {dailyRhythm.exercise.question}
          </p>

          <div className="rounded-md overflow-hidden divide-y divide-[#24344D] border border-[#24344D]">
            {dailyRhythm.exercise.options.map((opt, idx) => {
              const selected = challengeAnswer === idx;
              const isCorrect = idx === dailyRhythm.exercise.correctIndex;
              let btnStyle = 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]';
              if (challengeAnswer !== null) {
                if (isCorrect) {
                  btnStyle = 'bg-[#20D69A]/15 text-[#20D69A] font-medium';
                } else if (selected) {
                  btnStyle = 'bg-[#E34F55]/15 text-[#E34F55]';
                } else {
                  btnStyle = 'bg-[#0B1220] text-[#889DBB]';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={challengeAnswer !== null}
                  onClick={() => handleDailyAnswer(idx)}
                  className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {challengeAnswer !== null && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                  )}
                  {challengeAnswer !== null && selected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {challengeAnswer !== null && (
            <div className="rounded-md border border-[#24344D] bg-[#0B1220] p-3.5 text-xs space-y-2">
              <div className="font-semibold text-[#BAE6FD]">
                Ritmo del reto: {dailyRhythm.name}
              </div>
              <p className="text-[#889DBB] leading-relaxed">{dailyRhythm.exercise.explanation}</p>
              <button
                type="button"
                onClick={() => loadRhythmInSimulator(dailyRhythm.id, true)}
                className="text-xs font-semibold text-[#38BDF8] hover:underline inline-flex items-center gap-1"
              >
                <span>Explorar en el Simulador</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Right: Structured Training Queue + Quick Clinical Shortcuts */}
        <div className="lg:col-span-5 space-y-4">
          {/* Next Lesson + 4 Quick Clinical Tools */}
          <section className="rounded-lg border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
                  Siguiente lección sugerida
                </h3>
                <button
                  type="button"
                  onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
                  className="text-xs text-[#BAE6FD] hover:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  {nextLesson.levelName}
                </button>
              </div>
              <button
                type="button"
                onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
                className="block text-left group cursor-pointer space-y-1"
              >
                <div className="text-sm font-semibold text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors">
                  {nextLesson.title}
                </div>
                <p className="text-xs text-[#889DBB] leading-relaxed">{nextLesson.summary}</p>
              </button>
              <button
                type="button"
                onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
                className="min-h-[40px] px-3.5 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#38BDF8] text-xs font-semibold text-[#EDF4FC] transition-colors inline-flex items-center gap-2 rounded-md cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Abrir lección en Academia</span>
              </button>
            </div>

            {/* 4 Compact Clinical Mode Launchers */}
            <div className="p-3.5 bg-[#0F172A] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={openTwelveLeadViewer}
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#38BDF8] inline-flex items-center gap-2 transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span className="leading-tight">Visor 12 Derivaciones</span>
              </button>
              <button
                type="button"
                onClick={openClinicalCases}
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#38BDF8] inline-flex items-center gap-2 transition-colors"
              >
                <Stethoscope className="w-3.5 h-3.5 text-[#BAE6FD] shrink-0" aria-hidden="true" />
                <span className="leading-tight">Casos Clínicos</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('emergencias')}
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#E34F55] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#FF858A] inline-flex items-center gap-2 transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#E34F55] shrink-0" aria-hidden="true" />
                <span className="leading-tight">Emergencias ACLS</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('pizarra')}
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#38BDF8] inline-flex items-center gap-2 transition-colors"
              >
                <PenTool className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span className="leading-tight">Pizarra Clínica</span>
              </button>
            </div>
          </section>

          {/* Pending Rhythms + Recent Results */}
          <section className="rounded-lg border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
                  Ritmos pendientes de dominar
                </h3>
                <button
                  type="button"
                  onClick={() => openMegaCategoryInLibrary('all')}
                  className="text-xs text-[#BAE6FD] hover:underline cursor-pointer"
                >
                  Ver todos
                </button>
              </div>
              <div className="divide-y divide-[#24344D]">
                {analytics.pendingRhythms.slice(0, 3).map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openRhythmInLibrary(r.id)}
                      className="min-w-0 flex-1 text-left group cursor-pointer"
                    >
                      <div className="text-xs font-medium text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug">
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#889DBB]">{r.category} · Ver ficha</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadRhythmInSimulator(r.id, true)}
                      className="min-h-[34px] px-3 py-1 bg-[#0B1220] hover:bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[11px] font-medium text-[#38BDF8] shrink-0 rounded-md cursor-pointer"
                    >
                      Simular
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5 bg-[#0F172A]/60">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
                  Resultados recientes
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModule('evaluaciones')}
                  className="text-xs text-[#BAE6FD] hover:underline"
                >
                  Evaluaciones
                </button>
              </div>
              {persisted.examHistory.length === 0 ? (
                <div className="text-xs text-[#889DBB] space-y-2">
                  <p>Sin evaluaciones registradas todavía.</p>
                  <button
                    type="button"
                    onClick={() => setActiveModule('evaluaciones')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] hover:underline"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Iniciar primera evaluación</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#24344D]">
                  {persisted.examHistory.slice(0, 3).map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setActiveModule('progreso')}
                      className="w-full py-2 flex items-center justify-between text-xs text-left hover:bg-[#1B2942] px-1.5 -mx-1.5 rounded-md transition-colors group cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-medium text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug">
                          {ex.modeLabel}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                          {ex.correctCount}/{ex.totalQuestions} · {ex.elapsedSec} s
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular font-bold ${
                          ex.percentage >= 70 ? 'text-[#38BDF8]' : 'text-[#E5B85C]'
                        }`}
                      >
                        {ex.percentage}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
