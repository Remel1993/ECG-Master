import React, { useEffect, useLayoutEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalSelect } from '../components/ui/ClinicalSelect';
import {
  ECG_500_CATEGORIES,
  Ecg500QuizQuestion,
  Ecg500TrainingMode,
  buildEcg500ExamQuestions,
} from '../data/ecg500';
import { applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { DifficultyLevel, Ecg500CategoryId, ExamResultRecord } from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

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
    accentClass: 'text-[#20D69A]',
  },
  {
    id: 'aleatorio',
    title: 'Modo Aleatorio',
    description:
      `Muestreo libre e impredecible entre los ${ECG_CATALOG_TOTAL} trazados de las 8 categorías clínicas para consolidar reflejos diagnósticos.`,
    badge: `${ECG_CATALOG_TOTAL} trazados`,
    defaultCount: 10,
    icon: Sparkles,
    accentClass: 'text-[#B8F3D9]',
  },
  {
    id: 'casos',
    title: 'Casos Clínicos',
    description:
      'Integración de viñeta clínica realista junto al trazado ECG correspondiente para correlacionar síntomas y electrocardiograma.',
    badge: 'Correlación clínica',
    defaultCount: 8,
    icon: Activity,
    accentClass: 'text-[#20D69A]',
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
    accentClass: 'text-[#B8F3D9]',
  },
];

export const Ecg500TrainingPane: React.FC = () => {
  const isMobile = useIsMobile(768);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const recordExamResult = useAppStore((s) => s.recordExamResult);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);
  const modeScores = useAppStore((s) => s.persisted.modeScores);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const pendingTraining500Mode = useAppStore((s) => s.pendingTraining500Mode);
  const clearPendingTraining500Mode = useAppStore((s) => s.clearPendingTraining500Mode);

  const [categoryFilter, setCategoryFilter] = useState<Ecg500CategoryId | 'todas'>('todas');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'todos'>('todos');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);

  const [activeMode, setActiveMode] = useState<Ecg500TrainingMode | null>(null);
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

  useEffect(() => {
    if (!pendingTraining500Mode) return;
    const modeToLaunch = pendingTraining500Mode;
    clearPendingTraining500Mode();
    const qs = buildEcg500ExamQuestions(modeToLaunch, Math.min(questionCount, 15), 'todas', 'todos');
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
    const modeInfo = TRAINING_MODES.find((m) => m.id === mode);
    const count = modeInfo ? Math.min(questionCount, 15) : 10;
    const qs = buildEcg500ExamQuestions(mode, count, categoryFilter, levelFilter);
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
      modeLabel: `${modeInfo?.title ?? `Entrenamiento ${ECG_CATALOG_TOTAL} ECG`} (${total} trazados)`,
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
        <div className="border border-[#B8F3D9]/30 bg-[#192824] px-3.5 py-2.5 text-xs text-[#CFE0D9] flex flex-wrap items-center justify-between gap-2">
          <span>
            Simulación sintética educativa parametrizada — el diagnóstico permanece oculto hasta seleccionar una respuesta.
          </span>
          <span className="text-[11px] font-mono-tabular text-[#20D69A]">6 modos de práctica</span>
        </div>

        {/* Session Configuration Filters */}
        <section className="border border-[#263B35] bg-[#192824] p-3.5 sm:p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-[11px] font-mono-tabular text-[#8FA89F]">CATEGORÍA ({ECG_CATALOG_TOTAL} ECG)</span>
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
              <span className="text-[11px] font-mono-tabular text-[#8FA89F]">NIVEL DE DIFICULTAD</span>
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
              <span className="text-[11px] font-mono-tabular text-[#8FA89F]">TRAZADOS POR SESIÓN</span>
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
                    ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                    : 'bg-[#101A18] border-[#263B35] text-[#8FA89F]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Cronómetro {timerEnabled ? 'Activo' : 'Opcional'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* 6 Training Mode Cards */}
        <div className="border border-[#263B35] bg-[#263B35] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px">
          {TRAINING_MODES.map((m) => {
            const Icon = m.icon;
            const saved = modeScores[`ecg500:${m.id}`];
            return (
              <div key={m.id} className="p-4 flex flex-col justify-between gap-3.5 bg-[#192824]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${m.accentClass}`} aria-hidden="true" />
                      <span className="text-sm font-semibold text-[#EAF3EF]">{m.title}</span>
                    </div>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 border border-[#263B35] bg-[#101A18] text-[#B8F3D9]">
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#8FA89F] leading-relaxed">{m.description}</p>
                </div>

                <div className="space-y-2.5">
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
                    onClick={() => startSession(m.id)}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold transition-colors rounded-sm"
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
        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="text-[#B8F3D9]">{finishedResult.modeLabel}</span>
                <span className="text-[#20D69A]">
                  · {isNewRecord ? '¡Nuevo récord guardado!' : 'Puntuación guardada'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EAF3EF]">
                Resumen de Entrenamiento ({ECG_CATALOG_TOTAL} ECG)
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => startSession(activeMode)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Nueva serie aleatoria</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMode(null)}
                className="flex-1 sm:flex-initial min-h-[40px] px-3.5 py-2 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] rounded-sm"
              >
                Cambiar modo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#263B35] bg-[#101A18]">
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Aciertos</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#20D69A]">
                {finishedResult.correctCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Errores</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E34F55]">
                {finishedResult.incorrectCount}
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Precisión</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#B8F3D9]">
                {finishedResult.percentage}%
              </div>
            </div>
            <div className="p-3.5 sm:p-4">
              <div className="text-xs text-[#8FA89F]">Tiempo total</div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EAF3EF]">
                {finishedResult.elapsedSec} s
              </div>
            </div>
          </div>
        </section>

        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#8FA89F]">
            Revisión de trazados practicados
          </div>
          {questions.map((q, idx) => {
            const ok = answers[q.id] === q.correctIndex;
            return (
              <div key={q.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-[#EAF3EF]">
                    {idx + 1}. {q.record.id} — {q.record.diagnosisName}
                  </div>
                  <div className="text-[#8FA89F]">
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
                    className="px-2.5 py-1 bg-[#1F322D] border border-[#263B35] hover:border-[#B8F3D9] text-[#B8F3D9] rounded-sm"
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

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="border border-[#263B35] bg-[#192824] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ClipboardCheck className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#EAF3EF]">{modeMeta?.title}</span>
          <span className="text-xs text-[#8FA89F] font-mono-tabular shrink-0">
            · {currentIdx + 1}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
          <span className="text-[#20D69A]">
            {questions.filter((q) => answers[q.id] === q.correctIndex).length}/
            {Object.keys(answers).length} pts
          </span>
          {(timerEnabled || activeMode === 'rapido') && (
            <span className="inline-flex items-center gap-1 text-[#B8F3D9]">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {questionSec} s (total {elapsedSec} s)
            </span>
          )}
          {Object.keys(answers).length > 0 && (
            <button
              type="button"
              onClick={() => void finalizeSession(true)}
              className="px-2.5 py-1 border border-[#20D69A]/50 bg-[#20D69A]/10 text-[#20D69A] hover:bg-[#20D69A]/20 rounded-sm"
            >
              Guardar y salir
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-2.5 py-1 border border-[#263B35] bg-[#101A18] text-[#8FA89F] hover:text-[#EAF3EF] rounded-sm"
          >
            Salir
          </button>
        </div>
      </div>

      <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
        <div className="p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono-tabular text-[#B8F3D9]">
              {isAnswered ? `${rec.id} · ${rec.categoryLabel}` : `Trazo Ciego · Nivel ${rec.level}`}
            </span>
            <div className="inline-flex border border-[#263B35] bg-[#101A18] rounded-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setView12Leads(false)}
                className={`px-2.5 py-1 text-[11px] font-medium ${
                  !view12Leads ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                }`}
              >
                Derivación {currentQ.lead}
              </button>
              <button
                type="button"
                onClick={() => setView12Leads(true)}
                className={`px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1 ${
                  view12Leads ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                }`}
              >
                <Layers className="w-3 h-3" />
                12 Derivaciones
              </button>
            </div>
          </div>
          <h3 className="text-sm sm:text-base font-semibold text-[#EAF3EF] leading-snug">
            {currentQ.prompt}
          </h3>
        </div>

        {/* Blind ECG Trace (heart rate hidden until answered) */}
        <div className="p-3 sm:p-4 bg-[#101A18]">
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
          <div className="border border-[#263B35] divide-y divide-[#263B35]">
            {currentQ.options.map((opt, idx) => {
              const chosen = selectedChoice === idx;
              const correct = idx === currentQ.correctIndex;
              let cls = 'bg-[#101A18] text-[#EAF3EF] hover:bg-[#1F322D]';
              if (isAnswered) {
                if (correct) cls = 'bg-[#20D69A]/15 text-[#20D69A] font-semibold';
                else if (chosen) cls = 'bg-[#E34F55]/15 text-[#E34F55]';
                else cls = 'bg-[#101A18] text-[#8FA89F]';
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
            <div className="border border-[#263B35] bg-[#13201D] divide-y divide-[#263B35] text-xs leading-relaxed">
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
                  className="min-h-[34px] px-3 py-1.5 bg-[#1F322D] border border-[#263B35] hover:border-[#20D69A] text-[#20D69A] font-medium inline-flex items-center gap-1.5 rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>Abrir en Simulador</span>
                </button>
              </div>

              {/* 2. Step-by-step interpretation */}
              <div className="p-3.5 sm:p-4 space-y-1">
                <div className="font-semibold text-[#B8F3D9]">2. Interpretación paso a paso</div>
                <p className="text-[#CFE0D9]">{rec.interpretationExplanation}</p>
              </div>

              {/* 3. Measurements */}
              <div className="p-3.5 sm:p-4 space-y-2">
                <div className="font-semibold text-[#B8F3D9]">3. Mediciones electrocardiográficas</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-tabular text-[11px]">
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">FC</div>
                    <div className="text-[#20D69A]">{rec.measurements.rateDisplay}</div>
                  </div>
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">Regularidad</div>
                    <div className="text-[#EAF3EF]">{rec.measurements.regularity}</div>
                  </div>
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">PR · P:QRS</div>
                    <div className="text-[#EAF3EF]">
                      {rec.measurements.prDisplay} · {rec.measurements.pToQrsRatio}
                    </div>
                  </div>
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">QRS</div>
                    <div className="text-[#EAF3EF]">{rec.measurements.qrsDisplay}</div>
                  </div>
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">QT / QTc</div>
                    <div className="text-[#B8F3D9]">{rec.measurements.qtDisplay}</div>
                  </div>
                  <div className="bg-[#101A18] border border-[#263B35] p-2">
                    <div className="text-[#8FA89F]">Eje Frontal</div>
                    <div className="text-[#EAF3EF]">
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
                <div className="font-semibold text-[#20D69A]">
                  4. Hallazgos importantes (Derivaciones: {rec.affectedLeads.join(', ')})
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                  {rec.characteristicFindings.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="text-[#8FA89F] pt-1">
                  <strong className="text-[#EAF3EF]">Segmento ST / Onda T:</strong> {rec.stSegment} ·{' '}
                  {rec.morphology.tWave}
                </p>
              </div>

              {/* 5. Frequent Errors & 6. Differential Diagnosis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#263B35]">
                <div className="p-3.5 sm:p-4 space-y-1">
                  <div className="font-semibold text-[#E5B85C] inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>5. Errores frecuentes</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                    {rec.clinicalRelevance.commonPitfalls.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 sm:p-4 space-y-1">
                  <div className="font-semibold text-[#B8F3D9]">
                    6. Explicación del diagnóstico diferencial
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                    {rec.differentialDiagnoses.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <p className="text-[#8FA89F] pt-1">{rec.clinicalRelevance.clinicalSummary}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            {isAnswered ? (
              <button
                type="button"
                onClick={() => void handleNextOrFinish()}
                className="min-h-[42px] px-5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold rounded-sm"
              >
                {currentIdx < questions.length - 1 ? 'Siguiente trazado' : 'Ver resumen de sesión'}
              </button>
            ) : (
              <span className="text-[11px] text-[#8FA89F]">
                Selecciona una opción para ver las mediciones e interpretación completa.
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
