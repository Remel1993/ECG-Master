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

import { Ecg500TrainingPane } from './Ecg500TrainingPane';

export const EvaluationsView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const recordExamResult = useAppStore((s) => s.recordExamResult);
  const examHistory = useAppStore((s) => s.persisted.examHistory);
  const modeScores = useAppStore((s) => s.persisted.modeScores);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);

  const [evalTab, setEvalTab] = useState<'training500' | 'classic'>('training500');
  const [activeMode, setActiveMode] = useState<ExamModeId | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [result, setResult] = useState<ExamResultRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState(false);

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
        <section className="border border-[#192A37] bg-[#0A131A] p-3.5 sm:p-4 space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
              Centro de Entrenamiento y Evaluaciones ECG
            </h2>
            <p className="text-xs text-[#839BA8]">
              Practica con el archivo de 500 trazados en 6 modalidades clínicas o realiza exámenes estructurados del banco clásico. Todos los intentos se guardan en tu historial local.
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
            <button
              type="button"
              onClick={() => setEvalTab('training500')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border whitespace-nowrap shrink-0 transition-colors ${
                evalTab === 'training500'
                  ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                  : 'bg-[#050A0E] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              Entrenamiento 500 ECG (6 Modos)
            </button>
            <button
              type="button"
              onClick={() => setEvalTab('classic')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border whitespace-nowrap shrink-0 transition-colors ${
                evalTab === 'classic'
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#050A0E] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              Evaluaciones Clásicas ({EXAM_MODE_INFO.length} Modos)
            </button>
          </div>
        </section>

        {evalTab === 'training500' ? (
          <Ecg500TrainingPane />
        ) : (
          <div className="border border-[#192A37] bg-[#192A37] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-px">
            {EXAM_MODE_INFO.map((m) => {
              const saved = modeScores[`classic:${m.id}`];
              return (
                <div
                  key={m.id}
                  className="p-4 flex flex-col justify-between gap-3.5 bg-[#0A131A]"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[#E6EFF4]">{m.title}</div>
                    <p className="text-xs text-[#839BA8] leading-relaxed">{m.description}</p>
                  </div>
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
                      {m.questionCount} preguntas{m.timeLimitSec ? ` · Límite ${m.timeLimitSec} s` : ''}
                    </div>
                    {saved ? (
                      <div className="px-2.5 py-1.5 bg-[#050A0E] border border-[#192A37] flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span className="inline-flex items-center gap-1 text-[#00F068] font-semibold">
                          <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Mejor {saved.bestPercent}% ({saved.bestCorrect}/{saved.bestTotal})
                        </span>
                        <span className="text-[#839BA8]">
                          Últ. {saved.lastPercent}% · {saved.attempts}{' '}
                          {saved.attempts === 1 ? 'vez' : 'veces'}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] font-mono-tabular text-[#839BA8]/80">
                        Sin puntuación guardada
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => startExam(m.id)}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold transition-colors rounded-sm"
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
          <section className="border border-[#192A37] bg-[#0A131A] p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
              Historial reciente de evaluaciones
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#839BA8] border-b border-[#192A37]">
                  <tr>
                    <th className="py-2 pr-4">Modalidad</th>
                    <th className="py-2 pr-4">Aciertos</th>
                    <th className="py-2 pr-4">Porcentaje</th>
                    <th className="py-2">Tiempo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#192A37]">
                  {examHistory.slice(0, 6).map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-2 pr-4 text-[#E6EFF4] font-medium">{ex.modeLabel}</td>
                      <td className="py-2 pr-4 font-mono-tabular text-[#839BA8]">
                        {ex.correctCount}/{ex.totalQuestions}
                      </td>
                      <td className="py-2 pr-4 font-mono-tabular font-semibold text-[#00F068]">
                        {ex.percentage}%
                      </td>
                      <td className="py-2 font-mono-tabular text-[#839BA8]">{ex.elapsedSec} s</td>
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
        <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="text-[#38BDF8]">{result.modeLabel}</span>
                <span className="text-[#00F068]">
                  · {isNewRecord ? '¡Nuevo récord guardado!' : 'Puntuación guardada'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#E6EFF4]">Resultados de la Evaluación</h2>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => startExam(result.mode)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nuevo intento</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#E6EFF4] rounded-sm"
              >
                Cambiar modalidad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#192A37] bg-[#050A0E]">
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#839BA8]">Correctas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#00F068]">
                {result.correctCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#839BA8]">Incorrectas</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EF4444]">
                {result.incorrectCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#839BA8]">Calificación</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#38BDF8]">
                {result.percentage}%
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#839BA8]">Tiempo empleado</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E6EFF4]">
                {result.elapsedSec} s
              </div>
            </div>
          </div>

          <div className="p-4 space-y-1.5 bg-[#070E14]">
            <h3 className="text-xs font-semibold text-[#38BDF8]">Recomendaciones de estudio</h3>
            <ul className="list-disc pl-4 space-y-1 text-xs text-[#E6EFF4]">
              {recommendations.map((rec) => (
                <li key={rec}>{rec}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
            Revisión detallada y explicaciones
          </div>
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const ok = chosen === q.correctIndex;
            return (
              <div key={q.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-[#E6EFF4]">
                    {idx + 1}. {q.prompt}
                  </div>
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#00F068] shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                  )}
                </div>
                <div className="text-[#839BA8]">
                  Tu respuesta:{' '}
                  <span className={ok ? 'text-[#00F068]' : 'text-[#EF4444]'}>
                    {chosen !== undefined ? q.options[chosen] : 'Sin responder'}
                  </span>
                  {!ok && (
                    <>
                      {' · '}Respuesta correcta:{' '}
                      <span className="text-[#00F068]">{q.options[q.correctIndex]}</span>
                    </>
                  )}
                </div>
                <p className="text-[#D4E2EA] leading-relaxed">{q.explanation}</p>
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
      <div className="border border-[#192A37] bg-[#0A131A] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-[#00F068] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#E6EFF4] leading-snug">{modeMeta?.title}</span>
          <span className="text-xs text-[#839BA8] font-mono-tabular shrink-0">
            · {currentIdx + 1}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
          <span className="inline-flex items-center gap-1 text-[#38BDF8]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {remainingSec !== null ? `${remainingSec} s` : `${elapsedSec} s`}
          </span>
          {Object.keys(answers).length > 0 && (
            <button
              type="button"
              onClick={() => void finalizeExam(elapsedSec, true)}
              className="px-2 py-1 border border-[#00F068]/50 bg-[#00F068]/10 text-[#00F068] hover:bg-[#00F068]/20 rounded-sm"
            >
              Guardar y salir
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-2 py-1 border border-[#192A37] bg-[#050A0E] text-[#839BA8] hover:text-[#E6EFF4] rounded-sm"
          >
            Salir
          </button>
        </div>
      </div>

      {currentQ && (
        <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
          <div className="p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-mono-tabular text-[#38BDF8]">
              {currentQ.category} · {currentQ.difficulty}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">{currentQ.prompt}</h3>
          </div>

          {currentQ.ecgParams && (
            <div className="p-3 sm:p-4 bg-[#050A0E]">
              {currentQ.twelveLead ? (
                <Ecg12LeadView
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
            <div className="border border-[#192A37] divide-y divide-[#192A37]">
              {currentQ.options.map((opt, oIdx) => {
                const selected = answers[currentQ.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: oIdx }))}
                    className={`w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 text-xs sm:text-sm transition-colors ${
                      selected
                        ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-medium'
                        : 'bg-[#050A0E] text-[#E6EFF4] hover:bg-[#0F1B24]'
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
                className="min-h-[42px] px-4 py-2 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#E6EFF4] disabled:opacity-40 rounded-sm"
              >
                Anterior
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="min-h-[42px] px-5 py-2 bg-[#38BDF8] text-[#041008] text-xs font-semibold rounded-sm"
                >
                  Siguiente
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => finalizeExam()}
                  className="min-h-[42px] px-5 py-2 bg-[#00F068] text-[#041008] text-xs font-semibold rounded-sm"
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
