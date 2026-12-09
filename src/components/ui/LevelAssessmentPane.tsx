import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Grid3X3,
  Layers,
  RotateCcw,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { Ecg12LeadView } from '../canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../canvas/MiniEcgStrip';
import { SlidingDrawerBox } from './SlidingDrawerBox';
import { DEFAULT_ECG_PARAMS, applyNoisePreset } from '../../engine/ecgMath';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import {
  DifficultyLevel,
  ExamQuestion,
  ExamResultRecord,
  LevelAssessmentRecord,
} from '../../types/ecg';
import { notifySubViewPushed, useBackInterceptor } from '../../utils/backNavigation';
import {
  LEVEL_ASSESSMENT_DISTRIBUTION,
  LEVEL_ASSESSMENT_TOTAL,
  ORDERED_LEVELS,
  buildClinicalStudyActions,
  buildDerivedClinicalInsights,
  buildLevelAssessmentExam,
  computeCategoryAnalytics,
  computeNextLevelGap,
  evaluateEcgLevelDiagnostic,
} from '../../utils/levelAssessment';
import { resetScrollToTop } from '../../utils/scrollUtils';
import { resolveTopicSimulation } from '../../utils/topicSimulator';

interface LevelAssessmentPaneProps {
  onSessionActiveChange?: (active: boolean) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function getLevelColorClass(level: DifficultyLevel): {
  text: string;
  border: string;
  bg: string;
  bar: string;
} {
  switch (level) {
    case 'Experto':
      return {
        text: 'text-[#20D69A]',
        border: 'border-[#20D69A]/50',
        bg: 'bg-[#20D69A]/15',
        bar: 'bg-[#20D69A]',
      };
    case 'Avanzado':
      return {
        text: 'text-[#38BDF8]',
        border: 'border-[#38BDF8]/50',
        bg: 'bg-[#38BDF8]/15',
        bar: 'bg-[#38BDF8]',
      };
    case 'Intermedio':
      return {
        text: 'text-[#BAE6FD]',
        border: 'border-[#BAE6FD]/50',
        bg: 'bg-[#BAE6FD]/15',
        bar: 'bg-[#BAE6FD]',
      };
    default:
      return {
        text: 'text-[#E5B85C]',
        border: 'border-[#E5B85C]/50',
        bg: 'bg-[#E5B85C]/15',
        bar: 'bg-[#E5B85C]',
      };
  }
}

function getPercentBarColor(percent: number): string {
  if (percent >= 75) return 'bg-[#20D69A]';
  if (percent >= 50) return 'bg-[#38BDF8]';
  if (percent >= 35) return 'bg-[#E5B85C]';
  return 'bg-[#E34F55]';
}

const TIER_DESCRIPTIONS: Record<DifficultyLevel, string> = {
  'Básico': 'Ondas, intervalos, cálculo de FC y ritmos sinusales',
  'Intermedio': 'FA, flutter, TSV, BAV 1.º grado y electrolitos',
  'Avanzado': 'TV, BAV complejos, bloqueos de rama e IAMCEST',
  'Experto': 'Wellens, De Winter, Brugada, Sgarbossa y marcapasos',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

interface DiagnosticAnalysisReportProps {
  assessment: LevelAssessmentRecord;
  previousAssessment?: LevelAssessmentRecord | null;
  legacyIncorrectTopics?: string[];
  isSavedOverview?: boolean;
  onStartNew: () => void;
  onReturnOverview?: () => void;
}

const DiagnosticAnalysisReport: React.FC<DiagnosticAnalysisReportProps> = ({
  assessment,
  previousAssessment,
  legacyIncorrectTopics = [],
  isSavedOverview = false,
  onStartNew,
  onReturnOverview,
}) => {
  const openAcademyLesson = useAppStore((s) => s.openAcademyLesson);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const openEcg500InLibrary = useAppStore((s) => s.openEcg500InLibrary);
  const startFocusedPractice = useAppStore((s) => s.startFocusedPractice);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'correct'>('incorrect');
  const [tierFilter, setTierFilter] = useState<DifficultyLevel | 'all'>('all');

  const lvlColors = getLevelColorClass(assessment.determinedLevel);
  const categoryStats = useMemo(
    () => computeCategoryAnalytics(assessment.categoryBreakdown),
    [assessment.categoryBreakdown]
  );
  const nextGap = useMemo(
    () => assessment.nextLevelTarget ?? computeNextLevelGap(assessment),
    [assessment]
  );
  const insights = useMemo(
    () => buildDerivedClinicalInsights(assessment),
    [assessment]
  );
  const studyActions = useMemo(
    () => buildClinicalStudyActions(assessment),
    [assessment]
  );

  const avgPerQuestion =
    assessment.avgTimePerQuestionSec ??
    Math.round(
      assessment.elapsedSec / Math.max(1, assessment.answeredCount || assessment.totalQuestions)
    );

  const reviews = assessment.questionReviews ?? [];
  const filteredReviews = useMemo(
    () =>
      reviews.filter((item) => {
        if (reviewFilter === 'incorrect' && item.isCorrect) return false;
        if (reviewFilter === 'correct' && !item.isCorrect) return false;
        if (tierFilter !== 'all' && item.difficulty !== tierFilter) return false;
        return true;
      }),
    [reviews, reviewFilter, tierFilter]
  );

  const deltaPercent = previousAssessment
    ? assessment.percentage - previousAssessment.percentage
    : null;

  const displayWeakTopics =
    assessment.weakestTopics.length > 0 ? assessment.weakestTopics : legacyIncorrectTopics;

  return (
    <div className="space-y-4">
      {/* 1. Verdict & Score Summary */}
      <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
        <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
              <span className="text-[#BAE6FD]">
                {isSavedOverview ? 'Último diagnóstico' : 'Diagnóstico completado'} ·{' '}
                {formatDate(assessment.timestamp)}
              </span>
              <span
                className={`px-2 py-0.5 border font-semibold rounded-sm ${lvlColors.bg} ${lvlColors.border} ${lvlColors.text}`}
              >
                {assessment.subBadge}
              </span>
              {deltaPercent !== null && (
                <span
                  className={`px-2 py-0.5 border font-semibold rounded-sm ${
                    deltaPercent > 0
                      ? 'bg-[#20D69A]/15 border-[#20D69A]/40 text-[#20D69A]'
                      : deltaPercent < 0
                      ? 'bg-[#E34F55]/15 border-[#E34F55]/40 text-[#E34F55]'
                      : 'bg-[#1B2942] border-[#24344D] text-[#889DBB]'
                  }`}
                >
                  {deltaPercent > 0 ? `+${deltaPercent}%` : `${deltaPercent}%`} vs anterior
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#EDF4FC] leading-tight">
              {assessment.headline}
            </h2>
            <p className="text-xs sm:text-sm text-[#CBD9EC] leading-relaxed">
              {assessment.clinicalSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onStartNew}
              className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isSavedOverview ? 'Repetir examen (30)' : 'Nuevo examen (30)'}</span>
            </button>
            {onReturnOverview && (
              <button
                type="button"
                onClick={onReturnOverview}
                className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] rounded-sm"
              >
                Volver al resumen
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#24344D] bg-[#0B1220]">
          <div className="p-3.5 sm:p-4">
            <div className="text-xs text-[#889DBB]">Nivel diagnosticado</div>
            <div className={`text-lg sm:text-xl font-bold ${lvlColors.text}`}>
              {assessment.determinedLevel}
            </div>
          </div>
          <div className="p-3.5 sm:p-4">
            <div className="text-xs text-[#889DBB]">Aciertos</div>
            <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#20D69A]">
              {assessment.correctCount} / {assessment.totalQuestions}
            </div>
          </div>
          <div className="p-3.5 sm:p-4">
            <div className="text-xs text-[#889DBB]">Calificación</div>
            <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#BAE6FD]">
              {assessment.percentage}%
            </div>
          </div>
          <div className="p-3.5 sm:p-4">
            <div className="text-xs text-[#889DBB]">Ritmo promedio</div>
            <div className="text-lg sm:text-xl font-bold font-mono-tabular text-[#EDF4FC]">
              {avgPerQuestion} s/preg.
            </div>
            <div className="text-[11px] font-mono-tabular text-[#889DBB]">
              Total: {formatDuration(assessment.elapsedSec)}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Tier Performance & Next-Level Gap (Sliding Drawer) */}
      <SlidingDrawerBox
        title="Desempeño por bloque de dificultad"
        badge={
          nextGap
            ? `Meta ${nextGap.targetLevel} · ${nextGap.criteria.filter((c) => c.met).length}/${nextGap.criteria.length} requisitos`
            : 'Nivel máximo alcanzado · Consistencia escalonada'
        }
        icon={<TrendingUp className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
        defaultOpen={!isSavedOverview}
        maxHeightClass="max-h-80"
      >
        <div className="p-3.5 sm:p-4 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ORDERED_LEVELS.map((lvl) => {
              const stat = assessment.levelBreakdown[lvl];
              const colors = getLevelColorClass(lvl);
              const prevStat = previousAssessment?.levelBreakdown[lvl];
              const tierDelta = prevStat ? stat.percent - prevStat.percent : null;
              return (
                <div
                  key={lvl}
                  className="border border-[#24344D] bg-[#131E33] p-3 space-y-2 rounded-sm"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-xs font-bold ${colors.text}`}>{lvl}</span>
                    <span className="text-xs font-mono-tabular font-bold text-[#EDF4FC]">
                      {stat.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#1B2942] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${getPercentBarColor(stat.percent)}`}
                      style={{ width: `${stat.percent}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono-tabular text-[#889DBB]">
                    <span>
                      {stat.correct}/{stat.total}
                    </span>
                    {tierDelta !== null && tierDelta !== 0 && (
                      <span className={tierDelta > 0 ? 'text-[#20D69A]' : 'text-[#E34F55]'}>
                        {tierDelta > 0 ? `+${tierDelta}%` : `${tierDelta}%`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {nextGap && (
            <div className="border border-[#24344D] bg-[#131E33] p-3.5 space-y-2.5 rounded-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#BAE6FD] inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Qué te falta exactamente para alcanzar el nivel {nextGap.targetLevel}</span>
                </span>
                <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                  {nextGap.criteria.filter((c) => c.met).length}/{nextGap.criteria.length} requisitos cumplidos
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {nextGap.criteria.map((c) => (
                  <div
                    key={c.label}
                    className={`px-3 py-2 border rounded-sm flex items-start gap-2 text-xs ${
                      c.met
                        ? 'border-[#20D69A]/35 bg-[#20D69A]/10'
                        : 'border-[#E5B85C]/35 bg-[#E5B85C]/10'
                    }`}
                  >
                    {c.met ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0 mt-0.5" />
                    ) : (
                      <Target className="w-3.5 h-3.5 text-[#E5B85C] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium text-[#EDF4FC] leading-snug">{c.label}</div>
                      <div className="text-[11px] font-mono-tabular text-[#CBD9EC]">
                        Actual: <strong>{c.currentText}</strong> · Meta: {c.targetText}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SlidingDrawerBox>

      {/* 3. Clinical Category Mastery Breakdown (Sliding Drawer) */}
      {categoryStats.length > 0 && (
        <SlidingDrawerBox
          title="Rendimiento por competencia clínica"
          badge={`${categoryStats.filter((c) => c.status === 'dominado').length}/${categoryStats.length} dominadas · De menor a mayor dominio`}
          icon={<BarChart3 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-64"
        >
          <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {categoryStats.map((cat) => {
              const statusBadge =
                cat.status === 'dominado'
                  ? { label: 'Dominado', cls: 'text-[#20D69A] bg-[#20D69A]/10 border-[#20D69A]/35' }
                  : cat.status === 'en_desarrollo'
                  ? { label: 'Reforzable', cls: 'text-[#38BDF8] bg-[#38BDF8]/10 border-[#38BDF8]/35' }
                  : { label: 'Prioritario', cls: 'text-[#E34F55] bg-[#E34F55]/10 border-[#E34F55]/35' };
              return (
                <div
                  key={cat.category}
                  className="border border-[#24344D] bg-[#131E33] p-3 space-y-2 rounded-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-[#EDF4FC]">{cat.category}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-semibold border rounded-sm ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span className="text-xs font-mono-tabular font-bold text-[#EDF4FC]">
                        {cat.correct}/{cat.total} ({cat.percent}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-[#1B2942] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPercentBarColor(cat.percent)}`}
                      style={{ width: `${cat.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SlidingDrawerBox>
      )}

      {/* 4. Diagnostic Insights & Pacing Analysis (Sliding Drawer) */}
      <SlidingDrawerBox
        title="Análisis clínico y ritmo de respuesta"
        badge={`Promedio ${avgPerQuestion} s/preg. · ${insights.length} hallazgos`}
        icon={<Clock className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
        defaultOpen={false}
        maxHeightClass="max-h-64"
      >
        <div className="p-3.5 sm:p-4 space-y-3">
          {(assessment.avgTimeCorrectSec !== undefined ||
            assessment.avgTimeIncorrectSec !== undefined) && (
            <div className="grid grid-cols-3 gap-2 border border-[#24344D] bg-[#131E33] p-3 rounded-sm text-center">
              <div>
                <div className="text-[11px] text-[#889DBB]">Promedio global</div>
                <div className="text-sm font-bold font-mono-tabular text-[#EDF4FC]">
                  {avgPerQuestion} s
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#889DBB]">En aciertos</div>
                <div className="text-sm font-bold font-mono-tabular text-[#20D69A]">
                  {assessment.avgTimeCorrectSec !== null && assessment.avgTimeCorrectSec !== undefined
                    ? `${assessment.avgTimeCorrectSec} s`
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#889DBB]">En errores</div>
                <div className="text-sm font-bold font-mono-tabular text-[#E5B85C]">
                  {assessment.avgTimeIncorrectSec !== null && assessment.avgTimeIncorrectSec !== undefined
                    ? `${assessment.avgTimeIncorrectSec} s`
                    : '—'}
                </div>
              </div>
            </div>
          )}

          <ul className="space-y-1.5 text-xs text-[#CBD9EC]">
            {insights.map((line) => (
              <li
                key={line}
                className="flex items-start gap-2 bg-[#131E33] border border-[#24344D] px-3 py-2 rounded-sm leading-relaxed"
              >
                <span className="text-[#38BDF8] font-bold mt-0.5">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {displayWeakTopics.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#E5B85C]">
                  Conceptos fallados que requieren repaso directo
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const resolved = displayWeakTopics.slice(0, 8).map((t) => resolveTopicSimulation(t));
                    startFocusedPractice({
                      rhythmIds: Array.from(new Set(resolved.map((r) => r.rhythmId))),
                      ecg500Ids: Array.from(
                        new Set(resolved.map((r) => r.ecg500Id).filter((id): id is string => Boolean(id)))
                      ),
                      title: 'Refuerzo de conceptos fallados',
                    });
                  }}
                  className="px-2.5 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1 rounded-sm"
                >
                  <Target className="w-3 h-3" aria-hidden="true" />
                  <span>Practicar fallados</span>
                </button>
              </div>
              <div className="border border-[#24344D] divide-y divide-[#24344D] bg-[#0B1220] rounded-sm">
                {displayWeakTopics.slice(0, 8).map((topic) => {
                  const target = resolveTopicSimulation(topic);
                  return (
                    <div
                      key={topic}
                      className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#E5B85C] font-medium min-w-0 flex-1">{topic}</span>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (target.ecg500Id) openEcg500InLibrary(target.ecg500Id);
                            else openRhythmInLibrary(target.rhythmId);
                          }}
                          className="px-2 py-1 bg-[#131E33] border border-[#24344D] hover:border-[#BAE6FD] text-[#BAE6FD] text-[11px] font-medium inline-flex items-center gap-1 rounded-sm"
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
                          className="px-2 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1 rounded-sm"
                        >
                          <Target className="w-3 h-3" aria-hidden="true" />
                          <span>Practicar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadEcgParamsInSimulator(target.params, target.label, true)}
                          className="px-2 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] text-[11px] font-medium rounded-sm"
                        >
                          Simular
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </SlidingDrawerBox>

      {/* 5. Actionable Remediation Plan (Sliding Drawer) */}
      <SlidingDrawerBox
        title="Plan de mejora directo"
        badge={`${studyActions.length} acciones recomendadas según tus resultados`}
        icon={<BookOpen className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />}
        defaultOpen={false}
        maxHeightClass="max-h-64"
        headerRightExtra={
          <button
            type="button"
            onClick={() => setActiveModule('academia')}
            className="text-xs text-[#38BDF8] hover:underline font-medium"
          >
            Ver Academia
          </button>
        }
      >
        <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {studyActions.map((act) => (
            <div
              key={act.title}
              className="border border-[#24344D] bg-[#131E33] p-3.5 flex flex-col justify-between gap-2.5 rounded-sm"
            >
              <div className="space-y-1">
                <div className="text-[11px] font-mono-tabular text-[#38BDF8] font-semibold">
                  {act.badge}
                </div>
                <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                  {act.title}
                </div>
                <p className="text-[11px] text-[#889DBB] leading-relaxed">{act.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {act.lessonId && (
                  <button
                    type="button"
                    onClick={() => openAcademyLesson(act.lessonId!, act.lessonLevel)}
                    className="min-h-[34px] px-2.5 py-1.5 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-[11px] font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-sm"
                  >
                    <BookOpen className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
                    <span>Abrir lección</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
                {act.rhythmId && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        startFocusedPractice({
                          rhythmIds: [act.rhythmId!],
                          title: `Práctica · ${act.title}`,
                        })
                      }
                      className="min-h-[34px] px-2.5 py-1.5 bg-[#20D69A]/15 hover:bg-[#20D69A]/25 border border-[#20D69A]/50 text-[11px] font-semibold text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm"
                    >
                      <Target className="w-3 h-3" aria-hidden="true" />
                      <span>Practicar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadRhythmInSimulator(act.rhythmId!, true)}
                      className="min-h-[34px] px-2.5 py-1.5 bg-[#0B1220] hover:bg-[#1B2942] border border-[#24344D] text-[11px] font-medium text-[#BAE6FD] inline-flex items-center gap-1.5 rounded-sm"
                    >
                      <Activity className="w-3 h-3 text-[#BAE6FD]" aria-hidden="true" />
                      <span>Simular ritmo</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </SlidingDrawerBox>

      {/* 6. Forensic Question-by-Question Review (Sliding Drawer) */}
      {reviews.length > 0 ? (
        <SlidingDrawerBox
          title={`Revisión forense (${reviews.length} preguntas)`}
          badge={`${assessment.incorrectCount} errores · ${assessment.correctCount} aciertos`}
          icon={<ClipboardCheck className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-[420px]"
        >
          <div className="divide-y divide-[#24344D]">
            <div className="p-3 bg-[#131E33] space-y-2 sticky top-0 z-10 border-b border-[#24344D]">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReviewFilter('incorrect')}
                  className={`px-2.5 py-1 text-[11px] font-semibold border rounded-sm ${
                    reviewFilter === 'incorrect'
                      ? 'bg-[#E34F55]/15 border-[#E34F55] text-[#E34F55]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                  }`}
                >
                  Errores ({assessment.incorrectCount})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-2.5 py-1 text-[11px] font-semibold border rounded-sm ${
                    reviewFilter === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                  }`}
                >
                  Todas ({reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('correct')}
                  className={`px-2.5 py-1 text-[11px] font-semibold border rounded-sm ${
                    reviewFilter === 'correct'
                      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                  }`}
                >
                  Aciertos ({assessment.correctCount})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#889DBB] mr-1">Filtrar nivel:</span>
                {(['all', ...ORDERED_LEVELS] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setTierFilter(tier)}
                    className={`px-2 py-0.5 text-[11px] font-medium border rounded-sm ${
                      tierFilter === tier
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                    }`}
                  >
                    {tier === 'all' ? 'Todos' : tier}
                  </button>
                ))}
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="p-4 text-xs text-[#889DBB]">
                No hay preguntas que coincidan con el filtro seleccionado.
              </div>
            ) : (
              filteredReviews.map((item) => {
                const qColors = getLevelColorClass(item.difficulty);
                return (
                  <div key={item.questionId} className="p-4 space-y-2 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-tabular">
                          <span
                            className={`px-1.5 py-0.5 border font-semibold rounded-sm ${qColors.bg} ${qColors.border} ${qColors.text}`}
                          >
                            {item.difficulty}
                          </span>
                          <span className="text-[#889DBB]">{item.category}</span>
                          {typeof item.timeSpentSec === 'number' && (
                            <span className="text-[#889DBB]">· {item.timeSpentSec} s</span>
                          )}
                        </div>
                        <div className="font-semibold text-[#EDF4FC]">
                          {item.index}. {item.prompt}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {(() => {
                          const target = item.ecgParams
                            ? {
                                rhythmId: { ...DEFAULT_ECG_PARAMS, ...item.ecgParams }.rhythmId,
                                ecg500Id: undefined as string | undefined,
                              }
                            : resolveTopicSimulation(item.studyTopic);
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
                                    title: `Refuerzo · ${item.studyTopic}`,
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
                        {item.ecgParams && (
                          <button
                            type="button"
                            onClick={() =>
                              loadEcgParamsInSimulator(
                                { ...DEFAULT_ECG_PARAMS, ...item.ecgParams },
                                item.studyTopic,
                                true
                              )
                            }
                            className="px-2 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[#38BDF8] text-[11px] font-medium rounded-sm"
                          >
                            Simular patrón
                          </button>
                        )}
                        {item.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div
                        className={`px-2.5 py-1.5 border rounded-sm ${
                          item.isCorrect
                            ? 'border-[#20D69A]/35 bg-[#20D69A]/10 text-[#20D69A]'
                            : 'border-[#E34F55]/35 bg-[#E34F55]/10 text-[#E34F55]'
                        }`}
                      >
                        <span className="text-[10px] uppercase tracking-wider block text-[#889DBB]">
                          Tu respuesta
                        </span>
                        <span className="font-medium break-words">
                          {item.chosenOption ?? 'Sin responder'}
                        </span>
                      </div>

                      {!item.isCorrect && (
                        <div className="px-2.5 py-1.5 border border-[#20D69A]/35 bg-[#20D69A]/10 text-[#20D69A] rounded-sm">
                          <span className="text-[10px] uppercase tracking-wider block text-[#889DBB]">
                            Respuesta correcta
                          </span>
                          <span className="font-medium break-words">{item.correctOption}</span>
                        </div>
                      )}
                    </div>

                    <p className="text-[#CBD9EC] leading-relaxed">{item.explanation}</p>
                  </div>
                );
              })
            )}
          </div>
        </SlidingDrawerBox>
      ) : (
        <section className="border border-[#24344D] bg-[#131E33] p-4 text-xs text-[#889DBB] space-y-2 rounded-sm">
          <div className="font-semibold text-[#EDF4FC]">
            Revisión detallada disponible en tu próximo intento
          </div>
          <p className="leading-relaxed">
            Este intento previo guardó tu calificación por bloque, categorías y conceptos fallados. Al repetir el examen de 30 preguntas también quedará registrada cada pregunta individual con tu respuesta frente a la correcta, tiempo invertido por pregunta y acceso directo para simular cada trazado fallado.
          </p>
        </section>
      )}
    </div>
  );
};

export const LevelAssessmentPane: React.FC<LevelAssessmentPaneProps> = ({
  onSessionActiveChange,
}) => {
  const isMobile = useIsMobile(768);
  const lastLevelAssessment = useAppStore((s) => s.persisted.lastLevelAssessment ?? null);
  const levelAssessmentHistory = useAppStore((s) => s.persisted.levelAssessmentHistory ?? []);
  const examHistory = useAppStore((s) => s.persisted.examHistory);
  const recordLevelAssessment = useAppStore((s) => s.recordLevelAssessment);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');

  const [phase, setPhase] = useState<'idle' | 'active' | 'result'>('idle');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showNavGrid, setShowNavGrid] = useState(false);
  const [unansweredNotice, setUnansweredNotice] = useState<number | null>(null);
  const [result, setResult] = useState<LevelAssessmentRecord | null>(null);

  const resultLockRef = useRef(false);
  const questionTimesRef = useRef<Record<string, number>>({});
  const currentQIdRef = useRef<string | null>(null);

  useEffect(() => {
    onSessionActiveChange?.(phase !== 'idle');
    return () => {
      onSessionActiveChange?.(false);
    };
  }, [phase, onSessionActiveChange]);

  useEffect(() => {
    if (phase !== 'idle') {
      notifySubViewPushed();
    }
  }, [phase]);

  useBackInterceptor(() => {
    if (phase === 'result' || phase === 'active') {
      setPhase('idle');
      setResult(null);
      setUnansweredNotice(null);
      return true;
    }
    return false;
  });

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [phase, currentIdx]);

  useEffect(() => {
    currentQIdRef.current = questions[currentIdx]?.id ?? null;
  }, [questions, currentIdx]);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      const qId = currentQIdRef.current;
      if (qId) {
        questionTimesRef.current[qId] = (questionTimesRef.current[qId] ?? 0) + 1;
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const startDiagnostic = () => {
    const qs = buildLevelAssessmentExam();
    setQuestions(qs);
    setCurrentIdx(0);
    setAnswers({});
    setElapsedSec(0);
    setShowNavGrid(false);
    setUnansweredNotice(null);
    setResult(null);
    questionTimesRef.current = {};
    resultLockRef.current = false;
    setPhase('active');
  };

  const answeredCount = useMemo(
    () => questions.reduce((acc, q) => (answers[q.id] !== undefined ? acc + 1 : acc), 0),
    [questions, answers]
  );

  const firstUnansweredIndex = useMemo(
    () => questions.findIndex((q) => answers[q.id] === undefined),
    [questions, answers]
  );

  const finalizeDiagnostic = async (allowPartial = false) => {
    if (resultLockRef.current || questions.length === 0) return;

    const missing = questions.length - answeredCount;
    if (!allowPartial && missing > 0) {
      setUnansweredNotice(missing);
      setShowNavGrid(true);
      if (firstUnansweredIndex >= 0) {
        setCurrentIdx(firstUnansweredIndex);
      }
      return;
    }

    resultLockRef.current = true;
    const isPartial = missing > 0;
    const diagnostic = evaluateEcgLevelDiagnostic(
      questions,
      answers,
      elapsedSec,
      isPartial,
      questionTimesRef.current
    );

    const incorrectTopics = questions
      .filter((q) => answers[q.id] !== q.correctIndex)
      .map((q) => q.studyTopic);

    const examRecord: ExamResultRecord = {
      id: `exam_lvl_${Date.now()}`,
      timestamp: diagnostic.timestamp,
      mode: 'level_assessment',
      modeKey: 'level_assessment:30',
      modeLabel: `Examen de Nivel Real (30 Preg.) · ${diagnostic.determinedLevel}`,
      totalQuestions: diagnostic.totalQuestions,
      correctCount: diagnostic.correctCount,
      incorrectCount: diagnostic.incorrectCount,
      percentage: diagnostic.percentage,
      elapsedSec: diagnostic.elapsedSec,
      categoryBreakdown: diagnostic.categoryBreakdown,
      incorrectTopics,
    };

    setResult(diagnostic);
    setPhase('result');
    await recordLevelAssessment(diagnostic, examRecord);
  };

  const legacyIncorrectTopics = useMemo(() => {
    if (!lastLevelAssessment) return [];
    const matchingExam = examHistory.find(
      (ex) =>
        ex.mode === 'level_assessment' &&
        Math.abs(ex.timestamp - lastLevelAssessment.timestamp) < 5000
    );
    return matchingExam?.incorrectTopics ?? [];
  }, [lastLevelAssessment, examHistory]);

  if (phase === 'idle') {
    const previousAttempt =
      levelAssessmentHistory.length >= 2 ? levelAssessmentHistory[1] : null;

    return (
      <div className="space-y-4">
        {lastLevelAssessment && (
          <DiagnosticAnalysisReport
            assessment={lastLevelAssessment}
            previousAssessment={previousAttempt}
            legacyIncorrectTopics={legacyIncorrectTopics}
            isSavedOverview
            onStartNew={startDiagnostic}
          />
        )}

        <section className="border border-[#24344D] bg-[#131E33] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#38BDF8]">
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Diagnóstico Estandarizado · {LEVEL_ASSESSMENT_TOTAL} Preguntas</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#EDF4FC] leading-snug">
                {lastLevelAssessment
                  ? 'Estructura del Examen de Nivel Real (30 Preguntas)'
                  : 'Examen de Nivel Real en Electrocardiografía'}
              </h3>
              <p className="text-xs sm:text-sm text-[#889DBB] leading-relaxed">
                Evalúa tu dominio clínico actual mediante {LEVEL_ASSESSMENT_TOTAL} preguntas ciegas distribuidas en los 4 niveles. Obtendrás un análisis completo por bloques, competencias clínicas, ritmo de respuesta y plan directo de mejora.
              </p>
            </div>

            <button
              type="button"
              onClick={startDiagnostic}
              className="w-full sm:w-auto shrink-0 min-h-[44px] px-5 py-2.5 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs sm:text-sm font-semibold rounded-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {lastLevelAssessment
                  ? 'Repetir examen (30 preguntas)'
                  : 'Iniciar examen (30 preguntas)'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ORDERED_LEVELS.map((lvl) => {
              const colors = getLevelColorClass(lvl);
              const count = LEVEL_ASSESSMENT_DISTRIBUTION[lvl];
              return (
                <div
                  key={lvl}
                  className="border border-[#24344D] bg-[#0B1220] p-3 space-y-1 rounded-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className={`text-xs font-bold ${colors.text}`}>{lvl}</span>
                    <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {count} preg.
                    </span>
                  </div>
                  <p className="text-[11px] text-[#889DBB] leading-snug">
                    {TIER_DESCRIPTIONS[lvl]}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const previousAttempt =
      levelAssessmentHistory.length >= 2 ? levelAssessmentHistory[1] : null;
    return (
      <DiagnosticAnalysisReport
        assessment={result}
        previousAssessment={previousAttempt}
        onStartNew={startDiagnostic}
        onReturnOverview={() => {
          setPhase('idle');
          setResult(null);
        }}
      />
    );
  }

  const currentQ = questions[currentIdx];
  const progressPercent =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="border border-[#24344D] bg-[#131E33] p-3.5 sm:px-4 sm:py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <ClipboardCheck className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug">
              Examen de Nivel Real
            </span>
            <span className="text-xs text-[#BAE6FD] font-mono-tabular shrink-0">
              · Pregunta {currentIdx + 1}/{questions.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-tabular">
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#0B1220] border border-[#24344D] text-[#BAE6FD] rounded-sm">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {formatDuration(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => setShowNavGrid((v) => !v)}
              className={`px-2.5 py-1 border rounded-sm inline-flex items-center gap-1 ${
                showNavGrid
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC]'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {answeredCount}/{questions.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPhase('idle');
                setUnansweredNotice(null);
              }}
              className="px-2.5 py-1 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] rounded-sm"
            >
              Salir
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#0B1220] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#38BDF8] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#889DBB]">
            <span>Respondidas: {answeredCount} de {questions.length}</span>
            <span>Dificultad oculta durante la evaluación</span>
          </div>
        </div>

        {showNavGrid && (
          <div className="pt-2 border-t border-[#24344D] grid grid-cols-6 sm:grid-cols-10 gap-1.5">
            {questions.map((q, idx) => {
              const isAnswered = answers[q.id] !== undefined;
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setUnansweredNotice(null);
                  }}
                  className={`min-h-[34px] text-xs font-mono-tabular font-semibold rounded-sm border transition-colors ${
                    isCurrent
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
                      : isAnswered
                      ? 'bg-[#20D69A]/15 border-[#20D69A]/50 text-[#20D69A]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {unansweredNotice !== null && unansweredNotice > 0 && (
        <div className="border border-[#E5B85C]/50 bg-[#E5B85C]/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs rounded-sm">
          <span className="text-[#EDF4FC]">
            Faltan <strong className="text-[#E5B85C]">{unansweredNotice}</strong> preguntas por responder para un diagnóstico completo de 30 preguntas.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {firstUnansweredIndex >= 0 && (
              <button
                type="button"
                onClick={() => {
                  setCurrentIdx(firstUnansweredIndex);
                  setUnansweredNotice(null);
                }}
                className="px-2.5 py-1 bg-[#E5B85C] text-[#061221] font-semibold rounded-sm"
              >
                Ir a pendiente #{firstUnansweredIndex + 1}
              </button>
            )}
            {answeredCount >= 10 && (
              <button
                type="button"
                onClick={() => void finalizeDiagnostic(true)}
                className="px-2.5 py-1 border border-[#24344D] bg-[#0B1220] text-[#EDF4FC] font-medium rounded-sm"
              >
                Evaluar con {answeredCount}/30
              </button>
            )}
          </div>
        </div>
      )}

      {currentQ && (
        <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
          <div className="p-4 sm:p-5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#BAE6FD]">
              <span>
                Categoría: {currentQ.category}
                {currentQ.twelveLead ? ' · 12 Derivaciones' : ''}
              </span>
              {currentQ.twelveLead && (
                <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Vista completa</span>
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#EDF4FC] leading-snug">
              {currentQ.prompt}
            </h3>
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
                    key={`${currentQ.id}_${oIdx}`}
                    type="button"
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [currentQ.id]: oIdx }));
                      setUnansweredNotice(null);
                    }}
                    className={`w-full min-h-[46px] text-left px-3.5 sm:px-4 py-3 text-xs sm:text-sm transition-colors flex items-start gap-2.5 ${
                      selected
                        ? 'bg-[#BAE6FD]/15 text-[#BAE6FD] font-medium'
                        : 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]'
                    }`}
                  >
                    <span
                      className={`font-mono-tabular text-xs font-bold shrink-0 mt-0.5 ${
                        selected ? 'text-[#38BDF8]' : 'text-[#889DBB]'
                      }`}
                    >
                      {OPTION_LETTERS[oIdx] ?? oIdx + 1}.
                    </span>
                    <span className="leading-snug break-words">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[42px] px-4 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] disabled:opacity-40 rounded-sm"
              >
                Anterior
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {answeredCount === questions.length && currentIdx < questions.length - 1 && (
                  <button
                    type="button"
                    onClick={() => void finalizeDiagnostic(false)}
                    className="min-h-[42px] px-4 py-2 bg-[#20D69A] text-[#061221] text-xs font-semibold rounded-sm"
                  >
                    Calcular mi nivel (30/30)
                  </button>
                )}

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
                    onClick={() => void finalizeDiagnostic(false)}
                    className="min-h-[42px] px-5 py-2 bg-[#38BDF8] text-[#061221] text-xs font-semibold rounded-sm"
                  >
                    Finalizar y ver mi nivel real
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
