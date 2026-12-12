import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, BookOpen, CheckCircle2, ChevronRight, ClipboardCheck, HeartPulse, XCircle } from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalAnatomyAtlas } from '../components/ui/ClinicalAnatomyAtlas';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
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

  const selectedLessonBtnRef = useRef<HTMLButtonElement | null>(null);
  const savedListScrollYRef = useRef<number>(0);
  const prevMobileShowLessonRef = useRef<boolean>(mobileShowLesson);
  const prevAcademyViewRef = useRef<'lessons' | 'atlas'>(academyView);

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
    const viewChanged = prevAcademyViewRef.current !== academyView;
    const prevMobile = prevMobileShowLessonRef.current;
    prevAcademyViewRef.current = academyView;
    prevMobileShowLessonRef.current = mobileShowLesson;

    if (viewChanged) {
      resetScrollToTop();
      return;
    }

    if (prevMobile && !mobileShowLesson) {
      if (typeof window !== 'undefined') {
        const targetY = savedListScrollYRef.current;
        window.requestAnimationFrame(() => {
          if (targetY > 0) {
            try {
              window.scrollTo({ top: targetY, left: 0, behavior: 'instant' as ScrollBehavior });
            } catch {
              window.scrollTo(0, targetY);
            }
          }
          const btn = selectedLessonBtnRef.current;
          if (btn) {
            const rect = btn.getBoundingClientRect();
            const outOfView = rect.top < 72 || rect.bottom > window.innerHeight - 76;
            if (targetY === 0 || outOfView) {
              btn.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
            }
          }
        });
      }
      return;
    }

    if (mobileShowLesson) {
      resetScrollToTop();
    }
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
        className={`rounded-xl border border-[#24344D] bg-[#0F172A] clinical-card p-1.5 flex flex-wrap items-center gap-1.5 ${
          mobileShowLesson && academyView === 'lessons' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <button
          type="button"
          onClick={() => setAcademyView('lessons')}
          className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors text-left leading-snug max-w-full inline-flex items-center gap-1.5 ${
            academyView === 'lessons'
              ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Programa en 5 Niveles ({ACADEMY_LESSONS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setAcademyView('atlas')}
          className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors text-left leading-snug max-w-full inline-flex items-center gap-1.5 ${
            academyView === 'atlas'
              ? 'bg-[#2DD4BF]/15 border-[#2DD4BF] text-[#2DD4BF]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Atlas Anatómico (Electrodos y Conducción)</span>
        </button>
      </nav>

      {academyView === 'atlas' ? (
        <ClinicalAnatomyAtlas />
      ) : (
        <>
      {/* 5-Level Selector Strip */}
      <section className={`rounded-xl border border-[#24344D] bg-[#131E33] clinical-card overflow-hidden divide-y divide-[#24344D] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="w-8 h-8 rounded-md bg-[#E5B85C]/15 border border-[#E5B85C]/35 text-[#E5B85C] flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
                Academia ECG · Programa en 5 Niveles y Rutas de Aprendizaje
              </h2>
              <p className="text-xs text-[#889DBB]">
                Elige tu ruta (Principiante, Intermedio o Avanzado), analiza los trazados sintéticos y aprueba cada módulo.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="grid grid-cols-2 sm:inline-flex border border-[#24344D] bg-[#24344D] gap-px rounded-md overflow-hidden">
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
                  className={`px-2.5 py-1.5 text-[11px] font-medium text-center transition-colors ${
                    learningTrack === track.id
                      ? 'bg-[#1B2942] text-[#E5B85C] font-semibold'
                      : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  {track.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-mono-tabular text-[#E5B85C] font-semibold">
              {completedLessons.length} / {ACADEMY_LESSONS.length} módulos · {totalQuestions} preguntas
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-px bg-[#24344D]">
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
                className={`min-h-[42px] px-3 py-2 text-xs font-medium text-left transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#1B2942] text-[#E5B85C] border-b-2 border-b-[#E5B85C]'
                    : 'bg-[#0F172A] text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33]'
                }`}
              >
                <span className="leading-snug min-w-0 break-words">{labelMap[lvl]}</span>
                <span className="text-[10px] font-mono-tabular opacity-85 shrink-0">
                  {lvlDone}/{lvlLessons.length}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D] items-stretch">
        {/* Lessons in Level */}
        <div className={`lg:col-span-4 divide-y divide-[#24344D] bg-[#0F172A] ${mobileShowLesson ? 'hidden lg:block' : 'block'}`}>
          {lessonsInLevel.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            const active = activeLesson.id === lesson.id;
            return (
              <button
                key={lesson.id}
                ref={active ? selectedLessonBtnRef : undefined}
                type="button"
                onClick={() => {
                  if (!mobileShowLesson && typeof window !== 'undefined') {
                    savedListScrollYRef.current = window.scrollY;
                  }
                  setSelectedLessonId(lesson.id);
                  setSelectedExampleIdx(0);
                  setSubmittedLesson(null);
                  setAnswers({});
                  setMobileShowLesson(true);
                }}
                className={`w-full text-left p-4 transition-colors flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-[#1B2942]'
                    : 'hover:bg-[#131E33]'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                      {lesson.durationMin} min · {lesson.questions.length} preguntas
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[#20D69A]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {lessonScores[lesson.id] ?? 100}%
                      </span>
                    )}
                  </div>
                  <div className={`text-sm font-semibold ${active ? 'text-[#E5B85C]' : 'text-[#EDF4FC]'}`}>
                    {lesson.title}
                  </div>
                  <p className="text-xs text-[#889DBB] leading-relaxed">{lesson.summary}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#889DBB] shrink-0 lg:hidden" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Active Lesson Content */}
        <article className={`lg:col-span-8 divide-y divide-[#24344D] ${mobileShowLesson ? 'block' : 'hidden lg:block'}`}>
          <div className="lg:hidden sticky top-12 z-20 px-3 py-2 bg-[#0F172A]/95 backdrop-blur border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowLesson(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-xs font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-sm min-w-0 max-w-full"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span>Volver a lecciones</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#BAE6FD]">
              {activeLesson.levelName}
            </span>
          </div>

          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-mono-tabular text-[#BAE6FD]">{activeLesson.levelName}</div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EDF4FC] mt-0.5">{activeLesson.title}</h3>
            </div>
            {displayedParams.rhythmId && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => openRhythmInLibrary(displayedParams.rhythmId!)}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 bg-[#0B1220] hover:bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#BAE6FD] inline-flex items-center justify-center gap-1.5 text-center leading-tight rounded-sm"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Ficha en Biblioteca</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateMonitorSettings({ activeLead: displayedLead });
                    loadRhythmInSimulator(displayedParams.rhythmId!, true);
                  }}
                  className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#38BDF8] inline-flex items-center justify-center gap-1.5 text-center leading-tight rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Practicar en Simulador</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 bg-[#0B1220] space-y-2.5">
            {activeLesson.examples && activeLesson.examples.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular text-[#889DBB] shrink-0 mr-1">
                  EJEMPLOS ({activeLesson.examples.length}):
                </span>
                {activeLesson.examples.map((ex, idx) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExampleIdx(idx)}
                    className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors text-left leading-snug max-w-full rounded-sm ${
                      selectedExampleIdx === idx
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0F172A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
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
            <p className="text-xs text-[#BAE6FD] leading-relaxed">{displayedTip}</p>
          </div>

          <div className="p-3.5 sm:p-4 space-y-3 bg-[#0F172A]">
            <SlidingDrawerBox
              title="Explicación detallada, idea clave y aplicación clínica"
              badge={`${activeLesson.durationMin} min · ${activeLesson.reference}`}
              icon={<BookOpen className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
              defaultOpen
              maxHeightClass="max-h-[460px]"
            >
              <div className="divide-y divide-[#24344D]">
                <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm leading-relaxed">
                  {activeLesson.explanation.map((p) => (
                    <p key={p} className="text-[#CBD9EC]">
                      {p}
                    </p>
                  ))}
                  <div className="text-[11px] text-[#889DBB] pt-1">
                    Referencia bibliográfica: {activeLesson.reference}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#24344D] text-xs bg-[#131E33]">
                  <div className="p-4 space-y-1.5">
                    <div className="font-semibold text-[#38BDF8]">Idea clave para recordar</div>
                    <p className="text-[#EDF4FC] leading-relaxed">
                      {activeLesson.keyFormulaOrCriteria}
                    </p>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="font-semibold text-[#BAE6FD]">Aplicación clínica práctica</div>
                    <p className="text-[#889DBB] leading-relaxed">{activeLesson.clinicalExample}</p>
                  </div>
                </div>
              </div>
            </SlidingDrawerBox>

            <SlidingDrawerBox
              title="Evaluación de la lección"
              badge={
                isCompleted
                  ? `Aprobada (${lessonScores[activeLesson.id] ?? 100}%) · ${activeLesson.questions.length} preguntas`
                  : `${activeLesson.questions.length} preguntas · Toca para evaluar`
              }
              icon={<ClipboardCheck className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
              defaultOpen={false}
              maxHeightClass="max-h-[640px]"
              headerRightExtra={
                isCompleted ? (
                  <span className="text-xs font-mono-tabular text-[#20D69A] font-medium whitespace-nowrap">
                    Aprobada ({lessonScores[activeLesson.id] ?? 100}%)
                  </span>
                ) : undefined
              }
            >
              <div className="p-4 sm:p-5 space-y-4">
                {activeLesson.questions.map((q, qIdx) => {
                  const chosen = answers[q.id];
                  const isSubmitted = submittedLesson === activeLesson.id;
                  return (
                    <div key={q.id} className="border border-[#24344D] bg-[#131E33] p-3.5 sm:p-4 space-y-2.5">
                      <div className="text-xs sm:text-sm font-medium text-[#EDF4FC]">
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
                      <div className="border border-[#24344D] divide-y divide-[#24344D]">
                        {q.options.map((opt, oIdx) => {
                          const isCorrectOpt = oIdx === q.correctIndex;
                          const isChosenWrong = isSubmitted && chosen === oIdx && !isCorrectOpt;
                          let btnClass = 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]';
                          if (isSubmitted) {
                            if (isCorrectOpt) {
                              btnClass = 'bg-[#20D69A]/15 text-[#20D69A] font-medium';
                            } else if (chosen === oIdx) {
                              btnClass = 'bg-[#E34F55]/15 text-[#E34F55]';
                            } else {
                              btnClass = 'bg-[#0B1220] text-[#889DBB]';
                            }
                          } else if (chosen === oIdx) {
                            btnClass = 'bg-[#BAE6FD]/15 text-[#BAE6FD] font-medium';
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                              className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 ${btnClass}`}
                            >
                              <span>{opt}</span>
                              {isSubmitted && isCorrectOpt && (
                                <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                              )}
                              {isChosenWrong && (
                                <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {isSubmitted && (
                        <p className="text-xs text-[#889DBB] pt-1">{q.explanation}</p>
                      )}
                    </div>
                  );
                })}

                {submittedLesson !== activeLesson.id ? (
                  <button
                    type="button"
                    disabled={!allAnswered}
                    onClick={handleSubmitQuiz}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#38BDF8] text-[#061221] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[#60CFFF] text-xs font-semibold transition-colors rounded-sm"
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
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#BAE6FD] transition-colors rounded-sm"
                  >
                    Reintentar evaluación ({activeLesson.questions.length} preguntas)
                  </button>
                )}
              </div>
            </SlidingDrawerBox>
          </div>
        </article>
      </div>
        </>
      )}
    </div>
  );
};
