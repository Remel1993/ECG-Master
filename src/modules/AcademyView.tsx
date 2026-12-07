import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, BookOpen, CheckCircle2, ChevronRight } from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ACADEMY_LESSONS } from '../data/academy';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { AcademyLesson } from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';

const LEVELS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];
type LearningTrack = 'all' | 'principiante' | 'intermedio' | 'avanzado';

export const AcademyView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const [learningTrack, setLearningTrack] = useState<LearningTrack>('all');
  const [activeLevel, setActiveLevel] = useState<1 | 2 | 3 | 4 | 5>(1);
  const lessonsInLevel = useMemo(
    () => ACADEMY_LESSONS.filter((l) => l.level === activeLevel),
    [activeLevel]
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(ACADEMY_LESSONS[0].id);
  const [selectedExampleIdx, setSelectedExampleIdx] = useState<number>(0);
  const [mobileShowLesson, setMobileShowLesson] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedLesson, setSubmittedLesson] = useState<string | null>(null);

  const completedLessons = useAppStore((s) => s.persisted.completedLessons);
  const lessonScores = useAppStore((s) => s.persisted.lessonScores);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [activeLevel, selectedLessonId, mobileShowLesson, learningTrack]);

  const activeLesson: AcademyLesson = useMemo(() => {
    return (
      lessonsInLevel.find((l) => l.id === selectedLessonId) ??
      lessonsInLevel[0] ??
      ACADEMY_LESSONS[0]
    );
  }, [lessonsInLevel, selectedLessonId]);

  const activeExample = useMemo(() => {
    const list = activeLesson.examples;
    if (list && list.length > 0) {
      return list[Math.min(selectedExampleIdx, list.length - 1)];
    }
    return null;
  }, [activeLesson, selectedExampleIdx]);

  const displayedParams = activeExample?.params ?? activeLesson.rhythmExample;
  const displayedLead = activeExample?.lead ?? activeLesson.leadExample ?? 'II';
  const displayedTip = activeExample?.note ?? activeLesson.interactiveTip;

  const handleSelectLevel = (lvl: 1 | 2 | 3 | 4 | 5) => {
    setActiveLevel(lvl);
    const first = ACADEMY_LESSONS.find((l) => l.level === lvl);
    if (first) {
      setSelectedLessonId(first.id);
      setSelectedExampleIdx(0);
      setSubmittedLesson(null);
      setAnswers({});
      setMobileShowLesson(false);
    }
  };

  const handleSubmitQuiz = async () => {
    const qs = activeLesson.questions;
    let correct = 0;
    qs.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct++;
    });
    const score = Math.round((correct / qs.length) * 100);
    setSubmittedLesson(activeLesson.id);
    await completeLesson(activeLesson.id, score);
  };

  const totalQuestions = useMemo(
    () => ACADEMY_LESSONS.reduce((sum, l) => sum + l.questions.length, 0),
    []
  );

  const isCompleted = completedLessons.includes(activeLesson.id);
  const allAnswered = activeLesson.questions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* 5-Level Selector Strip */}
      <section className={`border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
              Academia ECG · Programa en 5 Niveles y Rutas de Aprendizaje
            </h2>
            <p className="text-xs text-[#839BA8]">
              Elige tu ruta (Principiante, Intermedio o Avanzado), analiza los trazados sintéticos y aprueba cada módulo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
              {(
                [
                  { id: 'all', label: 'Todos', targetLvl: 1 },
                  { id: 'principiante', label: 'Principiante', targetLvl: 1 },
                  { id: 'intermedio', label: 'Intermedio', targetLvl: 3 },
                  { id: 'avanzado', label: 'Avanzado', targetLvl: 4 },
                ] as const
              ).map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    setLearningTrack(track.id);
                    handleSelectLevel(track.targetLvl);
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    learningTrack === track.id
                      ? 'bg-[#0F1B24] text-[#38BDF8]'
                      : 'text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {track.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono-tabular text-[#00F068]">
              {completedLessons.length} / {ACADEMY_LESSONS.length} módulos · {totalQuestions} preguntas
            </div>
          </div>
        </div>

        <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 divide-x divide-[#192A37] bg-[#070E14]">
          {LEVELS.map((lvl) => {
            const labelMap: Record<number, string> = {
              1: 'Nivel 1 · Fundamentos',
              2: 'Nivel 2 · Básica',
              3: 'Nivel 3 · Intermedio',
              4: 'Nivel 4 · Avanzado',
              5: 'Nivel 5 · Experto',
            };
            const lvlLessons = ACADEMY_LESSONS.filter((l) => l.level === lvl);
            const lvlDone = lvlLessons.filter((l) => completedLessons.includes(l.id)).length;
            const active = activeLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleSelectLevel(lvl)}
                className={`min-h-[42px] px-3.5 py-2.5 text-xs font-medium text-left transition-colors whitespace-nowrap shrink-0 flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#0F1B24] text-[#00F068] border-b-2 border-b-[#00F068]'
                    : 'text-[#839BA8] hover:text-[#E6EFF4] hover:bg-[#0A131A]'
                }`}
              >
                <span>{labelMap[lvl]}</span>
                <span className="text-[10px] font-mono-tabular opacity-80">
                  {lvlDone}/{lvlLessons.length}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37] items-stretch">
        {/* Lessons in Level */}
        <div className={`lg:col-span-4 divide-y divide-[#192A37] bg-[#070E14] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
          {lessonsInLevel.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            const active = activeLesson.id === lesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  setSelectedLessonId(lesson.id);
                  setSelectedExampleIdx(0);
                  setSubmittedLesson(null);
                  setAnswers({});
                  setMobileShowLesson(true);
                }}
                className={`w-full text-left p-4 transition-colors flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-[#0F1B24] lg:border-l-2 lg:border-l-[#00F068]'
                    : 'hover:bg-[#0A131A]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#38BDF8]">
                      {lesson.durationMin} min · {lesson.questions.length} preg.
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#00F068]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {lessonScores[lesson.id] ?? 100}%
                      </span>
                    )}
                  </div>
                  <div className={`text-sm font-semibold ${active ? 'text-[#00F068]' : 'text-[#E6EFF4]'}`}>
                    {lesson.title}
                  </div>
                  <p className="text-xs text-[#839BA8] leading-relaxed">{lesson.summary}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#839BA8] shrink-0 lg:hidden" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Active Lesson Content */}
        <article className={`lg:col-span-8 divide-y divide-[#192A37] ${mobileShowLesson ? 'block' : 'hidden lg:block'}`}>
          <div className="lg:hidden px-3 py-2.5 bg-[#070E14] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowLesson(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#E6EFF4] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Lecciones</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#38BDF8]">
              {activeLesson.levelName}
            </span>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-mono-tabular text-[#38BDF8]">{activeLesson.levelName}</div>
              <h3 className="text-lg sm:text-xl font-bold text-[#E6EFF4] mt-0.5">{activeLesson.title}</h3>
            </div>
            {displayedParams.rhythmId && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => openRhythmInLibrary(displayedParams.rhythmId!)}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 bg-[#050A0E] hover:bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#38BDF8] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ficha en Biblioteca</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateMonitorSettings({ activeLead: displayedLead });
                    loadRhythmInSimulator(displayedParams.rhythmId!, true);
                  }}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-medium text-[#00F068] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Practicar en Simulador</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 bg-[#050A0E] space-y-2.5">
            {activeLesson.examples && activeLesson.examples.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
                <span className="text-[10px] font-mono-tabular text-[#839BA8] shrink-0 mr-1">
                  EJEMPLOS ({activeLesson.examples.length}):
                </span>
                {activeLesson.examples.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExampleIdx(idx)}
                    className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                      selectedExampleIdx === idx
                        ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                        : 'bg-[#070E14] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            )}

            <MiniEcgStrip
              params={displayedParams}
              lead={displayedLead}
              animate
              height={isMobile ? 115 : 140}
              durationSec={4.0}
              label={`EJEMPLO SINTÉTICO · DERIVACIÓN ${displayedLead}${activeExample?.sourceRef ? ` · ${activeExample.sourceRef}` : ''}`}
            />
            <p className="text-xs text-[#38BDF8]">{displayedTip}</p>
          </div>

          <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm leading-relaxed">
            {activeLesson.explanation.map((p) => (
              <p key={p} className="text-[#D4E2EA]">
                {p}
              </p>
            ))}
            <div className="text-[11px] font-mono-tabular text-[#839BA8] pt-1">
              Referencia: {activeLesson.reference}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#192A37] text-xs">
            <div className="p-4 space-y-1">
              <div className="font-semibold text-[#00F068]">Criterio / Fórmula clave</div>
              <p className="font-mono-tabular text-[#E6EFF4] leading-relaxed">
                {activeLesson.keyFormulaOrCriteria}
              </p>
            </div>
            <div className="p-4 space-y-1">
              <div className="font-semibold text-[#38BDF8]">Ejemplo clínico educativo</div>
              <p className="text-[#839BA8] leading-relaxed">{activeLesson.clinicalExample}</p>
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#070E14] space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#E6EFF4] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
                <span>Evaluación de la lección</span>
              </h4>
              {isCompleted && (
                <span className="text-xs font-mono-tabular text-[#00F068] font-medium">
                  Aprobada ({lessonScores[activeLesson.id] ?? 100}%)
                </span>
              )}
            </div>

            {activeLesson.questions.map((q, qIdx) => {
              const chosen = answers[q.id];
              const isSubmitted = submittedLesson === activeLesson.id;
              return (
                <div key={q.id} className="border border-[#192A37] bg-[#0A131A] p-3.5 sm:p-4 space-y-2.5">
                  <div className="text-xs sm:text-sm font-medium text-[#E6EFF4]">
                    {qIdx + 1}. {q.prompt}
                  </div>
                  {q.rhythmPreview && (
                    <MiniEcgStrip
                      params={q.rhythmPreview}
                      lead={q.lead ?? 'II'}
                      animate={!q.staticStrip}
                      hideHeartRate={Boolean(q.hideHeartRate)}
                      alignFirstRToGrid={Boolean(q.alignFirstRToGrid)}
                      sixSecondMode={Boolean(q.sixSecondMode)}
                      height={isMobile ? 118 : 144}
                      label={`DERIVACIÓN ${q.lead ?? 'II'} · 25 mm/s · 10 mm/mV${q.staticStrip ? ' · ESTÁTICO' : ''}`}
                    />
                  )}
                  <div className="border border-[#192A37] divide-y divide-[#192A37]">
                    {q.options.map((opt, oIdx) => {
                      let btnClass = 'bg-[#050A0E] text-[#E6EFF4] hover:bg-[#0F1B24]';
                      if (isSubmitted) {
                        if (oIdx === q.correctIndex) {
                          btnClass = 'bg-[#00F068]/15 text-[#00F068]';
                        } else if (chosen === oIdx) {
                          btnClass = 'bg-[#EF4444]/15 text-[#EF4444]';
                        }
                      } else if (chosen === oIdx) {
                        btnClass = 'bg-[#38BDF8]/15 text-[#38BDF8] font-medium';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs transition-colors ${btnClass}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isSubmitted && (
                    <p className="text-xs text-[#839BA8] pt-1">{q.explanation}</p>
                  )}
                </div>
              );
            })}

            {submittedLesson !== activeLesson.id ? (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleSubmitQuiz}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#00F068] text-[#041008] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[#19F87C] text-xs font-semibold transition-colors rounded-sm"
              >
                Calificar y registrar lección
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSubmittedLesson(null);
                  setAnswers({});
                }}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-medium text-[#38BDF8] transition-colors rounded-sm"
              >
                Reintentar evaluación ({activeLesson.questions.length} preguntas)
              </button>
            )}
          </div>
        </article>
      </div>
    </div>
  );
};
