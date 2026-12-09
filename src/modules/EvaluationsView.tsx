import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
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

import { ECG_500_CATEGORIES } from '../data/ecg500/categories';
import { Ecg500TrainingPane } from './Ecg500TrainingPane';

const ECG_CATALOG_TOTAL = ECG_500_CATEGORIES.reduce((acc, c) => acc + c.targetCount, 0);

export const EvaluationsView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const recordExamResult = useAppStore((s) => s.recordExamResult);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const examHistory = useAppStore((s) => s.persisted.examHistory);
  const modeScores = useAppStore((s) => s.persisted.modeScores);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const pendingTraining500Mode = useAppStore((s) => s.pendingTraining500Mode);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);

  const [evalTab, setEvalTab] = useState<'training500' | 'classic'>(
    () => viewMemory.evalTab ?? 'training500'
  );
  const [evalTabHistory, setEvalTabHistory] = useState<Array<'training500' | 'classic'>>([]);
  const [activeMode, setActiveMode] = useState<ExamModeId | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [result, setResult] = useState<ExamResultRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const prevEvalTabRef = useRef<'training500' | 'classic'>(evalTab);
  const isPoppingEvalTabRef = useRef(false);

  useEffect(() => {
    updateViewMemory({ evalTab });
    if (prevEvalTabRef.current !== evalTab) {
      if (!isPoppingEvalTabRef.current) {
        setEvalTabHistory((h) => [...h.slice(-9), prevEvalTabRef.current]);
        notifySubViewPushed();
      }
      isPoppingEvalTabRef.current = false;
      prevEvalTabRef.current = evalTab;
    }
  }, [evalTab, updateViewMemory]);

  useEffect(() => {
    if (activeMode) {
      notifySubViewPushed();
    }
  }, [activeMode]);

  useBackInterceptor(() => {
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
      isPoppingEvalTabRef.current = true;
      setEvalTab(prevTab);
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (pendingTraining500Mode) {
      setActiveMode(null);
      setResult(null);
      setEvalTab('training500');
    }
  }, [pendingTraining500Mode]);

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
  }, [activeMode, currentIdx, result, evalTab]);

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
    return (
      <div className="space-y-3 sm:space-y-4">
        <section className="border border-[#263B35] bg-[#192824] p-3.5 sm:p-4 space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Centro de Entrenamiento y Evaluaciones ECG
            </h2>
            <p className="text-xs text-[#8FA89F]">
              Practica con el archivo de {ECG_CATALOG_TOTAL} trazados en 6 modalidades clínicas o realiza exámenes estructurados del banco clásico. Todos los intentos se guardan en tu historial local.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            <button
              type="button"
              onClick={() => setEvalTab('training500')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border whitespace-nowrap shrink-0 transition-colors ${
                evalTab === 'training500'
                  ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              Entrenamiento {ECG_CATALOG_TOTAL} ECG (6 Modos)
            </button>
            <button
              type="button"
              onClick={() => setEvalTab('classic')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border whitespace-nowrap shrink-0 transition-colors ${
                evalTab === 'classic'
                  ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              Evaluaciones Clásicas ({EXAM_MODE_INFO.length} Modos)
            </button>
          </div>
        </section>

        {evalTab === 'training500' ? (
          <Ecg500TrainingPane />
        ) : (
          <div className="border border-[#263B35] bg-[#263B35] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px">
            {EXAM_MODE_INFO.map((m) => {
              const saved = modeScores[`classic:${m.id}`];
              return (
                <div
                  key={m.id}
                  className="p-4 flex flex-col justify-between gap-3.5 bg-[#192824]"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#EAF3EF]">{m.title}</div>
                    <p className="text-xs text-[#8FA89F] leading-relaxed">{m.description}</p>
                  </div>
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono-tabular text-[#B8F3D9]">
                      {m.questionCount} preguntas{m.timeLimitSec ? ` · Límite ${m.timeLimitSec} s` : ''}
                    </div>
                    {saved ? (
                      <div className="px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span className="inline-flex items-center gap-1 text-[#20D69A] font-semibold">
                          <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Mejor {saved.bestPercent}% ({saved.bestCorrect}/{saved.bestTotal})
                        </span>
                        <span className="text-[#8FA89F]">
                          Últ. {saved.lastPercent}% · {saved.attempts}{' '}
                          {saved.attempts === 1 ? 'vez' : 'veces'}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] font-mono-tabular text-[#8FA89F]/80">
                        Sin puntuación guardada
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => startExam(m.id)}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold transition-colors rounded-sm"
                    >
                      Comenzar evaluación
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {examHistory.length > 0 && (
          <section className="border border-[#263B35] bg-[#192824] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
              Historial reciente de evaluaciones
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#8FA89F] border-b border-[#263B35]">
                  <tr>
                    <th className="py-2 pr-4">Modalidad</th>
                    <th className="py-2 pr-4">Aciertos</th>
                    <th className="py-2 pr-4">Porcentaje</th>
                    <th className="py-2">Tiempo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263B35]">
                  {examHistory.slice(0, 6).map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-2 pr-4 text-[#EAF3EF] font-medium">{ex.modeLabel}</td>
                      <td className="py-2 pr-4 font-mono-tabular text-[#8FA89F]">
                        {ex.correctCount}/{ex.totalQuestions}
                      </td>
                      <td className="py-2 pr-4 font-mono-tabular font-semibold text-[#20D69A]">
                        {ex.percentage}%
                      </td>
                      <td className="py-2 font-mono-tabular text-[#8FA89F]">{ex.elapsedSec} s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    );
  }

  if (result) {
    const recommendations = generateStudyRecommendations(result.incorrectTopics);
    return (
      <div className="space-y-4">
        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="text-[#B8F3D9]">{result.modeLabel}</span>
                <span className="text-[#20D69A]">
                  · {isNewRecord ? '¡Nuevo récord guardado!' : 'Puntuación guardada'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#EAF3EF]">Resultados de la Evaluación</h2>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => startExam(result.mode)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nuevo intento</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] rounded-sm"
              >
                Cambiar modalidad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#263B35] bg-[#101A18]">
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Correctas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
                {result.correctCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Incorrectas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E34F55]">
                {result.incorrectCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Calificación</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#B8F3D9]">
                {result.percentage}%
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Tiempo empleado</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EAF3EF]">
                {result.elapsedSec} s
              </div>
            </div>
          </div>

          <div className="p-4 space-y-1.5 bg-[#13201D]">
            <h3 className="text-xs font-semibold text-[#B8F3D9]">Recomendaciones de estudio</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#EAF3EF]">
              {recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
            Revisión detallada y explicaciones
          </div>
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const ok = chosen === q.correctIndex;
            return (
              <div key={q.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-[#EAF3EF]">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                        className="px-2 py-1 bg-[#1F322D] border border-[#263B35] hover:border-[#20D69A] text-[#20D69A] text-[11px] font-medium rounded-sm"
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
                <div className="text-[#8FA89F]">
                  Tu respuesta:{' '}
                  <span className={ok ? 'text-[#20D69A]' : 'text-[#E34F55]'}>
                    {chosen !== undefined ? q.options[chosen] : 'Sin responder'}
                  </span>
                  {!ok && (
                    <>
                      {' · '}Respuesta correcta:{' '}
                      <span className="text-[#20D69A]">{q.options[q.correctIndex]}</span>
                    </>
                  )}
                </div>
                <p className="text-[#CFE0D9] leading-relaxed">{q.explanation}</p>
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
      <div className="border border-[#263B35] bg-[#192824] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#EAF3EF] leading-snug">{modeMeta?.title}</span>
          <span className="text-xs text-[#8FA89F] font-mono-tabular shrink-0">
            · {currentIdx + 1}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
          <span className="inline-flex items-center gap-1 text-[#B8F3D9]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {remainingSec !== null ? `${remainingSec} s` : `${elapsedSec} s`}
          </span>
          {Object.keys(answers).length > 0 && (
            <button
              type="button"
              onClick={() => void finalizeExam(elapsedSec, true)}
              className="px-2 py-1 border border-[#20D69A]/50 bg-[#20D69A]/10 text-[#20D69A] hover:bg-[#20D69A]/20 rounded-sm"
            >
              Guardar y salir
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-2 py-1 border border-[#263B35] bg-[#101A18] text-[#8FA89F] hover:text-[#EAF3EF] rounded-sm"
          >
            Salir
          </button>
        </div>
      </div>

      {currentQ && (
        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-mono-tabular text-[#B8F3D9]">
              {currentQ.category} · {currentQ.difficulty}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">{currentQ.prompt}</h3>
          </div>

          {currentQ.ecgParams && (
            <div className="p-3 sm:p-4 bg-[#101A18]">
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
            <div className="border border-[#263B35] divide-y divide-[#263B35]">
              {currentQ.options.map((opt, oIdx) => {
                const selected = answers[currentQ.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: oIdx }))}
                    className={`w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 text-xs sm:text-sm transition-colors ${
                      selected
                        ? 'bg-[#B8F3D9]/15 text-[#B8F3D9] font-medium'
                        : 'bg-[#101A18] text-[#EAF3EF] hover:bg-[#1F322D]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[42px] px-4 py-2 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] disabled:opacity-40 rounded-sm"
              >
                Anterior
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="min-h-[42px] px-5 py-2 bg-[#B8F3D9] text-[#071611] text-xs font-semibold rounded-sm"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => finalizeExam()}
                  className="min-h-[42px] px-5 py-2 bg-[#20D69A] text-[#071611] text-xs font-semibold rounded-sm"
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
