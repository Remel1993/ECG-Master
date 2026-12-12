import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Play,
  ShieldAlert,
  Target,
  Trophy,
} from 'lucide-react';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { useAppStore } from '../store/useAppStore';
import { MegaCategoryId } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';
import { resolveTopicSimulation } from '../utils/topicSimulator';

function mapCategoryToMega(label: string): 'all' | MegaCategoryId {
  const lower = label.toLowerCase();
  if (lower.includes('sinusal')) return 'sinusales';
  if (lower.includes('auricular') || lower.includes('supraventricular')) return 'supraventriculares';
  if (lower.includes('ventricular')) return 'ventriculares';
  if (lower.includes('bloqueo')) return 'bloqueos_av';
  return 'all';
}

export const ProgressView: React.FC = () => {
  const persisted = useAppStore((s) => s.persisted);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openLevelAssessment = useAppStore((s) => s.openLevelAssessment);
  const openExamFromHistory = useAppStore((s) => s.openExamFromHistory);
  const openEvaluationsTab = useAppStore((s) => s.openEvaluationsTab);
  const openMegaCategoryInLibrary = useAppStore((s) => s.openMegaCategoryInLibrary);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const openEcg500InLibrary = useAppStore((s) => s.openEcg500InLibrary);
  const startFocusedPractice = useAppStore((s) => s.startFocusedPractice);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);
  const savedModeScores = useMemo(
    () =>
      Object.values(persisted.modeScores ?? {}).sort(
        (a, b) => b.bestPercent - a.bestPercent || b.lastPlayedAt - a.lastPlayedAt
      ),
    [persisted.modeScores]
  );

  const lessonsPercent =
    analytics.totalLessonsCount > 0
      ? Math.round((analytics.lessonsCompletedCount / analytics.totalLessonsCount) * 100)
      : 0;
  const accuracyPercent = analytics.averageAccuracyPercent ?? 0;

  return (
    <div className="space-y-4">
      {/* Hairline-Divided Telemetry KPI Strip */}
      <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D]">
        <button
          type="button"
          onClick={() => setActiveModule('perfil')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Nivel de dominio</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold text-[#EDF4FC]">{analytics.computedLevel}</span>
              <span className="text-xs font-mono-tabular text-[#38BDF8]">
                {analytics.overallProgressPercent}%
              </span>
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
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#818CF8]/15 border border-[#818CF8]/35 text-[#818CF8] flex items-center justify-center shrink-0">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Precisión real</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#818CF8] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#818CF8]">
                {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
              </span>
              <span className="text-[11px] text-[#889DBB] truncate">Respuestas</span>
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
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#E5B85C]/15 border border-[#E5B85C]/35 text-[#E5B85C] flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Tiempo / ítem</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#E5B85C] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E5B85C]">
              {analytics.averageResponseTimeSec !== null ? `${analytics.averageResponseTimeSec} s` : '—'}
            </div>
            <div className="mt-1 text-xs text-[#889DBB]">En exámenes y biblioteca</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academia')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-md bg-[#20D69A]/15 border border-[#20D69A]/35 text-[#20D69A] flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="leading-tight">Actividad</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#20D69A] transition-opacity shrink-0" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
                {analytics.lessonsCompletedCount}/{analytics.totalLessonsCount}
              </span>
              <span className="text-[11px] font-mono-tabular text-[#20D69A]">
                {analytics.examCount} ex.
              </span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#24344D] overflow-hidden">
              <div
                className="h-full bg-[#20D69A] transition-all"
                style={{ width: `${lessonsPercent}%` }}
              />
            </div>
          </div>
        </button>
      </section>

      {/* Collapsible & Internally-Scrollable Score & Progress Drawers */}
      <div className="space-y-2.5">
        <SlidingDrawerBox
          title="Progreso y precisión por categoría"
          badge={`${analytics.rhythmsPracticedCount}/${analytics.totalRhythmsCount} ritmos practicados`}
          icon={<BarChart3 className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-64"
        >
          <div className="p-3 sm:p-4 space-y-1.5">
            {analytics.categoryMastery.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.practiced / cat.total) * 100) : 0;
              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() => openMegaCategoryInLibrary(mapCategoryToMega(cat.category))}
                  className="w-full text-left space-y-1.5 p-2 rounded-sm hover:bg-[#1B2942] transition-colors group cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between text-xs gap-x-2 gap-y-0.5 min-w-0">
                    <span className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium transition-colors inline-flex items-center gap-1 min-w-0 break-words">
                      <span className="break-words">{cat.category}</span>
                      <ChevronRight
                        className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-mono-tabular text-[#889DBB] shrink-0">
                      {cat.practiced}/{cat.total} practicados · Precisión:{' '}
                      <span className="text-[#38BDF8]">
                        {cat.accuracyPercent !== null ? `${cat.accuracyPercent}%` : '—'}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 bg-[#131E33] border border-[#24344D] group-hover:border-[#38BDF8]/50 overflow-hidden transition-colors">
                    <div
                      className="h-full bg-[#BAE6FD] group-hover:bg-[#38BDF8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </SlidingDrawerBox>

        <SlidingDrawerBox
          title="Puntuaciones guardadas por modo"
          badge={`${savedModeScores.length} ${savedModeScores.length === 1 ? 'modo guardado' : 'modos guardados'}`}
          icon={<Trophy className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-60"
        >
          {savedModeScores.length === 0 ? (
            <p className="p-4 text-xs text-[#889DBB]">
              Aún no tienes puntuaciones guardadas. Completa cualquier modo del Archivo ECG, Evaluaciones Clásicas o Emergencias para registrar tu mejor marca.
            </p>
          ) : (
            <div className="divide-y divide-[#24344D]">
              {savedModeScores.map((ms) => {
                const groupLabel =
                  ms.group === 'ecg500'
                    ? 'Archivo ECG'
                    : ms.group === 'emergency'
                    ? 'Emergencia'
                    : 'Clásico';
                return (
                  <button
                    key={ms.modeKey}
                    type="button"
                    onClick={() => {
                      if (ms.modeKey === 'level_assessment:30') {
                        openLevelAssessment();
                      } else if (ms.group === 'emergency') {
                        setActiveModule('emergencias');
                      } else {
                        openEvaluationsTab(ms.group === 'ecg500' ? 'training500' : 'classic');
                      }
                    }}
                    className="w-full hover:bg-[#1B2942] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-left transition-colors group cursor-pointer"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium leading-snug break-words transition-colors">
                        {ms.modeLabel}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                        {groupLabel} · Últ. {ms.lastPercent}% · {ms.attempts}{' '}
                        {ms.attempts === 1 ? 'intento' : 'intentos'}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono-tabular">
                      <div className="text-sm font-bold text-[#38BDF8]">{ms.bestPercent}%</div>
                      <div className="text-[10px] text-[#889DBB]">
                        {ms.bestCorrect}/{ms.bestTotal}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </SlidingDrawerBox>

        <SlidingDrawerBox
          title="Evaluaciones realizadas"
          badge={`${persisted.examHistory.length} ${persisted.examHistory.length === 1 ? 'evaluación' : 'evaluaciones'} · Toca para abrir veredicto`}
          icon={<ClipboardCheck className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-60"
        >
          {persisted.examHistory.length === 0 ? (
            <p className="p-4 text-xs text-[#889DBB]">Aún no has finalizado ninguna evaluación.</p>
          ) : (
            <div className="divide-y divide-[#24344D]">
              {persisted.examHistory.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => openExamFromHistory(ex)}
                  className="w-full hover:bg-[#1B2942] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-left transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium transition-colors leading-snug break-words">
                      {ex.modeLabel}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {new Date(ex.timestamp).toLocaleDateString('es-ES')} · {ex.correctCount}/
                      {ex.totalQuestions} · {ex.elapsedSec} s
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-tabular font-bold text-[#38BDF8]">
                      {ex.percentage}%
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#889DBB] group-hover:text-[#38BDF8]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </SlidingDrawerBox>

        <SlidingDrawerBox
          title="Errores recurrentes"
          badge={
            analytics.recurringErrors.length > 0
              ? `${analytics.recurringErrors.length} ${analytics.recurringErrors.length === 1 ? 'tema' : 'temas'} por reforzar`
              : 'Sin errores registrados'
          }
          icon={<AlertTriangle className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-72"
          headerRightExtra={
            analytics.recurringErrors.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  const resolved = analytics.recurringErrors.map((e) => resolveTopicSimulation(e.topic));
                  const rhythmIds = Array.from(new Set(resolved.map((r) => r.rhythmId)));
                  const ecg500Ids = Array.from(
                    new Set(resolved.map((r) => r.ecg500Id).filter((id): id is string => Boolean(id)))
                  );
                  startFocusedPractice({
                    rhythmIds,
                    ecg500Ids,
                    title: 'Refuerzo de errores recurrentes',
                  });
                }}
                className="text-xs font-semibold text-[#20D69A] hover:underline"
              >
                Practicar fallos
              </button>
            ) : undefined
          }
        >
          {analytics.recurringErrors.length === 0 ? (
            <div className="p-4 text-xs text-[#889DBB] space-y-3">
              <p>
                No hay errores recurrentes registrados todavía. A medida que realices evaluaciones, aquí aparecerán los temas que requieran repaso específico.
              </p>
              <button
                type="button"
                onClick={() => setActiveModule('evaluaciones')}
                className="px-3.5 py-2 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8] rounded-sm"
              >
                Ir a Evaluaciones
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#24344D]">
              {analytics.recurringErrors.map((err) => {
                const target = resolveTopicSimulation(err.topic);
                const handleStudyFailedTopic = () => {
                  if (target.ecg500Id) {
                    openEcg500InLibrary(target.ecg500Id);
                  } else {
                    openRhythmInLibrary(target.rhythmId);
                  }
                };
                const handlePracticeFailedTopic = () => {
                  startFocusedPractice({
                    rhythmIds: [target.rhythmId],
                    ecg500Ids: target.ecg500Id ? [target.ecg500Id] : undefined,
                    title: `Refuerzo · ${err.topic}`,
                  });
                };
                const handleSimulateFailedPattern = () => {
                  loadEcgParamsInSimulator(target.params, target.label, true);
                };
                return (
                  <div
                    key={err.topic}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 flex flex-wrap items-center gap-2">
                      <span className="text-[#EDF4FC] leading-snug">{err.topic}</span>
                      <span className="font-mono-tabular text-[#E34F55] font-semibold text-[11px]">
                        {err.count} {err.count === 1 ? 'fallo' : 'fallos'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 max-w-full sm:shrink-0">
                      <button
                        type="button"
                        onClick={handleStudyFailedTopic}
                        title={`Estudiar ficha de ${err.topic}`}
                        className="min-h-[28px] px-2.5 py-1 bg-[#0B1220] border border-[#24344D] hover:border-[#BAE6FD] text-[11px] font-medium text-[#BAE6FD] inline-flex items-center gap-1 rounded-sm transition-colors"
                      >
                        <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Estudiar</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePracticeFailedTopic}
                        title={`Practicar trazados de ${err.topic}`}
                        className="min-h-[28px] px-2.5 py-1 bg-[#20D69A]/15 border border-[#20D69A]/50 hover:bg-[#20D69A]/25 text-[11px] font-semibold text-[#20D69A] inline-flex items-center gap-1 rounded-sm transition-colors"
                      >
                        <Target className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Practicar</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSimulateFailedPattern}
                        title={`Simular el patrón que se falló: ${err.topic}`}
                        aria-label={`Simular patrón fallado: ${err.topic}`}
                        className="min-h-[28px] px-2.5 py-1 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-[11px] font-medium text-[#38BDF8] inline-flex items-center gap-1 rounded-sm transition-colors text-left leading-snug"
                      >
                        <Play className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                        <span>Simular patrón</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SlidingDrawerBox>

        <SlidingDrawerBox
          title="Escenarios de emergencia completados"
          badge={`${persisted.scenarioHistory.length} ${persisted.scenarioHistory.length === 1 ? 'escenario' : 'escenarios'}`}
          icon={<ShieldAlert className="w-4 h-4 text-[#E34F55]" aria-hidden="true" />}
          defaultOpen={false}
          maxHeightClass="max-h-56"
        >
          {persisted.scenarioHistory.length === 0 ? (
            <p className="p-4 text-xs text-[#889DBB]">
              Aún no has completado escenarios de emergencias.
            </p>
          ) : (
            <div className="divide-y divide-[#24344D]">
              {persisted.scenarioHistory.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveModule('emergencias')}
                  className="w-full hover:bg-[#1B2942] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-left transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium transition-colors leading-snug break-words">
                      {sc.scenarioTitle}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {sc.optimalDecisions}/{sc.totalDecisions} decisiones óptimas
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#BAE6FD] shrink-0">
                    {sc.scorePercent}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </SlidingDrawerBox>
      </div>
    </div>
  );
};
