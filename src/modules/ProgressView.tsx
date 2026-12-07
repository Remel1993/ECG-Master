import React, { useMemo } from 'react';
import { Award, BarChart3, BookOpen, Clock, Target, Trophy } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { computeUserAnalytics } from '../utils/analytics';

export const ProgressView: React.FC = () => {
  const persisted = useAppStore((s) => s.persisted);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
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
      <section className="border border-[#192A37] bg-[#0A131A] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <div className="p-4">
          <div className="flex items-center gap-2 text-xs text-[#839BA8]">
            <Award className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
            <span>Nivel de dominio</span>
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#E6EFF4]">{analytics.computedLevel}</div>
          <div className="mt-1 text-xs font-mono-tabular text-[#00F068]">
            {analytics.overallProgressPercent}% progreso global
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 text-xs text-[#839BA8]">
            <Target className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Precisión real</span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#38BDF8]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="mt-1 text-xs text-[#839BA8]">
            Basado en tus respuestas reales
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 text-xs text-[#839BA8]">
            <Clock className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Tiempo promedio / ítem</span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#E6EFF4]">
            {analytics.averageResponseTimeSec !== null ? `${analytics.averageResponseTimeSec} s` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#839BA8]">En exámenes y biblioteca</div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 text-xs text-[#839BA8]">
            <BookOpen className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
            <span>Actividad completada</span>
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-[#E6EFF4]">
            {analytics.lessonsCompletedCount}/{analytics.totalLessonsCount}
          </div>
          <div className="mt-1 text-xs font-mono-tabular text-[#839BA8]">
            {analytics.scenariosCompletedCount} emergencias · {analytics.examCount} exámenes
          </div>
        </div>
      </section>

      {/* Category Mastery Chart + Recurring Errors */}
      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <section className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Progreso y precisión por categoría</span>
            </h3>
            <span className="text-xs font-mono-tabular text-[#839BA8]">
              {analytics.rhythmsPracticedCount}/{analytics.totalRhythmsCount} ritmos practicados
            </span>
          </div>

          <div className="space-y-3">
            {analytics.categoryMastery.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.practiced / cat.total) * 100) : 0;
              return (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#E6EFF4] font-medium">{cat.category}</span>
                    <span className="font-mono-tabular text-[#839BA8]">
                      {cat.practiced}/{cat.total} practicados · Precisión:{' '}
                      <span className="text-[#00F068]">
                        {cat.accuracyPercent !== null ? `${cat.accuracyPercent}%` : '—'}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 bg-[#050A0E] border border-[#192A37] overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
            Errores recurrentes
          </h3>
          {analytics.recurringErrors.length === 0 ? (
            <div className="text-xs text-[#839BA8] space-y-3 py-2">
              <p>
                No hay errores recurrentes registrados todavía. A medida que realices evaluaciones, aquí aparecerán los temas que requieran repaso específico.
              </p>
              <button
                type="button"
                onClick={() => setActiveModule('evaluaciones')}
                className="px-3.5 py-2 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#00F068] hover:border-[#00F068] rounded-sm"
              >
                Ir a Evaluaciones
              </button>
            </div>
          ) : (
            <div className="border border-[#192A37] divide-y divide-[#192A37]">
              {analytics.recurringErrors.map((err) => (
                <div
                  key={err.topic}
                  className="bg-[#050A0E] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#E6EFF4]">{err.topic}</span>
                  <span className="font-mono-tabular text-[#EF4444] font-semibold shrink-0">
                    {err.count} {err.count === 1 ? 'fallo' : 'fallos'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Saved Best Scores per Mode */}
      <section className="border border-[#192A37] bg-[#0A131A] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
            <span>Puntuaciones guardadas por modo</span>
          </h3>
          <span className="text-xs font-mono-tabular text-[#839BA8]">
            {savedModeScores.length} {savedModeScores.length === 1 ? 'modo' : 'modos'}
          </span>
        </div>
        {savedModeScores.length === 0 ? (
          <p className="text-xs text-[#839BA8]">
            Aún no tienes puntuaciones guardadas. Completa cualquier modo de Entrenamiento 500, Evaluaciones Clásicas o Emergencias para registrar tu mejor marca.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {savedModeScores.map((ms) => {
              const groupLabel =
                ms.group === 'ecg500'
                  ? '500 ECG'
                  : ms.group === 'emergency'
                  ? 'Emergencia'
                  : 'Clásico';
              return (
                <div
                  key={ms.modeKey}
                  className="bg-[#050A0E] border border-[#192A37] px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-[#E6EFF4] font-medium truncate">{ms.modeLabel}</div>
                    <div className="text-[11px] font-mono-tabular text-[#839BA8]">
                      {groupLabel} · Últ. {ms.lastPercent}% · {ms.attempts}{' '}
                      {ms.attempts === 1 ? 'intento' : 'intentos'}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono-tabular">
                    <div className="text-sm font-bold text-[#00F068]">{ms.bestPercent}%</div>
                    <div className="text-[10px] text-[#839BA8]">
                      {ms.bestCorrect}/{ms.bestTotal}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Exam & Scenario Real Logs */}
      <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <section className="p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
            Evaluaciones realizadas
          </h3>
          {persisted.examHistory.length === 0 ? (
            <p className="text-xs text-[#839BA8]">Aún no has finalizado ninguna evaluación.</p>
          ) : (
            <div className="border border-[#192A37] divide-y divide-[#192A37] max-h-64 overflow-y-auto">
              {persisted.examHistory.map((ex) => (
                <div
                  key={ex.id}
                  className="bg-[#050A0E] px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="text-[#E6EFF4] font-medium">{ex.modeLabel}</div>
                    <div className="text-[11px] font-mono-tabular text-[#839BA8]">
                      {new Date(ex.timestamp).toLocaleDateString('es-ES')} · {ex.correctCount}/{ex.totalQuestions} · {ex.elapsedSec} s
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#00F068]">{ex.percentage}%</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#839BA8]">
            Escenarios de emergencia completados
          </h3>
          {persisted.scenarioHistory.length === 0 ? (
            <p className="text-xs text-[#839BA8]">Aún no has completado escenarios de emergencias.</p>
          ) : (
            <div className="border border-[#192A37] divide-y divide-[#192A37] max-h-64 overflow-y-auto">
              {persisted.scenarioHistory.map((sc) => (
                <div
                  key={sc.id}
                  className="bg-[#050A0E] px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="text-[#E6EFF4] font-medium">{sc.scenarioTitle}</div>
                    <div className="text-[11px] font-mono-tabular text-[#839BA8]">
                      {sc.optimalDecisions}/{sc.totalDecisions} decisiones óptimas
                    </div>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#38BDF8]">{sc.scorePercent}%</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
