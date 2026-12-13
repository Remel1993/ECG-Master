import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Library,
  PenTool,
  Stethoscope,
  Target,
  XCircle,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ACADEMY_LESSONS } from '../data/academy';
import { ECG_500_CATEGORIES } from '../data/ecg500/categories';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { computeUserAnalytics } from '../utils/analytics';
import { StreakFireIcon } from '../components/ui/StreakFireIcon';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { getStreakStatus } from '../utils/streak';
import { preloadModule } from '../utils/moduleLoader';

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

export const DashboardView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const persisted = useAppStore((s) => s.persisted);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openTwelveLeadViewer = useAppStore((s) => s.openTwelveLeadViewer);
  const openClinicalCases = useAppStore((s) => s.openClinicalCases);
  const openLevelAssessment = useAppStore((s) => s.openLevelAssessment);
  const openExamFromHistory = useAppStore((s) => s.openExamFromHistory);
  const openMegaCategoryInLibrary = useAppStore((s) => s.openMegaCategoryInLibrary);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const openAcademyLesson = useAppStore((s) => s.openAcademyLesson);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const startFocusedPractice = useAppStore((s) => s.startFocusedPractice);
  const completeDailyChallenge = useAppStore((s) => s.completeDailyChallenge);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);

  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);

  const dailyRhythm = useMemo(() => {
    const now = new Date();
    const dayIdx = Math.floor(now.getTime() / 86400000);
    return RHYTHM_CATALOG[dayIdx % RHYTHM_CATALOG.length];
  }, []);

  const [localChallengeAnswer, setLocalChallengeAnswer] = useState<number | null>(null);
  const streakStatus = useMemo(() => getStreakStatus(persisted.profile), [persisted.profile]);
  const dailyDoneToday = streakStatus.dailyChallengeDoneToday;
  const challengeAnswer =
    localChallengeAnswer ??
    (dailyDoneToday ? (persisted.profile.lastDailyChallengeChoice ?? dailyRhythm.exercise.correctIndex) : null);

  const nextLesson = useMemo(
    () =>
      ACADEMY_LESSONS.find((l) => !persisted.completedLessons.includes(l.id)) ??
      ACADEMY_LESSONS[0],
    [persisted.completedLessons]
  );

  const handleOpenSimulator = () => {
    setActiveModule('simulador');
  };

  const handleDailyAnswer = async (idx: number) => {
    if (challengeAnswer !== null) return;
    setLocalChallengeAnswer(idx);
    const isCorrect = idx === dailyRhythm.exercise.correctIndex;
    await recordRhythmPractice(dailyRhythm.id, isCorrect, 6);
    await completeDailyChallenge(isCorrect, idx);
  };

  const lessonsPercent =
    analytics.totalLessonsCount > 0
      ? Math.round((analytics.lessonsCompletedCount / analytics.totalLessonsCount) * 100)
      : 0;
  const accuracyPercent = analytics.averageAccuracyPercent ?? 0;
  const rhythmsPercent =
    analytics.totalRhythmsCount > 0
      ? Math.round((analytics.rhythmsMasteredCount / analytics.totalRhythmsCount) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Compact Clinical Workstation Hero */}
      <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card-hero overflow-hidden grid grid-cols-1 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-7 p-4 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#889DBB]">
              <button
                type="button"
                onClick={() => setActiveModule('perfil')}
                className="text-[#BAE6FD] hover:text-[#38BDF8] hover:underline transition-colors cursor-pointer"
              >
                {persisted.profile.role} · Nivel{' '}
                {persisted.lastLevelAssessment?.determinedLevel ?? analytics.computedLevel}
              </button>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 ${
                  streakStatus.isActive ? 'text-[#E5B85C] font-semibold' : 'text-[#889DBB]'
                }`}
                title={
                  streakStatus.completedToday
                    ? 'Racha activa completada hoy'
                    : streakStatus.pendingToday
                    ? 'Racha activa: practica hoy para sumarle un día'
                    : 'Completa una lección, examen o reto diario para activar tu racha'
                }
              >
                <StreakFireIcon active={streakStatus.isActive} className="w-4 h-4" />
                <span>
                  Racha {streakStatus.days} {streakStatus.days === 1 ? 'día' : 'días'}
                </span>
              </span>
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
              onPointerDown={() => preloadModule('simulador')}
              onTouchStart={() => preloadModule('simulador')}
              onMouseEnter={() => preloadModule('simulador')}
              onClick={handleOpenSimulator}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#20D69A] text-[#061221] hover:bg-[#34E5AA] text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md shadow-sm touch-manipulation"
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Abrir Simulador ECG</span>
            </button>
            <button
              type="button"
              onPointerDown={() => preloadModule('biblioteca')}
              onTouchStart={() => preloadModule('biblioteca')}
              onMouseEnter={() => preloadModule('biblioteca')}
              onClick={() => setActiveModule('biblioteca')}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#38BDF8]/70 text-xs font-medium text-[#EDF4FC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md touch-manipulation"
            >
              <Library className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Biblioteca {ECG_CATALOG_TOTAL} ECG</span>
            </button>
            <button
              type="button"
              onPointerDown={() => preloadModule('academia')}
              onTouchStart={() => preloadModule('academia')}
              onMouseEnter={() => preloadModule('academia')}
              onClick={() => setActiveModule('academia')}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#E5B85C] text-xs font-medium text-[#EDF4FC] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md touch-manipulation"
            >
              <BookOpen className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />
              <span>Continuar Academia</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onPointerDown={() => preloadModule('simulador')}
          onTouchStart={() => preloadModule('simulador')}
          onMouseEnter={() => preloadModule('simulador')}
          onClick={handleOpenSimulator}
          aria-label="Abrir monitor ECG en tiempo real"
          className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-[#24344D] bg-[#080E1A] hover:bg-[#0F172A] p-4 sm:p-5 flex flex-col justify-between gap-2.5 text-left group transition-colors cursor-pointer touch-manipulation"
        >
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
            <div className="flex items-center gap-2 text-[#889DBB]">
              <span className="text-[#EDF4FC] font-semibold group-hover:text-[#20D69A] transition-colors">
                RS · DERIVACIÓN II
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#20D69A] font-semibold">72 lpm</span>
            </div>
            <span className="text-[#38BDF8] inline-flex items-center gap-1">
              <span>25 mm/s · 10 mm/mV</span>
              <ArrowRight className="w-3 h-3 opacity-75 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </span>
          </div>
          <div className="w-full pointer-events-none rounded-md overflow-hidden border border-[#24344D]/80">
            <MiniEcgStrip animate height={isMobile ? 112 : 152} lead="II" durationSec={4.0} />
          </div>
        </button>
      </section>

      {/* 2. Telemetry Progress KPI Strip */}
      <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#24344D]">
        <button
          type="button"
          onClick={() => setActiveModule('progreso')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC] min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] flex items-center justify-center shrink-0">
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Progreso general</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#38BDF8]">
              {analytics.overallProgressPercent}%
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
              <div
                className="h-full bg-[#38BDF8] transition-all"
                style={{ width: `${analytics.overallProgressPercent}%` }}
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academia')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC] min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#E5B85C]/15 border border-[#E5B85C]/35 text-[#E5B85C] flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Lecciones</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#E5B85C] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                {analytics.lessonsCompletedCount} / {analytics.totalLessonsCount}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#E5B85C]">5 niveles</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
              <div
                className="h-full bg-[#E5B85C] transition-all"
                style={{ width: `${lessonsPercent}%` }}
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC] min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#818CF8]/15 border border-[#818CF8]/35 text-[#818CF8] flex items-center justify-center shrink-0">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Precisión global</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#818CF8] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#818CF8]">
                {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                {analytics.examCount} eval.
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
              <div
                className="h-full bg-[#818CF8] transition-all"
                style={{ width: `${accuracyPercent}%` }}
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openMegaCategoryInLibrary('all')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC] min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#20D69A]/15 border border-[#20D69A]/35 text-[#20D69A] flex items-center justify-center shrink-0">
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Ritmos dominados</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#20D69A] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                {analytics.rhythmsMasteredCount} / {analytics.totalRhythmsCount}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#20D69A]">
                {rhythmsPercent}%
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
              <div
                className="h-full bg-[#20D69A] transition-all"
                style={{ width: `${rhythmsPercent}%` }}
              />
            </div>
          </div>
        </button>
      </section>

      {/* 3. Two-Column Action Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: Daily Challenge */}
        <section className="lg:col-span-7 rounded-xl border border-[#24344D] bg-[#131E33] clinical-card p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#EDF4FC]">
                  Reto diario de reconocimiento
                </h3>
                <p className="text-xs text-[#889DBB]">
                  {dailyRhythm.category} · Nivel {dailyRhythm.level}
                </p>
              </div>
            </div>
            {dailyDoneToday && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20D69A]">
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
                className="text-xs font-semibold text-[#20D69A] hover:underline inline-flex items-center gap-1"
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
          <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card divide-y divide-[#24344D] overflow-hidden">
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#E5B85C]/15 border border-[#E5B85C]/35 text-[#E5B85C] flex items-center justify-center shrink-0">
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C]">
                    Siguiente lección
                  </h3>
                </div>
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
                <div className="text-sm font-semibold text-[#EDF4FC] group-hover:text-[#E5B85C] transition-colors">
                  {nextLesson.title}
                </div>
                <p className="text-xs text-[#889DBB] leading-relaxed">{nextLesson.summary}</p>
              </button>
              <button
                type="button"
                onClick={() => openAcademyLesson(nextLesson.id, nextLesson.level)}
                className="min-h-[40px] px-3.5 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#E5B85C] text-xs font-semibold text-[#EDF4FC] transition-colors inline-flex items-center gap-2 rounded-md cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#E5B85C]" aria-hidden="true" />
                <span>Abrir lección en Academia</span>
              </button>
            </div>

            {/* 4 Compact Clinical Mode Launchers */}
            <div className="p-3.5 bg-[#0F172A] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onPointerDown={() => preloadModule('simulador')}
                onTouchStart={() => preloadModule('simulador')}
                onMouseEnter={() => preloadModule('simulador')}
                onClick={openTwelveLeadViewer}
                className="min-h-[46px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#20D69A] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#20D69A] inline-flex items-center gap-2.5 transition-colors touch-manipulation"
              >
                <span className="w-7 h-7 rounded bg-[#20D69A]/15 border border-[#20D69A]/35 text-[#20D69A] flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-tight">Visor 12 Derivaciones</span>
              </button>
              <button
                type="button"
                onPointerDown={() => preloadModule('evaluaciones')}
                onTouchStart={() => preloadModule('evaluaciones')}
                onMouseEnter={() => preloadModule('evaluaciones')}
                onClick={openClinicalCases}
                className="min-h-[46px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#818CF8] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#818CF8] inline-flex items-center gap-2.5 transition-colors touch-manipulation"
              >
                <span className="w-7 h-7 rounded bg-[#818CF8]/15 border border-[#818CF8]/35 text-[#818CF8] flex items-center justify-center shrink-0">
                  <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-tight">Casos Clínicos</span>
              </button>
              <button
                type="button"
                onPointerDown={() => preloadModule('emergencias')}
                onTouchStart={() => preloadModule('emergencias')}
                onMouseEnter={() => preloadModule('emergencias')}
                onClick={() => setActiveModule('emergencias')}
                className="min-h-[46px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#E34F55] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#FF858A] inline-flex items-center gap-2.5 transition-colors touch-manipulation"
              >
                <span className="w-7 h-7 rounded bg-[#E34F55]/15 border border-[#E34F55]/40 text-[#E34F55] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-tight">Emergencias ACLS</span>
              </button>
              <button
                type="button"
                onPointerDown={() => preloadModule('pizarra')}
                onTouchStart={() => preloadModule('pizarra')}
                onMouseEnter={() => preloadModule('pizarra')}
                onClick={() => setActiveModule('pizarra')}
                className="min-h-[46px] px-3 py-2 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#2DD4BF] text-left text-xs font-medium text-[#EDF4FC] hover:text-[#2DD4BF] inline-flex items-center gap-2.5 transition-colors touch-manipulation"
              >
                <span className="w-7 h-7 rounded bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] flex items-center justify-center shrink-0">
                  <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span className="leading-tight">Pizarra Clínica</span>
              </button>
            </div>
          </section>

          {/* Pending Rhythms & Recent Results in Sliding Drawers */}
          <div className="space-y-3">
            <SlidingDrawerBox
              title="Ritmos pendientes de dominar"
              badge={
                analytics.failedRhythmIds.length > 0
                  ? `${analytics.failedRhythmIds.length} fallados · ${analytics.totalPendingCount} pendientes`
                  : `${analytics.totalPendingCount} ritmos por dominar`
              }
              icon={<Activity className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
              defaultOpen={false}
              maxHeightClass="max-h-72"
              headerRightExtra={
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {analytics.allPendingRhythmIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        startFocusedPractice({
                          rhythmIds: (
                            analytics.failedRhythmIds.length > 0
                              ? analytics.failedRhythmIds
                              : analytics.allPendingRhythmIds
                          ).slice(0, 8),
                          title:
                            analytics.failedRhythmIds.length > 0
                              ? 'Refuerzo de ritmos fallados'
                              : 'Refuerzo de ritmos pendientes',
                        })
                      }
                      className="text-xs font-semibold text-[#20D69A] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Practicar pendientes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openMegaCategoryInLibrary('all')}
                    className="text-xs text-[#BAE6FD] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Ver todos
                  </button>
                </div>
              }
            >
              {analytics.pendingRhythms.length === 0 ? (
                <div className="p-4 text-xs text-[#20D69A]">
                  ¡Has dominado todos los ritmos del catálogo base!
                </div>
              ) : (
                <div className="divide-y divide-[#24344D] px-3.5 sm:px-4">
                  {analytics.pendingRhythms.map((r) => (
                    <div
                      key={r.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => openRhythmInLibrary(r.id)}
                        className="min-w-0 flex-1 text-left group cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-medium text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug">
                            {r.name}
                          </span>
                          {r.isFailed && r.accuracyPercent !== null && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold bg-[#E34F55]/15 border border-[#E34F55]/40 text-[#FDA4AF] rounded-sm">
                              Fallado {r.correct}/{r.attempts} ({r.accuracyPercent}%)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#889DBB]">
                          {r.category} · {r.isFailed ? 'Requiere refuerzo (< 75%)' : 'Sin practicar'}
                        </div>
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRhythmInLibrary(r.id)}
                          className="min-h-[32px] px-2.5 py-1 bg-[#0B1220] hover:bg-[#1B2942] border border-[#24344D] hover:border-[#BAE6FD] text-[11px] font-medium text-[#BAE6FD] inline-flex items-center gap-1 rounded-md cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Estudiar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startFocusedPractice({
                              rhythmIds: [r.id],
                              title: `Práctica · ${r.name}`,
                            })
                          }
                          className="min-h-[32px] px-2.5 py-1 bg-[#20D69A]/15 hover:bg-[#20D69A]/25 border border-[#20D69A]/50 text-[11px] font-semibold text-[#20D69A] inline-flex items-center gap-1 rounded-md cursor-pointer"
                        >
                          <Stethoscope className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Practicar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadRhythmInSimulator(r.id, true)}
                          className="min-h-[32px] px-2.5 py-1 bg-[#131E33] hover:bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[11px] font-medium text-[#38BDF8] shrink-0 rounded-md cursor-pointer"
                        >
                          Simular
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SlidingDrawerBox>

            <SlidingDrawerBox
              title="Resultados recientes"
              badge={
                persisted.examHistory.length === 0
                  ? 'Sin evaluaciones guardadas'
                  : `${persisted.examHistory.length} evaluaciones · Toca para ver veredicto`
              }
              icon={<ClipboardCheck className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
              defaultOpen={false}
              maxHeightClass="max-h-56"
              headerRightExtra={
                <button
                  type="button"
                  onClick={openLevelAssessment}
                  className="text-xs text-[#20D69A] hover:underline font-medium whitespace-nowrap"
                >
                  Examen (30)
                </button>
              }
            >
              {persisted.examHistory.length === 0 ? (
                <div className="p-4 text-xs text-[#889DBB] space-y-2">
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
                <div className="divide-y divide-[#24344D] px-3.5 sm:px-4">
                  {persisted.examHistory.slice(0, 12).map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => openExamFromHistory(ex)}
                      className="w-full py-2.5 flex items-center justify-between text-xs text-left hover:bg-[#131E33] px-2 -mx-2 rounded-md transition-colors group cursor-pointer"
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
                        className={`font-mono-tabular font-bold shrink-0 ${
                          ex.percentage >= 70 ? 'text-[#38BDF8]' : 'text-[#E5B85C]'
                        }`}
                      >
                        {ex.percentage}%
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </SlidingDrawerBox>
          </div>
        </div>
      </div>
    </div>
  );
};
