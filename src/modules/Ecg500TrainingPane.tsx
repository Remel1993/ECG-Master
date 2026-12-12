import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalSelect } from '../components/ui/ClinicalSelect';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import {
  ECG_500_CATEGORIES,
  Ecg500QuizQuestion,
  Ecg500TrainingMode,
  buildEcg500ExamQuestions,
  buildFocusedEcg500PracticeQuestions,
} from '../data/ecg500';
import { applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { FocusedPracticeRequest, useAppStore } from '../store/useAppStore';
import { DifficultyLevel, Ecg500CategoryId, ExamResultRecord } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { resolveTopicSimulation } from '../utils/topicSimulator';

interface ModeDescriptor {
  id: Ecg500TrainingMode;
  title: string;
  description: string;
  badge: string;
  defaultCount: number;
  timed?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

const TRAINING_MODES: ModeDescriptor[] = [
  {
    id: 'examen',
    title: `Modo Examen ${ECG_CATALOG_TOTAL}`,
    description:
      'Evaluación sistemática estructurada con trazado ciego, mediciones ocultas y retroalimentación clínica completa.',
    badge: 'Estructurado',
    defaultCount: 10,
    icon: ClipboardCheck,
    accentClass: 'text-[#38BDF8]',
  },
  {
    id: 'aleatorio',
    title: 'Modo Aleatorio',
    description:
      `Muestreo libre e impredecible entre los ${ECG_CATALOG_TOTAL} trazados de las 8 categorías clínicas para consolidar reflejos diagnósticos.`,
    badge: `${ECG_CATALOG_TOTAL} trazados`,
    defaultCount: 10,
    icon: Sparkles,
    accentClass: 'text-[#BAE6FD]',
  },
  {
    id: 'casos',
    title: 'Casos Clínicos',
    description:
      'Integración de viñeta clínica realista junto al trazado ECG correspondiente para correlacionar síntomas y electrocardiograma.',
    badge: 'Correlación clínica',
    defaultCount: 8,
    icon: Activity,
    accentClass: 'text-[#38BDF8]',
  },
  {
    id: 'emergencias',
    title: 'Emergencias y Reanimación',
    description:
      'Entrenamiento crítico ACLS: identifica el ritmo de paro/inestabilidad y clasifica desfibrilable vs no desfibrilable.',
    badge: 'ACLS / Desfibrilable',
    defaultCount: 8,
    icon: ShieldAlert,
    accentClass: 'text-[#E34F55]',
  },
  {
    id: 'experto',
    title: 'Modo Experto',
    description:
      'Desafíos avanzados y expertos: Brugada, Wellens, De Winter, Sgarbossa, disociación AV, WPW preexcitado y toxicidades.',
    badge: 'Avanzado / Experto',
    defaultCount: 8,
    icon: Zap,
    accentClass: 'text-[#E5B85C]',
  },
  {
    id: 'rapido',
    title: 'Reconocimiento Rápido',
    description:
      'Entrenamiento cronometrado de lectura visual inmediata sin pistas previas para agilizar la guardia y urgencias.',
    badge: 'Contrarreloj',
    defaultCount: 10,
    timed: true,
    icon: Timer,
    accentClass: 'text-[#BAE6FD]',
  },
];

export const Ecg500TrainingPane: React.FC = () => {
  const isMobile = useIsMobile(768);
  const persisted = useAppStore((s) => s.persisted);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const recordExamResult = useAppStore((s) => s.recordExamResult);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);
  const modeScores = useAppStore((s) => s.persisted.modeScores);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const pendingTraining500Mode = useAppStore((s) => s.pendingTraining500Mode);
  const clearPendingTraining500Mode = useAppStore((s) => s.clearPendingTraining500Mode);
  const pendingFocusedPractice = useAppStore((s) => s.pendingFocusedPractice);
  const clearPendingFocusedPractice = useAppStore((s) => s.clearPendingFocusedPractice);

  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);

  const [categoryFilter, setCategoryFilter] = useState<Ecg500CategoryId | 'todas'>('todas');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'todos'>('todos');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);

  const [activeMode, setActiveMode] = useState<Ecg500TrainingMode | null>(null);
  const [focusedPracticeReq, setFocusedPracticeReq] = useState<FocusedPracticeRequest | null>(null);
  const [questions, setQuestions] = useState<Ecg500QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [view12Leads, setView12Leads] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [questionSec, setQuestionSec] = useState<number>(0);
  const [finishedResult, setFinishedResult] = useState<ExamResultRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  useEffect(() => {
    if (activeMode) {
      notifySubViewPushed();
    }
  }, [activeMode]);

  useBackInterceptor(() => {
    if (finishedResult) {
      setFinishedResult(null);
      setActiveMode(null);
      return true;
    }
    if (activeMode) {
      setActiveMode(null);
      return true;
    }
    return false;
  });

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [activeMode, currentIdx, finishedResult]);

  const launchFocusedSession = (req: FocusedPracticeRequest, desiredCount?: number) => {
    const count = desiredCount ?? Math.min(12, Math.max(5, req.rhythmIds.length * 2));
    const qs = buildFocusedEcg500PracticeQuestions(req.rhythmIds, req.ecg500Ids ?? [], count);
    setFocusedPracticeReq(req);
    setActiveMode('refuerzo');
    setQuestions(qs);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setAnswers({});
    setView12Leads(qs[0]?.twelveLead ?? false);
    setElapsedSec(0);
    setQuestionSec(0);
    setFinishedResult(null);
    setIsNewRecord(false);
  };

  useEffect(() => {
    if (!pendingFocusedPractice) return;
    const req = pendingFocusedPractice;
    clearPendingFocusedPractice();
    launchFocusedSession(req);
  }, [pendingFocusedPractice, clearPendingFocusedPractice]);

  useEffect(() => {
    if (!pendingTraining500Mode) return;
    const modeToLaunch = pendingTraining500Mode;
    clearPendingTraining500Mode();
    const qs = buildEcg500ExamQuestions(modeToLaunch, Math.min(questionCount, 15), 'todas', 'todos');
    setFocusedPracticeReq(null);
    setActiveMode(modeToLaunch);
    setQuestions(qs);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setAnswers({});
    setView12Leads(qs[0]?.twelveLead ?? false);
    setElapsedSec(0);
    setQuestionSec(0);
    setFinishedResult(null);
    setIsNewRecord(false);
    if (modeToLaunch === 'rapido') {
      setTimerEnabled(true);
    }
  }, [pendingTraining500Mode, clearPendingTraining500Mode, questionCount]);

  useEffect(() => {
    if (!activeMode || finishedResult) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (selectedChoice === null) {
        setQuestionSec((s) => s + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeMode, finishedResult, selectedChoice]);

  const startSession = (mode: Ecg500TrainingMode) => {
    if (mode === 'refuerzo' && focusedPracticeReq) {
      launchFocusedSession(focusedPracticeReq, Math.min(questionCount, 15));
      return;
    }
    const modeInfo = TRAINING_MODES.find((m) => m.id === mode);
    const count = modeInfo ? Math.min(questionCount, 15) : 10;
    const qs = buildEcg500ExamQuestions(mode, count, categoryFilter, levelFilter);
    setFocusedPracticeReq(null);
    setActiveMode(mode);
    setQuestions(qs);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setAnswers({});
    setView12Leads(qs[0]?.twelveLead ?? false);
    setElapsedSec(0);
    setQuestionSec(0);
    setFinishedResult(null);
    setIsNewRecord(false);
    if (mode === 'rapido') {
      setTimerEnabled(true);
    }
  };

  const handleSelectOption = (optionIdx: number) => {
    if (selectedChoice !== null) return;
    const q = questions[currentIdx];
    if (!q) return;
    setSelectedChoice(optionIdx);
    setAnswers((prev) => ({ ...prev, [q.id]: optionIdx }));
    void recordRhythmPractice(
      q.record.params.rhythmId,
      optionIdx === q.correctIndex,
      Math.max(1, questionSec)
    );
  };

  const finalizeSession = async (answeredOnly = false) => {
    if (!activeMode) return;
    const modeInfo = TRAINING_MODES.find((m) => m.id === activeMode);
    const evaluatedQuestions = answeredOnly
      ? questions.filter((q) => answers[q.id] !== undefined)
      : questions;
    if (evaluatedQuestions.length === 0) {
      setActiveMode(null);
      return;
    }

    let correctCount = 0;
    const breakdown: Record<string, { correct: number; total: number }> = {};
    const incorrectTopics: string[] = [];

    for (const q of evaluatedQuestions) {
      const cat = q.record.categoryLabel;
      if (!breakdown[cat]) breakdown[cat] = { correct: 0, total: 0 };
      breakdown[cat].total += 1;
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
        breakdown[cat].correct += 1;
      } else {
        incorrectTopics.push(q.record.diagnosisName);
      }
    }

    const total = evaluatedQuestions.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const modeKey = `ecg500:${activeMode}`;
    const prevBest = modeScores[modeKey];
    const beatRecord =
      !prevBest ||
      percentage > prevBest.bestPercent ||
      (percentage === prevBest.bestPercent && correctCount > prevBest.bestCorrect);

    const rec: ExamResultRecord = {
      id: `ecg500_${Date.now()}`,
      timestamp: Date.now(),
      mode: 'casos_clinicos',
      modeKey,
      modeLabel: `${
        activeMode === 'refuerzo'
          ? focusedPracticeReq?.title ?? 'Refuerzo de Pendientes y Fallados'
          : modeInfo?.title ?? `Entrenamiento ${ECG_CATALOG_TOTAL} ECG`
      } (${total} trazados)`,
      totalQuestions: total,
      correctCount,
      incorrectCount: total - correctCount,
      percentage,
      elapsedSec: Math.max(1, elapsedSec),
      categoryBreakdown: breakdown,
      incorrectTopics,
    };

    setIsNewRecord(beatRecord);
    setFinishedResult(rec);
    await recordExamResult(rec);
  };

  const handleNextOrFinish = async () => {
    if (currentIdx < questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setSelectedChoice(answers[questions[nextIdx].id] ?? null);
      setView12Leads(questions[nextIdx].twelveLead);
      setQuestionSec(0);
      return;
    }
    await finalizeSession(false);
  };

  if (!activeMode) {
    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="border border-[#BAE6FD]/30 bg-[#131E33] px-3.5 py-2.5 text-xs text-[#CBD9EC] flex flex-wrap items-center justify-between gap-2">
          <span>
            Simulación sintética educativa parametrizada — el diagnóstico permanece oculto hasta seleccionar una respuesta.
          </span>
          <span className="text-[11px] font-mono-tabular text-[#38BDF8]">6 modos de práctica</span>
        </div>

        {/* Session Configuration Filters */}
        <SlidingDrawerBox
          title="Configuración de sesión y filtros"
          badge={`${
            categoryFilter === 'todas'
              ? 'Todas las categorías'
              : ECG_500_CATEGORIES.find((c) => c.id === categoryFilter)?.shortTitle ?? categoryFilter
          } · ${levelFilter === 'todos' ? 'Todos los niveles' : levelFilter} · ${questionCount} trazados · ${
            timerEnabled ? 'Cronómetro ON' : 'Sin cronómetro'
          }`}
          icon={<SlidersHorizontal className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
          compact
          defaultOpen={false}
          maxHeightClass="max-h-96"
        >
          <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-[11px] font-mono-tabular text-[#889DBB]">CATEGORÍA ({ECG_CATALOG_TOTAL} ECG)</span>
              <ClinicalSelect<Ecg500CategoryId | 'todas'>
                value={categoryFilter}
                onChange={(val) => setCategoryFilter(val)}
                title={`Categoría del Archivo (${ECG_CATALOG_TOTAL} ECG)`}
                options={[
                  { value: 'todas', label: `Todas las categorías (${ECG_CATALOG_TOTAL})` },
                  ...ECG_500_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: `${c.code}. ${c.shortTitle} (${c.targetCount})`,
                  })),
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-mono-tabular text-[#889DBB]">NIVEL DE DIFICULTAD</span>
              <ClinicalSelect<DifficultyLevel | 'todos'>
                value={levelFilter}
                onChange={(val) => setLevelFilter(val)}
                title="Nivel de dificultad"
                options={[
                  { value: 'todos', label: 'Todos los niveles' },
                  { value: 'Básico', label: 'Básico' },
                  { value: 'Intermedio', label: 'Intermedio' },
                  { value: 'Avanzado', label: 'Avanzado' },
                  { value: 'Experto', label: 'Experto' },
                ]}
              />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-mono-tabular text-[#889DBB]">TRAZADOS POR SESIÓN</span>
              <ClinicalSelect<number>
                value={questionCount}
                onChange={(val) => setQuestionCount(val)}
                title="Trazados por sesión"
                layout="grid"
                options={[
                  { value: 5, label: '5', hint: 'trazados' },
                  { value: 8, label: '8', hint: 'trazados' },
                  { value: 10, label: '10', hint: 'trazados' },
                  { value: 15, label: '15', hint: 'trazados' },
                ]}
              />
            </div>

            <div className="space-y-1 flex flex-col justify-end">
              <button
                type="button"
                onClick={() => setTimerEnabled((v) => !v)}
                className={`min-h-[38px] px-3 border text-xs font-medium inline-flex items-center justify-center gap-2 rounded-sm ${
                  timerEnabled
                    ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                    : 'bg-[#131E33] border-[#24344D] text-[#889DBB]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Cronómetro {timerEnabled ? 'Activo' : 'Opcional'}</span>
              </button>
            </div>
          </div>
        </SlidingDrawerBox>

        {/* Refuerzo de Ritmos Pendientes y Fallados */}
        {(analytics.failedRhythmIds.length > 0 ||
          analytics.recurringErrors.length > 0 ||
          analytics.allPendingRhythmIds.length > 0) && (
          <section className="border border-[#20D69A]/40 bg-[#131E33] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Target className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                <h3 className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
                  Refuerzo Dirigido de Ritmos Pendientes y Fallados
                </h3>
                {analytics.failedRhythmIds.length > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold bg-[#E34F55]/15 border border-[#E34F55]/40 text-[#FDA4AF] rounded-sm">
                    {analytics.failedRhythmIds.length} ritmos con &lt; 75%
                  </span>
                )}
              </div>
              <p className="text-xs text-[#889DBB] leading-relaxed">
                Practica únicamente los ritmos fallados en sesiones previas y temas pendientes de dominar; cada acierto actualiza directamente tu dominio real.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(analytics.failedRhythmIds.length > 0 || analytics.recurringErrors.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    const resolvedErrors = analytics.recurringErrors.map((e) =>
                      resolveTopicSimulation(e.topic)
                    );
                    const rhythmIds = Array.from(
                      new Set([
                        ...analytics.failedRhythmIds,
                        ...resolvedErrors.map((r) => r.rhythmId),
                      ])
                    ).slice(0, 10);
                    const ecg500Ids = Array.from(
                      new Set(
                        resolvedErrors
                          .map((r) => r.ecg500Id)
                          .filter((id): id is string => Boolean(id))
                      )
                    );
                    launchFocusedSession(
                      {
                        rhythmIds,
                        ecg500Ids,
                        title: 'Refuerzo de Ritmos Fallados',
                      },
                      Math.min(questionCount, 12)
                    );
                  }}
                  className="min-h-[38px] px-3.5 py-2 bg-[#20D69A] text-[#061221] hover:bg-[#3CE4AE] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm"
                >
                  <Target className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Practicar fallados</span>
                </button>
              )}
              {analytics.allPendingRhythmIds.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    launchFocusedSession(
                      {
                        rhythmIds: analytics.allPendingRhythmIds.slice(0, 10),
                        title: 'Refuerzo de Ritmos Pendientes',
                      },
                      Math.min(questionCount, 12)
                    )
                  }
                  className="min-h-[38px] px-3.5 py-2 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Practicar pendientes ({analytics.totalPendingCount})</span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* 6 Training Mode Cards */}
        <div className="border border-[#24344D] bg-[#24344D] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px">
          {TRAINING_MODES.map((m) => {
            const Icon = m.icon;
            const saved = modeScores[`ecg500:${m.id}`];
            return (
              <div key={m.id} className="p-4 flex flex-col justify-between gap-3.5 bg-[#131E33]">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${m.accentClass}`} aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#EDF4FC]">{m.title}</span>
                    </div>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 border border-[#24344D] bg-[#0B1220] text-[#BAE6FD]">
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#889DBB] leading-relaxed">{m.description}</p>
                </div>

                <div className="space-y-2.5">
                  {saved ? (
                    <div className="px-2.5 py-1.5 bg-[#0B1220] border border-[#24344D] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                      <span className="inline-flex items-center gap-1 text-[#38BDF8] font-semibold">
                        <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                        Mejor {saved.bestPercent}% ({saved.bestCorrect}/{saved.bestTotal})
                      </span>
                      <span className="text-[#889DBB]">
                        Últ. {saved.lastPercent}% · {saved.attempts}{' '}
                        {saved.attempts === 1 ? 'vez' : 'veces'}
                      </span>
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]/80">
                      Sin puntuación guardada
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => startSession(m.id)}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold transition-colors rounded-sm"
                  >
                    Iniciar {m.title}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (finishedResult) {
    return (
      <div className="space-y-4">
        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="text-[#BAE6FD]">{finishedResult.modeLabel}</span>
                <span className="text-[#38BDF8]">
                  · {isNewRecord ? '¡Nuevo récord guardado!' : 'Puntuación guardada'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EDF4FC]">
                Resumen de Entrenamiento ({ECG_CATALOG_TOTAL} ECG)
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => startSession(activeMode)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nueva serie aleatoria</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] rounded-sm"
              >
                Cambiar modo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#24344D] bg-[#0B1220]">
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Aciertos</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
                {finishedResult.correctCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Errores</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E34F55]">
                {finishedResult.incorrectCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Precisión</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#BAE6FD]">
                {finishedResult.percentage}%
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Tiempo total</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                {finishedResult.elapsedSec} s
              </div>
            </div>
          </div>
        </section>

        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
            Revisión de trazados practicados
          </div>
          {questions.map((q, idx) => {
            const ok = answers[q.id] === q.correctIndex;
            return (
              <div key={q.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-[#EDF4FC]">
                    {idx + 1}. {q.record.id} — {q.record.diagnosisName}
                  </div>
                  <div className="text-[#889DBB]">
                    {q.record.categoryLabel} · FC {q.record.measurements.heartRateBpm} lpm · QRS{' '}
                    {q.record.measurements.qrsDurationMs} ms
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {ok ? (
                    <span className="inline-flex items-center gap-1 text-[#20D69A]">
                      <CheckCircle2 className="w-4 h-4" /> Correcto
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#E34F55]">
                      <XCircle className="w-4 h-4" /> Incorrecto
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      loadEcgParamsInSimulator(
                        q.record.params,
                        `${q.record.id} · ${q.record.diagnosisName}`,
                        true
                      )
                    }
                    className="px-2.5 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#BAE6FD] text-[#BAE6FD] rounded-sm"
                  >
                    Simular
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  const currentQ = questions[currentIdx];
  if (!currentQ) return null;
  const rec = currentQ.record;
  const isAnswered = selectedChoice !== null;
  const isCorrectAnswer = selectedChoice === currentQ.correctIndex;
  const modeMeta = TRAINING_MODES.find((m) => m.id === activeMode);
  const activeModeTitle =
    activeMode === 'refuerzo'
      ? focusedPracticeReq?.title ?? 'Refuerzo de Ritmos Pendientes y Fallados'
      : modeMeta?.title;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="border border-[#24344D] bg-[#131E33] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
          <ClipboardCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug break-words">
            {activeModeTitle}
          </span>
          <span className="text-xs text-[#889DBB] font-mono-tabular shrink-0">
            · {currentIdx + 1}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
          <span className="text-[#38BDF8]">
            {questions.filter((q) => answers[q.id] === q.correctIndex).length}/
            {Object.keys(answers).length} pts
          </span>
          {(timerEnabled || activeMode === 'rapido') && (
            <span className="inline-flex items-center gap-1 text-[#BAE6FD]">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {questionSec} s (total {elapsedSec} s)
            </span>
          )}
          {Object.keys(answers).length > 0 && (
            <button
              type="button"
              onClick={() => void finalizeSession(true)}
              className="px-2.5 py-1 border border-[#38BDF8]/50 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20 rounded-sm"
            >
              Guardar y salir
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-2.5 py-1 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] rounded-sm"
          >
            Salir
          </button>
        </div>
      </div>

      <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-tabular text-[#BAE6FD]">
              {isAnswered ? `${rec.id} · ${rec.categoryLabel}` : `Trazo Ciego · Nivel ${rec.level}`}
            </span>
            <div className="inline-flex flex-wrap max-w-full border border-[#24344D] bg-[#24344D] gap-px rounded-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setView12Leads(false)}
                className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight ${
                  !view12Leads ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#0B1220] text-[#889DBB]'
                }`}
              >
                Derivación {currentQ.lead}
              </button>
              <button
                type="button"
                onClick={() => setView12Leads(true)}
                className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight inline-flex items-center gap-1 ${
                  view12Leads ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#0B1220] text-[#889DBB]'
                }`}
              >
                <Layers className="w-3 h-3 shrink-0" />
                12 Derivaciones
              </button>
            </div>
          </div>
          <h3 className="text-sm sm:text-base font-semibold text-[#EDF4FC] leading-snug">
            {currentQ.prompt}
          </h3>
        </div>

        {/* Blind ECG Trace (heart rate hidden until answered) */}
        <div className="p-3 sm:p-4 bg-[#0B1220]">
          {view12Leads ? (
            <Ecg12LeadView
              key={currentQ.id}
              params={applyNoisePreset(rec.params, noisePreset)}
              hideSummaryCards={!isAnswered}
              settings={{
                speedMmPerSec: 25,
                gainMmPerMv: 10,
                samplingRateHz: 500,
                activeLead: currentQ.lead,
                compareLead: null,
                viewMode: 'twelve',
                zoom: 1,
                showGrid: true,
                showCalibration: true,
                caliperActive: false,
                blindMode: !isAnswered,
                displayTheme,
              }}
            />
          ) : (
            <MiniEcgStrip
              params={rec.params}
              lead={currentQ.lead}
              animate
              hideHeartRate={!isAnswered}
              height={isMobile ? 132 : 162}
              label={`DERIVACIÓN ${currentQ.lead} · 25 mm/s · 10 mm/mV${
                isAnswered ? ` · ${rec.id}` : ' · MODO CIEGO'
              }`}
            />
          )}
        </div>

        {/* Options */}
        <div className="p-4 sm:p-5 space-y-4">
          <div className="border border-[#24344D] divide-y divide-[#24344D]">
            {currentQ.options.map((opt, idx) => {
              const chosen = selectedChoice === idx;
              const correct = idx === currentQ.correctIndex;
              let cls = 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]';
              if (isAnswered) {
                if (correct) cls = 'bg-[#20D69A]/15 text-[#20D69A] font-semibold';
                else if (chosen) cls = 'bg-[#E34F55]/15 text-[#E34F55]';
                else cls = 'bg-[#0B1220] text-[#889DBB]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${cls}`}
                >
                  <span>{opt}</span>
                  {isAnswered && correct && <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" />}
                  {isAnswered && chosen && !correct && (
                    <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* 6-Part Immediate Diagnostic Feedback Revealed After Selection */}
          {isAnswered && (
            <div className="border border-[#24344D] bg-[#0F172A] divide-y divide-[#24344D] text-xs leading-relaxed">
              {/* 1. Correct Diagnosis */}
              <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  <div
                    className={`font-semibold ${
                      isCorrectAnswer ? 'text-[#20D69A]' : 'text-[#E34F55]'
                    }`}
                  >
                    1. Diagnóstico correcto ({rec.id}): {rec.diagnosisName}
                  </div>
                  {typeof rec.shockable === 'boolean' && (
                    <div className="text-[11px] font-mono-tabular text-[#E5B85C]">
                      Clasificación ACLS:{' '}
                      {rec.shockable ? 'Ritmo Desfibrilable' : 'Ritmo No Desfibrilable'}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    loadEcgParamsInSimulator(
                      rec.params,
                      `${rec.id} · ${rec.diagnosisName}`,
                      true
                    )
                  }
                  className="min-h-[34px] px-3 py-1.5 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] font-medium inline-flex items-center gap-1.5 rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Abrir en Simulador</span>
                </button>
              </div>

              {/* 2. Step-by-step interpretation */}
              <div className="p-3.5 sm:p-4 space-y-1">
                <div className="font-semibold text-[#BAE6FD]">2. Interpretación paso a paso</div>
                <p className="text-[#CBD9EC]">{rec.interpretationExplanation}</p>
              </div>

              {/* 3. Measurements */}
              <div className="p-3.5 sm:p-4 space-y-2">
                <div className="font-semibold text-[#BAE6FD]">3. Mediciones electrocardiográficas</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-tabular text-[11px]">
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">FC</div>
                    <div className="text-[#38BDF8]">{rec.measurements.rateDisplay}</div>
                  </div>
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">Regularidad</div>
                    <div className="text-[#EDF4FC]">{rec.measurements.regularity}</div>
                  </div>
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">PR · P:QRS</div>
                    <div className="text-[#EDF4FC]">
                      {rec.measurements.prDisplay} · {rec.measurements.pToQrsRatio}
                    </div>
                  </div>
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">QRS</div>
                    <div className="text-[#EDF4FC]">{rec.measurements.qrsDisplay}</div>
                  </div>
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">QT / QTc</div>
                    <div className="text-[#BAE6FD]">{rec.measurements.qtDisplay}</div>
                  </div>
                  <div className="bg-[#0B1220] border border-[#24344D] p-2">
                    <div className="text-[#889DBB]">Eje Frontal</div>
                    <div className="text-[#EDF4FC]">
                      {rec.measurements.axisDegrees > 0
                        ? `+${rec.measurements.axisDegrees}`
                        : rec.measurements.axisDegrees}
                      ° ({rec.measurements.axisQuadrant})
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Important Findings */}
              <div className="p-3.5 sm:p-4 space-y-1.5">
                <div className="font-semibold text-[#38BDF8]">
                  4. Hallazgos importantes (Derivaciones: {rec.affectedLeads.join(', ')})
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                  {rec.characteristicFindings.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="text-[#889DBB] pt-1">
                  <strong className="text-[#EDF4FC]">Segmento ST / Onda T:</strong> {rec.stSegment} ·{' '}
                  {rec.morphology.tWave}
                </p>
              </div>

              {/* 5. Frequent Errors & 6. Differential Diagnosis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#24344D]">
                <div className="p-3.5 sm:p-4 space-y-1">
                  <div className="font-semibold text-[#E5B85C] inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>5. Errores frecuentes</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                    {rec.clinicalRelevance.commonPitfalls.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 sm:p-4 space-y-1">
                  <div className="font-semibold text-[#BAE6FD]">
                    6. Explicación del diagnóstico diferencial
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                    {rec.differentialDiagnoses.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <p className="text-[#889DBB] pt-1">{rec.clinicalRelevance.clinicalSummary}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            {isAnswered ? (
              <button
                type="button"
                onClick={() => void handleNextOrFinish()}
                className="min-h-[42px] px-5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold rounded-sm"
              >
                {currentIdx < questions.length - 1 ? 'Siguiente trazado' : 'Ver resumen de sesión'}
              </button>
            ) : (
              <span className="text-[11px] text-[#889DBB]">
                Selecciona una opción para ver las mediciones e interpretación completa.
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
