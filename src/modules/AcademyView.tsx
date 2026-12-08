import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, BookOpen, CheckCircle2, ChevronRight, HeartPulse } from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalAnatomyAtlas } from '../components/ui/ClinicalAnatomyAtlas';
import { ACADEMY_LESSONS } from '../data/academy';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { AcademyLesson } from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

const LEVELS: Array<1 | 2 | 3 | 4 | 5> = [1, 2, 3, 4, 5];
type LearningTrack = 'all' | 'principiante' | 'intermedio' | 'avanzado';

export const AcademyView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);
  const [academyView, setAcademyView] = useState<'lessons' | 'atlas'>(
    () => viewMemory.academyView ?? 'lessons'
  );
  const [learningTrack, setLearningTrack] = useState<LearningTrack>('all');
  const [activeLevel, setActiveLevel] = useState<1 | 2 | 3 | 4 | 5>(() => viewMemory.academyLevel ?? 1);
  const lessonsInLevel = useMemo(
    () => ACADEMY_LESSONS.filter((l) => l.level === activeLevel),
    [activeLevel]
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => viewMemory.academyLessonId ?? ACADEMY_LESSONS[0].id
  );
  const [selectedExampleIdx, setSelectedExampleIdx] = useState<number>(0);
  const [mobileShowLesson, setMobileShowLesson] = useState<boolean>(() =>
    Boolean(viewMemory.academyMobileShowLesson)
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedLesson, setSubmittedLesson] = useState<string | null>(null);

  const completedLessons = useAppStore((s) => s.persisted.completedLessons);
  const lessonScores = useAppStore((s) => s.persisted.lessonScores);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);

  useEffect(() => {
    updateViewMemory({
      academyView,
      academyLevel: activeLevel,
      academyLessonId: selectedLessonId,
      academyMobileShowLesson: mobileShowLesson,
    });
    if (mobileShowLesson || academyView === 'atlas') {
      notifySubViewPushed();
    }
  }, [academyView, activeLevel, selectedLessonId, mobileShowLesson, updateViewMemory]);

  useBackInterceptor(() => {
    if (academyView === 'atlas') {
      setAcademyView('lessons');
      return true;
    }
    if (mobileShowLesson) {
      setMobileShowLesson(false);
      return true;
    }
    return false;
  });

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [academyView, activeLevel, selectedLessonId, mobileShowLesson, learningTrack]);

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
      {/* Academy Workspace Toggle: Lecciones vs Atlas Anatómico */}
      <nav
        aria-label="Vistas de Academia ECG"
        className={`border border-[#263B35] bg-[#13201D] p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap ${
          mobileShowLesson && academyView === 'lessons' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={() => setAcademyView('lessons')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
            academyView === 'lessons'
              ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          Programa en 5 Niveles ({ACADEMY_LESSONS.length})
        </button>
        <button
          type="button"
          onClick={() => setAcademyView('atlas')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
            academyView === 'atlas'
              ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5" aria-hidden="true" />
          Atlas Anatómico (Electrodos y Conducción)
        </button>
      </nav>

      {academyView === 'atlas' ? (
        <ClinicalAnatomyAtlas />
      ) : (
        <>
      {/* 5-Level Selector Strip */}
      <section className={`border border-[#263B35] bg-[#192824] divide-y divide-[#263B35] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Academia ECG · Programa en 5 Niveles y Rutas de Aprendizaje
            </h2>
            <p className="text-xs text-[#8FA89F]">
              Elige tu ruta (Principiante, Intermedio o Avanzado), analiza los trazados sintéticos y aprueba cada módulo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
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
                      ? 'bg-[#1F322D] text-[#B8F3D9]'
                      : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {track.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono-tabular text-[#20D69A]">
              {completedLessons.length} / {ACADEMY_LESSONS.length} módulos · {totalQuestions} preguntas
            </div>
          </div>
        </div>

        <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 divide-x divide-[#263B35] bg-[#13201D]">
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
                    ? 'bg-[#1F322D] text-[#20D69A] border-b-2 border-b-[#20D69A]'
                    : 'text-[#8FA89F] hover:text-[#EAF3EF] hover:bg-[#192824]'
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

      <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35] items-stretch">
        {/* Lessons in Level */}
        <div className={`lg:col-span-4 divide-y divide-[#263B35] bg-[#13201D] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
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
                    ? 'bg-[#1F322D] lg:border-l-2 lg:border-l-[#20D69A]'
                    : 'hover:bg-[#192824]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#B8F3D9]">
                      {lesson.durationMin} min · {lesson.questions.length} preguntas
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#20D69A]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {lessonScores[lesson.id] ?? 100}%
                      </span>
                    )}
                  </div>
                  <div className={`text-sm font-semibold ${active ? 'text-[#20D69A]' : 'text-[#EAF3EF]'}`}>
                    {lesson.title}
                  </div>
                  <p className="text-xs text-[#8FA89F] leading-relaxed">{lesson.summary}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8FA89F] shrink-0 lg:hidden" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Active Lesson Content */}
        <article className={`lg:col-span-8 divide-y divide-[#263B35] ${mobileShowLesson ? 'block' : 'hidden lg:block'}`}>
          <div className="lg:hidden px-3 py-2.5 bg-[#13201D] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowLesson(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#B8F3D9]" />
              <span>Lecciones</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#B8F3D9]">
              {activeLesson.levelName}
            </span>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-mono-tabular text-[#B8F3D9]">{activeLesson.levelName}</div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EAF3EF] mt-0.5">{activeLesson.title}</h3>
            </div>
            {displayedParams.rhythmId && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => openRhythmInLibrary(displayedParams.rhythmId!)}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 bg-[#101A18] hover:bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#B8F3D9] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm"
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
                  className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#20D69A] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Practicar en Simulador</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 bg-[#101A18] space-y-2.5">
            {activeLesson.examples && activeLesson.examples.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
                <span className="text-[10px] font-mono-tabular text-[#8FA89F] shrink-0 mr-1">
                  EJEMPLOS ({activeLesson.examples.length}):
                </span>
                {activeLesson.examples.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExampleIdx(idx)}
                    className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                      selectedExampleIdx === idx
                        ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                        : 'bg-[#13201D] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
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
              label={`Trazado de ejemplo · Derivación ${displayedLead}${activeExample?.sourceRef ? ` · ${activeExample.sourceRef}` : ''}`}
            />
            <p className="text-xs text-[#B8F3D9] leading-relaxed">{displayedTip}</p>
          </div>

          <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm leading-relaxed">
            {activeLesson.explanation.map((p) => (
              <p key={p} className="text-[#CFE0D9]">
                {p}
              </p>
            ))}
            <div className="text-[11px] text-[#8FA89F] pt-1">
              Referencia bibliográfica: {activeLesson.reference}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#263B35] text-xs">
            <div className="p-4 space-y-1.5">
              <div className="font-semibold text-[#20D69A]">Idea clave para recordar</div>
              <p className="text-[#EAF3EF] leading-relaxed">
                {activeLesson.keyFormulaOrCriteria}
              </p>
            </div>
            <div className="p-4 space-y-1.5">
              <div className="font-semibold text-[#B8F3D9]">Aplicación clínica práctica</div>
              <p className="text-[#8FA89F] leading-relaxed">{activeLesson.clinicalExample}</p>
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-[#13201D] space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#EAF3EF] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
                <span>Evaluación de la lección</span>
              </h4>
              {isCompleted && (
                <span className="text-xs font-mono-tabular text-[#20D69A] font-medium">
                  Aprobada ({lessonScores[activeLesson.id] ?? 100}%)
                </span>
              )}
            </div>

            {activeLesson.questions.map((q, qIdx) => {
              const chosen = answers[q.id];
              const isSubmitted = submittedLesson === activeLesson.id;
              return (
                <div key={q.id} className="border border-[#263B35] bg-[#192824] p-3.5 sm:p-4 space-y-2.5">
                  <div className="text-xs sm:text-sm font-medium text-[#EAF3EF]">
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
                      label={`Derivación ${q.lead ?? 'II'} (25 mm/s, 10 mm/mV)${q.staticStrip ? ' · Tira fija' : ''}`}
                    />
                  )}
                  <div className="border border-[#263B35] divide-y divide-[#263B35]">
                    {q.options.map((opt, oIdx) => {
                      let btnClass = 'bg-[#101A18] text-[#EAF3EF] hover:bg-[#1F322D]';
                      if (isSubmitted) {
                        if (oIdx === q.correctIndex) {
                          btnClass = 'bg-[#20D69A]/15 text-[#20D69A]';
                        } else if (chosen === oIdx) {
                          btnClass = 'bg-[#E34F55]/15 text-[#E34F55]';
                        }
                      } else if (chosen === oIdx) {
                        btnClass = 'bg-[#B8F3D9]/15 text-[#B8F3D9] font-medium';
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
                    <p className="text-xs text-[#8FA89F] pt-1">{q.explanation}</p>
                  )}
                </div>
              );
            })}

            {submittedLesson !== activeLesson.id ? (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleSubmitQuiz}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#20D69A] text-[#071611] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[#2CE2A6] text-xs font-semibold transition-colors rounded-sm"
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
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#B8F3D9] transition-colors rounded-sm"
              >
                Reintentar evaluación ({activeLesson.questions.length} preguntas)
              </button>
            )}
          </div>
        </article>
      </div>
        </>
      )}
    </div>
  );
};
