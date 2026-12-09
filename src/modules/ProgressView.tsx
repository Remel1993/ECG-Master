import React, { useMemo } from 'react';
import { Award, BarChart3, BookOpen, ChevronRight, Clock, Play, Target, Trophy } from 'lucide-react';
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
  const openMegaCategoryInLibrary = useAppStore((s) => s.openMegaCategoryInLibrary);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);
  const savedModeScores = useMemo(
    () =>
      Object.values(persisted.modeScores ?? {}).sort(
        (a, b) => b.bestPercent - a.bestPercent || b.lastPlayedAt - a.lastPlayedAt
      ),
    [persisted.modeScores]
  );

  return (
    <div className="space-y-4">
      {/* Hairline-Divided Telemetry KPI Strip */}
      <section className="border border-[#24344D] bg-[#131E33] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D]">
        <button
          type="button"
          onClick={() => setActiveModule('perfil')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Nivel de dominio</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#EDF4FC]">{analytics.computedLevel}</div>
          <div className="mt-1 text-xs font-mono-tabular text-[#38BDF8]">
            {analytics.overallProgressPercent}% progreso global
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2">
              <Target className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />
              <span>Precisión real</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#BAE6FD] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#BAE6FD]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="mt-1 text-xs text-[#889DBB]">
            Basado en tus respuestas reales
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />
              <span>Tiempo promedio / ítem</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#E5B85C] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
            {analytics.averageResponseTimeSec !== null ? `${analytics.averageResponseTimeSec} s` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#889DBB]">En exámenes y biblioteca</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academia')}
          className="p-4 text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[#889DBB] group-hover:text-[#EDF4FC]">
            <span className="inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Actividad completada</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
            {analytics.lessonsCompletedCount}/{analytics.totalLessonsCount}
          </div>
          <div className="mt-1 text-xs font-mono-tabular text-[#889DBB]">
            {analytics.scenariosCompletedCount} emergencias · {analytics.examCount} exámenes
          </div>
        </button>
      </section>

      {/* Category Mastery Chart + Recurring Errors */}
      <div className="border border-[#24344D] bg-[#131E33] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D]">
        <section className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#BAE6FD] shrink-0" aria-hidden="true" />
              <span>Progreso y precisión por categoría</span>
            </h3>
            <span className="text-xs font-mono-tabular text-[#889DBB]">
              {analytics.rhythmsPracticedCount}/{analytics.totalRhythmsCount} ritmos practicados
            </span>
          </div>

          <div className="space-y-1.5">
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
                      <ChevronRight className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-100 text-[#38BDF8] transition-opacity" aria-hidden="true" />
                    </span>
                    <span className="font-mono-tabular text-[#889DBB] shrink-0">
                      {cat.practiced}/{cat.total} practicados · Precisión:{' '}
                      <span className="text-[#38BDF8]">
                        {cat.accuracyPercent !== null ? `${cat.accuracyPercent}%` : '—'}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 bg-[#0B1220] border border-[#24344D] group-hover:border-[#38BDF8]/50 overflow-hidden transition-colors">
                    <div
                      className="h-full bg-[#BAE6FD] group-hover:bg-[#38BDF8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
              Errores recurrentes
            </h3>
            {analytics.recurringErrors.length > 0 && (
              <span className="text-xs font-mono-tabular text-[#889DBB]">
                {analytics.recurringErrors.length}{' '}
                {analytics.recurringErrors.length === 1 ? 'tema' : 'temas'}
              </span>
            )}
          </div>
          {analytics.recurringErrors.length === 0 ? (
            <div className="text-xs text-[#889DBB] space-y-3 py-2">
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
            <div className="border border-[#24344D] divide-y divide-[#24344D] max-h-52 overflow-y-auto overscroll-contain">
              {analytics.recurringErrors.map((err) => {
                const handleSimulateFailedPattern = () => {
                  const target = resolveTopicSimulation(err.topic);
                  loadEcgParamsInSimulator(target.params, target.label, true);
                };
                return (
                  <div
                    key={err.topic}
                    className="bg-[#0B1220] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                  >
                    <span className="text-[#EDF4FC] leading-snug min-w-0 flex-1">{err.topic}</span>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 max-w-full sm:shrink-0">
                      <span className="font-mono-tabular text-[#E34F55] font-semibold">
                        {err.count} {err.count === 1 ? 'fallo' : 'fallos'}
                      </span>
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
        </section>
      </div>

      {/* Saved Best Scores per Mode */}
      <section className="border border-[#24344D] bg-[#131E33] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Puntuaciones guardadas por modo</span>
          </h3>
          <span className="text-xs font-mono-tabular text-[#889DBB]">
            {savedModeScores.length} {savedModeScores.length === 1 ? 'modo' : 'modos'}
          </span>
        </div>
        {savedModeScores.length === 0 ? (
          <p className="text-xs text-[#889DBB]">
            Aún no tienes puntuaciones guardadas. Completa cualquier modo del Archivo ECG, Evaluaciones Clásicas o Emergencias para registrar tu mejor marca.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto overscroll-contain pr-0.5">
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
                  onClick={() =>
                    setActiveModule(ms.group === 'emergency' ? 'emergencias' : 'evaluaciones')
                  }
                  className="bg-[#0B1220] hover:bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8]/60 px-3 py-2.5 flex items-center justify-between gap-3 text-xs text-left transition-colors group cursor-pointer"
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
      </section>

      {/* Exam & Scenario Real Logs */}
      <div className="border border-[#24344D] bg-[#131E33] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D]">
        <section className="p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
            Evaluaciones realizadas
          </h3>
          {persisted.examHistory.length === 0 ? (
            <p className="text-xs text-[#889DBB]">Aún no has finalizado ninguna evaluación.</p>
          ) : (
            <div className="border border-[#24344D] divide-y divide-[#24344D] max-h-64 overflow-y-auto overscroll-contain">
              {persisted.examHistory.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setActiveModule('evaluaciones')}
                  className="w-full bg-[#0B1220] hover:bg-[#1B2942] px-3 py-2 flex items-center justify-between gap-2 text-xs text-left transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium transition-colors leading-snug break-words">
                      {ex.modeLabel}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {new Date(ex.timestamp).toLocaleDateString('es-ES')} · {ex.correctCount}/{ex.totalQuestions} · {ex.elapsedSec} s
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#38BDF8] shrink-0">{ex.percentage}%</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
            Escenarios de emergencia completados
          </h3>
          {persisted.scenarioHistory.length === 0 ? (
            <p className="text-xs text-[#889DBB]">Aún no has completado escenarios de emergencias.</p>
          ) : (
            <div className="border border-[#24344D] divide-y divide-[#24344D] max-h-64 overflow-y-auto overscroll-contain">
              {persisted.scenarioHistory.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveModule('emergencias')}
                  className="w-full bg-[#0B1220] hover:bg-[#1B2942] px-3 py-2 flex items-center justify-between gap-2 text-xs text-left transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium transition-colors leading-snug break-words">
                      {sc.scenarioTitle}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {sc.optimalDecisions}/{sc.totalDecisions} decisiones óptimas
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#BAE6FD] shrink-0">{sc.scorePercent}%</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
