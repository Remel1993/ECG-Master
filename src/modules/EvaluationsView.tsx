import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Play,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { LevelAssessmentPane } from '../components/ui/LevelAssessmentPane';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import {
  EXAM_MODE_INFO,
  buildRandomizedExam,
  generateStudyRecommendations,
} from '../data/evaluations';
import { DEFAULT_ECG_PARAMS, applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { ExamModeId, ExamQuestion, ExamResultRecord } from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { resolveTopicSimulation } from '../utils/topicSimulator';

import { ECG_500_CATEGORIES } from '../data/ecg500/categories';
import { Ecg500TrainingPane } from './Ecg500TrainingPane';

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

export const EvaluationsView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const recordExamResult = useAppStore((s) => s.recordExamResult);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const openEcg500InLibrary = useAppStore((s) => s.openEcg500InLibrary);
  const startFocusedPractice = useAppStore((s) => s.startFocusedPractice);
  const examHistory = useAppStore((s) => s.persisted.examHistory);
  const modeScores = useAppStore((s) => s.persisted.modeScores);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const pendingTraining500Mode = useAppStore((s) => s.pendingTraining500Mode);
  const pendingFocusedPractice = useAppStore((s) => s.pendingFocusedPractice);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);

  const [evalTab, setEvalTab] = useState<'nivelacion' | 'training500' | 'classic'>(
    () => viewMemory.evalTab ?? 'training500'
  );
  const [evalTabHistory, setEvalTabHistory] = useState<Array<'nivelacion' | 'training500' | 'classic'>>([]);
  const [levelSessionActive, setLevelSessionActive] = useState(false);
  const [activeMode, setActiveMode] = useState<ExamModeId | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [result, setResult] = useState<ExamResultRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const selectedSavedExam = viewMemory.selectedSavedExamId
    ? examHistory.find((ex) => ex.id === viewMemory.selectedSavedExamId) ?? null
    : null;

  const selectEvalTab = (nextTab: 'nivelacion' | 'training500' | 'classic') => {
    if (nextTab !== evalTab) {
      setEvalTabHistory((h) => [...h.slice(-9), evalTab]);
      notifySubViewPushed();
      setEvalTab(nextTab);
    }
    updateViewMemory({ evalTab: nextTab, selectedSavedExamId: null });
  };

  useEffect(() => {
    if (viewMemory.evalTab && viewMemory.evalTab !== evalTab) {
      setEvalTab(viewMemory.evalTab);
      setActiveMode(null);
      setResult(null);
    }
  }, [viewMemory.evalTab, evalTab]);

  useEffect(() => {
    if (activeMode || selectedSavedExam) {
      notifySubViewPushed();
    }
  }, [activeMode, selectedSavedExam]);

  useBackInterceptor(() => {
    if (selectedSavedExam) {
      updateViewMemory({ selectedSavedExamId: null });
      return true;
    }
    if (result) {
      setResult(null);
      setActiveMode(null);
      return true;
    }
    if (activeMode) {
      setActiveMode(null);
      return true;
    }
    if (evalTabHistory.length > 0) {
      const prevTab = evalTabHistory[evalTabHistory.length - 1];
      setEvalTabHistory((h) => h.slice(0, -1));
      setEvalTab(prevTab);
      updateViewMemory({ evalTab: prevTab, selectedSavedExamId: null });
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (pendingTraining500Mode || pendingFocusedPractice) {
      setActiveMode(null);
      setResult(null);
      setEvalTab('training500');
      updateViewMemory({ evalTab: 'training500', selectedSavedExamId: null });
    }
  }, [pendingTraining500Mode, pendingFocusedPractice, updateViewMemory]);

  const answersRef = useRef(answers);
  const questionsRef = useRef(questions);
  const activeModeRef = useRef(activeMode);
  const resultRef = useRef(result);
  answersRef.current = answers;
  questionsRef.current = questions;
  activeModeRef.current = activeMode;
  resultRef.current = result;

  const modeMeta = EXAM_MODE_INFO.find((m) => m.id === activeMode);

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [activeMode, currentIdx, result, evalTab, viewMemory.selectedSavedExamId]);

  const finalizeExam = async (finalTimeSec?: number, answeredOnly = false) => {
    const mode = activeModeRef.current;
    if (!mode || resultRef.current) return;
    const info = EXAM_MODE_INFO.find((m) => m.id === mode)!;
    const usedSec = finalTimeSec ?? elapsedSec;
    const curAnswers = answersRef.current;
    const allQuestions = questionsRef.current;
    const evaluatedQuestions = answeredOnly
      ? allQuestions.filter((q) => curAnswers[q.id] !== undefined)
      : allQuestions;

    if (evaluatedQuestions.length === 0) {
      setActiveMode(null);
      return;
    }

    let correctCount = 0;
    const breakdown: Record<string, { correct: number; total: number }> = {};
    const incorrectTopics: string[] = [];

    for (const q of evaluatedQuestions) {
      const cat = q.category;
      if (!breakdown[cat]) breakdown[cat] = { correct: 0, total: 0 };
      breakdown[cat].total += 1;

      if (curAnswers[q.id] === q.correctIndex) {
        correctCount += 1;
        breakdown[cat].correct += 1;
      } else {
        incorrectTopics.push(q.studyTopic);
      }
    }

    const total = evaluatedQuestions.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const modeKey = `classic:${mode}`;
    const prevBest = modeScores[modeKey];
    const beatRecord =
      !prevBest ||
      percentage > prevBest.bestPercent ||
      (percentage === prevBest.bestPercent && correctCount > prevBest.bestCorrect);

    const record: ExamResultRecord = {
      id: `exam_${Date.now()}`,
      timestamp: Date.now(),
      mode,
      modeKey,
      modeLabel: info.title,
      totalQuestions: total,
      correctCount,
      incorrectCount: total - correctCount,
      percentage,
      elapsedSec: Math.max(1, usedSec),
      categoryBreakdown: breakdown,
      incorrectTopics,
    };

    resultRef.current = record;
    setIsNewRecord(beatRecord);
    setResult(record);
    await recordExamResult(record);
  };

  useEffect(() => {
    if (!activeMode || result) return;
    const limit = modeMeta?.timeLimitSec;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (limit && next >= limit) {
          void finalizeExam(next, false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMode, result, modeMeta?.timeLimitSec]);

  const startExam = (mode: ExamModeId) => {
    const qs = buildRandomizedExam(mode);
    setActiveMode(mode);
    setQuestions(qs);
    setCurrentIdx(0);
    setAnswers({});
    setElapsedSec(0);
    setResult(null);
    setIsNewRecord(false);
    resultRef.current = null;
  };

  if (!activeMode) {
    if (selectedSavedExam) {
      const recommendations = generateStudyRecommendations(selectedSavedExam.incorrectTopics);
      const categories = Object.entries(selectedSavedExam.categoryBreakdown ?? {});
      const isClassicRetryable = EXAM_MODE_INFO.some((m) => m.id === selectedSavedExam.mode);

      return (
        <div className="space-y-4">
          <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
            <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-mono-tabular text-[#BAE6FD]">
                  Evaluación guardada · {new Date(selectedSavedExam.timestamp).toLocaleDateString('es-ES')}
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#EDF4FC] leading-snug break-words">
                  {selectedSavedExam.modeLabel}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {isClassicRetryable && (
                  <button
                    type="button"
                    onClick={() => {
                      updateViewMemory({ selectedSavedExamId: null });
                      startExam(selectedSavedExam.mode);
                    }}
                    className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Repetir modalidad</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => updateViewMemory({ selectedSavedExamId: null })}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] rounded-sm"
                >
                  Volver a evaluaciones
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#24344D] bg-[#0B1220]">
              <div className="p-3.5 sm:p-4">
                <div className="text-xs text-[#889DBB]">Correctas</div>
                <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
                  {selectedSavedExam.correctCount}
                </div>
              </div>
              <div className="p-3.5 sm:p-4">
                <div className="text-xs text-[#889DBB]">Incorrectas</div>
                <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E34F55]">
                  {selectedSavedExam.incorrectCount}
                </div>
              </div>
              <div className="p-3.5 sm:p-4">
                <div className="text-xs text-[#889DBB]">Calificación</div>
                <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#BAE6FD]">
                  {selectedSavedExam.percentage}%
                </div>
              </div>
              <div className="p-3.5 sm:p-4">
                <div className="text-xs text-[#889DBB]">Tiempo empleado</div>
                <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                  {selectedSavedExam.elapsedSec} s
                </div>
              </div>
            </div>

            {categories.length > 0 && (
              <div className="p-4 sm:p-5 space-y-2.5 bg-[#131E33]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
                  Desglose por categoría
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {categories.map(([cat, stats]) => {
                    const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
                    return (
                      <div
                        key={cat}
                        className="border border-[#24344D] bg-[#0B1220] px-3 py-2 space-y-1.5 rounded-sm"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#EDF4FC] font-medium">{cat}</span>
                          <span className="font-mono-tabular text-[#38BDF8]">
                            {stats.correct}/{stats.total} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#1B2942] rounded-full overflow-hidden">
                          <div className="h-full bg-[#38BDF8]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedSavedExam.incorrectTopics.length > 0 && (
              <div className="p-4 sm:p-5 space-y-2.5 bg-[#0F172A]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#E5B85C]">
                    Temas fallados para estudiar y practicar
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const uniqueTopics = Array.from(new Set(selectedSavedExam.incorrectTopics));
                      const resolved = uniqueTopics.map((t) => resolveTopicSimulation(t));
                      startFocusedPractice({
                        rhythmIds: Array.from(new Set(resolved.map((r) => r.rhythmId))),
                        ecg500Ids: Array.from(
                          new Set(resolved.map((r) => r.ecg500Id).filter((id): id is string => Boolean(id)))
                        ),
                        title: `Refuerzo · ${selectedSavedExam.modeLabel}`,
                      });
                    }}
                    className="px-2.5 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1 rounded-sm"
                  >
                    <Target className="w-3 h-3" aria-hidden="true" />
                    <span>Practicar todos los fallos</span>
                  </button>
                </div>
                <div className="border border-[#24344D] divide-y divide-[#24344D] bg-[#0B1220]">
                  {Array.from(new Set(selectedSavedExam.incorrectTopics)).map((topic) => {
                    const target = resolveTopicSimulation(topic);
                    return (
                      <div
                        key={topic}
                        className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <span className="text-[#EDF4FC] min-w-0 flex-1">{topic}</span>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (target.ecg500Id) openEcg500InLibrary(target.ecg500Id);
                              else openRhythmInLibrary(target.rhythmId);
                            }}
                            className="px-2.5 py-1 bg-[#131E33] border border-[#24344D] hover:border-[#BAE6FD] text-[#BAE6FD] text-[11px] font-medium inline-flex items-center gap-1 rounded-sm"
                          >
                            <BookOpen className="w-3 h-3" aria-hidden="true" />
                            <span>Estudiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startFocusedPractice({
                                rhythmIds: [target.rhythmId],
                                ecg500Ids: target.ecg500Id ? [target.ecg500Id] : undefined,
                                title: `Refuerzo · ${topic}`,
                              })
                            }
                            className="px-2.5 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1 rounded-sm"
                          >
                            <Target className="w-3 h-3" aria-hidden="true" />
                            <span>Practicar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => loadEcgParamsInSimulator(target.params, target.label, true)}
                            className="px-2.5 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] text-[11px] font-medium inline-flex items-center gap-1 rounded-sm"
                          >
                            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                            <span>Simular patrón</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="p-4 space-y-1.5 bg-[#0F172A]">
              <h3 className="text-xs font-semibold text-[#BAE6FD]">Recomendaciones de estudio</h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#EDF4FC]">
                {recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      );
    }

    const showChrome = !(evalTab === 'nivelacion' && levelSessionActive);

    return (
      <div className="space-y-3 sm:space-y-4">
        {showChrome && (
          <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card p-4 sm:p-5 space-y-3">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-md bg-[#818CF8]/15 border border-[#818CF8]/35 text-[#818CF8] flex items-center justify-center shrink-0 mt-0.5">
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
                  Centro de Entrenamiento y Evaluaciones ECG
                </h2>
                <p className="text-xs text-[#889DBB]">
                  Mide tu nivel real con el examen diagnóstico de 30 preguntas, practica en los {ECG_CATALOG_TOTAL} trazados o realiza exámenes estructurados del banco clásico.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => selectEvalTab('nivelacion')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md border text-left leading-snug max-w-full inline-flex items-center gap-1.5 transition-colors ${
                  evalTab === 'nivelacion'
                    ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Examen de Nivel (30 Preguntas)</span>
              </button>
              <button
                type="button"
                onClick={() => selectEvalTab('training500')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md border text-left leading-snug max-w-full transition-colors ${
                  evalTab === 'training500'
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                Entrenamiento {ECG_CATALOG_TOTAL} ECG (6 Modos)
              </button>
              <button
                type="button"
                onClick={() => selectEvalTab('classic')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md border text-left leading-snug max-w-full transition-colors ${
                  evalTab === 'classic'
                    ? 'bg-[#818CF8]/15 border-[#818CF8] text-[#818CF8]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                Evaluaciones Clásicas ({EXAM_MODE_INFO.length} Modos)
              </button>
            </div>
          </section>
        )}

        {evalTab === 'nivelacion' ? (
          <LevelAssessmentPane onSessionActiveChange={setLevelSessionActive} />
        ) : evalTab === 'training500' ? (
          <Ecg500TrainingPane />
        ) : (
          <div className="border border-[#24344D] bg-[#24344D] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px">
            {EXAM_MODE_INFO.map((m) => {
              const saved = modeScores[`classic:${m.id}`];
              return (
                <div
                  key={m.id}
                  className="p-4 flex flex-col justify-between gap-3.5 bg-[#131E33]"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#EDF4FC]">{m.title}</div>
                    <p className="text-xs text-[#889DBB] leading-relaxed">{m.description}</p>
                  </div>
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                      {m.questionCount} preguntas{m.timeLimitSec ? ` · Límite ${m.timeLimitSec} s` : ''}
                    </div>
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
                      onClick={() => startExam(m.id)}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold transition-colors rounded-sm"
                    >
                      Comenzar evaluación
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {showChrome && examHistory.length > 0 && (
          <SlidingDrawerBox
            title="Historial reciente de evaluaciones"
            badge={`${examHistory.length} ${examHistory.length === 1 ? 'examen guardado' : 'exámenes guardados'} · Toca para ver veredicto`}
            icon={<ClipboardCheck className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
            defaultOpen={false}
            maxHeightClass="max-h-56"
          >
            <div className="divide-y divide-[#24344D]">
              {examHistory.slice(0, 12).map((ex) => {
                const isLevel =
                  ex.mode === 'level_assessment' || ex.modeKey === 'level_assessment:30';
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      if (isLevel) {
                        selectEvalTab('nivelacion');
                        resetScrollToTop();
                      } else {
                        updateViewMemory({ selectedSavedExamId: ex.id });
                      }
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium leading-snug break-words transition-colors">
                        {ex.modeLabel}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                        {new Date(ex.timestamp).toLocaleDateString('es-ES')} · {ex.correctCount}/
                        {ex.totalQuestions} · {ex.elapsedSec} s
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-tabular font-bold text-[#38BDF8]">
                        {ex.percentage}%
                      </span>
                      <span className="text-[11px] text-[#BAE6FD] hidden sm:inline">
                        Ver veredicto
                      </span>
                      <ChevronRight
                        className="w-4 h-4 text-[#889DBB] group-hover:text-[#38BDF8] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </SlidingDrawerBox>
        )}
      </div>
    );
  }

  if (result) {
    const recommendations = generateStudyRecommendations(result.incorrectTopics);
    return (
      <div className="space-y-4">
        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="text-[#BAE6FD]">{result.modeLabel}</span>
                <span className="text-[#38BDF8]">
                  · {isNewRecord ? '¡Nuevo récord guardado!' : 'Puntuación guardada'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#EDF4FC]">Resultados de la Evaluación</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => startExam(result.mode)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nuevo intento</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] rounded-sm"
              >
                Cambiar modalidad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#24344D] bg-[#0B1220]">
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Correctas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
                {result.correctCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Incorrectas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E34F55]">
                {result.incorrectCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Calificación</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#BAE6FD]">
                {result.percentage}%
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#889DBB]">Tiempo empleado</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                {result.elapsedSec} s
              </div>
            </div>
          </div>

          <div className="p-4 space-y-1.5 bg-[#0F172A]">
            <h3 className="text-xs font-semibold text-[#BAE6FD]">Recomendaciones de estudio</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#EDF4FC]">
              {recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
            Revisión detallada y explicaciones
          </div>
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const ok = chosen === q.correctIndex;
            return (
              <div key={q.id} className="p-4 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="font-semibold text-[#EDF4FC] min-w-0 flex-1">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(() => {
                      const target = q.ecgParams
                        ? {
                            rhythmId: { ...DEFAULT_ECG_PARAMS, ...q.ecgParams }.rhythmId,
                            ecg500Id: undefined as string | undefined,
                          }
                        : resolveTopicSimulation(q.studyTopic);
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              if (target.ecg500Id) openEcg500InLibrary(target.ecg500Id);
                              else openRhythmInLibrary(target.rhythmId);
                            }}
                            className="px-2 py-1 bg-[#0B1220] border border-[#24344D] hover:border-[#BAE6FD] text-[#BAE6FD] text-[11px] font-medium inline-flex items-center gap-1 rounded-sm"
                          >
                            <BookOpen className="w-3 h-3" aria-hidden="true" />
                            <span>Estudiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startFocusedPractice({
                                rhythmIds: [target.rhythmId],
                                ecg500Ids: target.ecg500Id ? [target.ecg500Id] : undefined,
                                title: `Refuerzo · ${q.studyTopic}`,
                              })
                            }
                            className="px-2 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1 rounded-sm"
                          >
                            <Target className="w-3 h-3" aria-hidden="true" />
                            <span>Practicar</span>
                          </button>
                        </>
                      );
                    })()}
                    {q.ecgParams && (
                      <button
                        type="button"
                        onClick={() =>
                          loadEcgParamsInSimulator(
                            { ...DEFAULT_ECG_PARAMS, ...q.ecgParams },
                            q.studyTopic,
                            true
                          )
                        }
                        className="px-2 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] text-[11px] font-medium rounded-sm"
                      >
                        Simular patrón
                      </button>
                    )}
                    {ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" />
                    )}
                  </div>
                </div>
                <div className="text-[#889DBB]">
                  Tu respuesta:{' '}
                  <span className={ok ? 'text-[#20D69A] font-medium' : 'text-[#E34F55] font-medium'}>
                    {chosen !== undefined ? q.options[chosen] : 'Sin responder'}
                  </span>
                  {!ok && (
                    <>
                      {' · '}Respuesta correcta:{' '}
                      <span className="text-[#20D69A] font-medium">{q.options[q.correctIndex]}</span>
                    </>
                  )}
                </div>
                <p className="text-[#CBD9EC] leading-relaxed">{q.explanation}</p>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  const currentQ = questions[currentIdx];
  const remainingSec = modeMeta?.timeLimitSec ? Math.max(0, modeMeta.timeLimitSec - elapsedSec) : null;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="border border-[#24344D] bg-[#131E33] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug">{modeMeta?.title}</span>
          <span className="text-xs text-[#889DBB] font-mono-tabular shrink-0">
            · {currentIdx + 1}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
          <span className="inline-flex items-center gap-1 text-[#BAE6FD]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {remainingSec !== null ? `${remainingSec} s` : `${elapsedSec} s`}
          </span>
          {Object.keys(answers).length > 0 && (
            <button
              type="button"
              onClick={() => void finalizeExam(elapsedSec, true)}
              className="px-2 py-1 border border-[#38BDF8]/50 bg-[#38BDF8]/10 text-[#38BDF8] hover:bg-[#38BDF8]/20 rounded-sm"
            >
              Guardar y salir
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-2 py-1 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] rounded-sm"
          >
            Salir
          </button>
        </div>
      </div>

      {currentQ && (
        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-mono-tabular text-[#BAE6FD]">
              {currentQ.category} · {currentQ.difficulty}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">{currentQ.prompt}</h3>
          </div>

          {currentQ.ecgParams && (
            <div className="p-3 sm:p-4 bg-[#0B1220]">
              {currentQ.twelveLead ? (
                <Ecg12LeadView
                  key={currentQ.id}
                  params={applyNoisePreset({ ...DEFAULT_ECG_PARAMS, ...currentQ.ecgParams }, noisePreset)}
                  hideSummaryCards
                  settings={{
                    speedMmPerSec: 25,
                    gainMmPerMv: 10,
                    samplingRateHz: 500,
                    activeLead: currentQ.lead ?? 'II',
                    compareLead: null,
                    viewMode: 'twelve',
                    zoom: 1,
                    showGrid: true,
                    showCalibration: true,
                    caliperActive: false,
                    blindMode: Boolean(currentQ.hideHeartRate),
                    displayTheme,
                  }}
                />
              ) : (
                <MiniEcgStrip
                  params={currentQ.ecgParams}
                  lead={currentQ.lead ?? 'II'}
                  animate={!currentQ.staticStrip}
                  hideHeartRate={Boolean(currentQ.hideHeartRate)}
                  alignFirstRToGrid={Boolean(currentQ.alignFirstRToGrid)}
                  sixSecondMode={Boolean(currentQ.sixSecondMode)}
                  height={isMobile ? 128 : 156}
                  label={`DERIVACIÓN ${currentQ.lead ?? 'II'} · 25 mm/s · 10 mm/mV${currentQ.staticStrip ? ' · ESTÁTICO' : ''}`}
                />
              )}
            </div>
          )}

          <div className="p-4 sm:p-5 space-y-4">
            <div className="border border-[#24344D] divide-y divide-[#24344D]">
              {currentQ.options.map((opt, oIdx) => {
                const selected = answers[currentQ.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: oIdx }))}
                    className={`w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 text-xs sm:text-sm transition-colors ${
                      selected
                        ? 'bg-[#BAE6FD]/15 text-[#BAE6FD] font-medium'
                        : 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[42px] px-4 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] disabled:opacity-40 rounded-sm"
              >
                Anterior
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="min-h-[42px] px-5 py-2 bg-[#BAE6FD] text-[#061221] text-xs font-semibold rounded-sm"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => finalizeExam()}
                  className="min-h-[42px] px-5 py-2 bg-[#38BDF8] text-[#061221] text-xs font-semibold rounded-sm"
                >
                  Finalizar evaluación
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
