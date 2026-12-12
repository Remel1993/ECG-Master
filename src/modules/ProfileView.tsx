import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Save,
  Settings,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { StreakFireIcon } from '../components/ui/StreakFireIcon';
import { useAppStore } from '../store/useAppStore';
import { DifficultyLevel } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';
import { getStreakStatus } from '../utils/streak';

const LEVELS: DifficultyLevel[] = ['Básico', 'Intermedio', 'Avanzado', 'Experto'];

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'EP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ProfileView: React.FC = () => {
  const persisted = useAppStore((s) => s.persisted);
  const storageMode = useAppStore((s) => s.storageMode);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openLevelAssessment = useAppStore((s) => s.openLevelAssessment);
  const openEvaluationsTab = useAppStore((s) => s.openEvaluationsTab);
  const lastLevelAssessment = persisted.lastLevelAssessment ?? null;

  const [name, setName] = useState(persisted.profile.name);
  const [role, setRole] = useState(persisted.profile.role);
  const [learningLevel, setLearningLevel] = useState<DifficultyLevel>(
    persisted.profile.learningLevel
  );
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);
  const streakStatus = useMemo(() => getStreakStatus(persisted.profile), [persisted.profile]);
  const topScores = useMemo(
    () =>
      Object.values(persisted.modeScores ?? {})
        .sort((a, b) => b.bestPercent - a.bestPercent || b.lastPlayedAt - a.lastPlayedAt)
        .slice(0, 6),
    [persisted.modeScores]
  );

  const totalAttempts = useMemo(
    () =>
      Object.values(persisted.modeScores ?? {}).reduce((sum, item) => sum + item.attempts, 0),
    [persisted.modeScores]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setSavedFeedback('El nombre no puede quedar vacío.');
      return;
    }
    await updateProfile({
      name: cleanName,
      role: role.trim() || 'Profesional / Estudiante Clínico',
      learningLevel,
    });
    setSavedFeedback('Perfil actualizado y guardado en el dispositivo.');
    window.setTimeout(() => setSavedFeedback(null), 2800);
  };

  return (
    <div className="space-y-4">
      {/* Identity Hero Card */}
      <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card-hero p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/45 flex items-center justify-center shrink-0">
            <span className="text-lg sm:text-xl font-bold font-mono-tabular text-[#38BDF8]">
              {getInitials(persisted.profile.name)}
            </span>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-mono-tabular text-[#BAE6FD]">
              Perfil clínico · Nivel objetivo {persisted.profile.learningLevel}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#EDF4FC] leading-tight break-words">
              {persisted.profile.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#889DBB] leading-snug break-words">
              {persisted.profile.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={() => setActiveModule('progreso')}
            className="min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#818CF8] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-2 rounded-md transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-[#818CF8]" aria-hidden="true" />
            <span>Ver estadísticas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('configuracion')}
            className="min-h-[42px] px-4 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] hover:border-[#38BDF8] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-2 rounded-md transition-colors"
          >
            <Settings className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            <span>Configuración</span>
          </button>
        </div>
      </section>

      {/* 4-Column Clinical Metrics Strip */}
      <section className="rounded-xl border border-[#24344D] bg-[#131E33] clinical-card overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#24344D]">
        <button
          type="button"
          onClick={openLevelAssessment}
          className="p-4 space-y-2 text-left hover:bg-[#1B2942] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs text-[#889DBB]">
            <span className="w-7 h-7 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#38BDF8] flex items-center justify-center shrink-0">
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Nivel real</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#EDF4FC]">
            {lastLevelAssessment ? lastLevelAssessment.determinedLevel : analytics.computedLevel}
          </div>
          <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
            {lastLevelAssessment
              ? `Diagnóstico 30 preg.: ${lastLevelAssessment.percentage}%`
              : `${analytics.overallProgressPercent}% progreso · Hacer examen 30 preg.`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('biblioteca')}
          className="p-4 space-y-2 text-left hover:bg-[#1B2942] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs text-[#889DBB]">
            <span className="w-7 h-7 rounded-md bg-[#818CF8]/15 border border-[#818CF8]/35 text-[#818CF8] flex items-center justify-center shrink-0">
              <Target className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Precisión media</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#818CF8]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="text-[11px] text-[#889DBB]">
            {analytics.rhythmsPracticedCount} ritmos practicados
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('inicio')}
          className="p-4 space-y-2 text-left hover:bg-[#1B2942] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs text-[#889DBB]">
            <span className="w-7 h-7 rounded-md bg-[#E5B85C]/15 border border-[#E5B85C]/35 flex items-center justify-center shrink-0">
              <StreakFireIcon active={streakStatus.isActive} className="w-4 h-4" />
            </span>
            <span>Racha diaria</span>
          </div>
          <div
            className={`text-xl sm:text-2xl font-bold font-mono-tabular ${
              streakStatus.isActive ? 'text-[#E5B85C]' : 'text-[#889DBB]'
            }`}
          >
            {streakStatus.days}{' '}
            <span className="text-xs font-normal text-[#889DBB]">
              {streakStatus.days === 1 ? 'día' : 'días'}
            </span>
          </div>
          <div className="text-[11px] text-[#889DBB]">
            {streakStatus.completedToday
              ? streakStatus.dailyChallengeDoneToday
                ? 'Activa hoy · Reto completado'
                : 'Activa hoy'
              : streakStatus.pendingToday
              ? 'Activa · Practica hoy para sumar'
              : 'Inactiva · Completa el reto hoy'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 space-y-2 text-left hover:bg-[#1B2942] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs text-[#889DBB]">
            <span className="w-7 h-7 rounded-md bg-[#20D69A]/15 border border-[#20D69A]/35 text-[#20D69A] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <span>Sesiones guardadas</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EDF4FC]">
            {totalAttempts}
          </div>
          <div className="text-[11px] font-mono-tabular text-[#889DBB]">
            {analytics.lessonsCompletedCount}/{analytics.totalLessonsCount} lecciones
          </div>
        </button>
      </section>

      {/* Split Editable Profile + Saved Top Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-6 rounded-xl border border-[#24344D] bg-[#131E33] clinical-card p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#EDF4FC]">Datos del perfil</h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label htmlFor="perfil-nombre" className="block text-[#889DBB]">
                  Nombre completo o alias
                </label>
                <input
                  id="perfil-nombre"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] bg-[#0B1220] border border-[#24344D] px-3 py-2 text-sm text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="perfil-rol" className="block text-[#889DBB]">
                  Especialidad / Rol formativo
                </label>
                <input
                  id="perfil-rol"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full min-h-[42px] bg-[#0B1220] border border-[#24344D] px-3 py-2 text-sm text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-[#889DBB]">Nivel de entrenamiento objetivo</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#24344D] bg-[#0B1220] divide-y sm:divide-y-0 sm:divide-x divide-[#24344D]">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLearningLevel(lvl)}
                      className={`min-h-[40px] px-2 py-2 text-xs font-medium transition-colors ${
                        learningLevel === lvl
                          ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                          : 'text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold inline-flex items-center gap-2 rounded-sm transition-colors"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guardar cambios</span>
                </button>
                {savedFeedback && (
                  <span className="inline-flex items-center gap-1.5 text-[#38BDF8] text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{savedFeedback}</span>
                  </span>
                )}
              </div>
            </form>
          </div>

          <div className="pt-3 border-t border-[#24344D] flex flex-wrap items-center justify-between gap-2 text-xs text-[#889DBB]">
            <span className="inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#BAE6FD]" aria-hidden="true" />
              <span>
                Almacenamiento local:{' '}
                <strong className="text-[#EDF4FC]">
                  {storageMode === 'indexeddb' ? 'IndexedDB + respaldo' : 'Local'}
                </strong>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('configuracion')}
              className="text-[#BAE6FD] hover:text-[#38BDF8] font-medium transition-colors"
            >
              Exportar respaldo JSON
            </button>
          </div>
        </section>

        <div className="lg:col-span-6 space-y-3">
          <SlidingDrawerBox
            title="Mejores puntuaciones guardadas"
            badge={`${Object.keys(persisted.modeScores ?? {}).length} modos guardados${
              topScores.length > 0 ? ` · Mejor ${topScores[0].bestPercent}%` : ''
            }`}
            icon={<Trophy className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
            defaultOpen={false}
            maxHeightClass="max-h-56"
          >
            {topScores.length === 0 ? (
              <div className="p-4 space-y-3 text-xs text-[#889DBB]">
                <p className="leading-relaxed">
                  Todavía no has registrado puntuaciones. Completa una evaluación, una serie del Archivo ECG o un escenario de emergencia para guardar tus marcas aquí.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModule('evaluaciones')}
                    className="min-h-[38px] px-3.5 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] font-semibold rounded-sm"
                  >
                    Ir a Evaluaciones
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModule('academia')}
                    className="min-h-[38px] px-3.5 py-2 bg-[#1B2942] border border-[#24344D] text-[#EDF4FC] font-medium rounded-sm inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#BAE6FD]" aria-hidden="true" />
                    <span>Academia</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#24344D]">
                {topScores.map((ms) => {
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
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-left hover:bg-[#1B2942] transition-colors group cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[#EDF4FC] group-hover:text-[#38BDF8] font-medium leading-snug break-words transition-colors">
                          {ms.modeLabel}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                          {groupLabel} · Última {ms.lastPercent}% · {ms.attempts}{' '}
                          {ms.attempts === 1 ? 'intento' : 'intentos'}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono-tabular">
                        <div className="text-sm font-bold text-[#38BDF8]">{ms.bestPercent}%</div>
                        <div className="text-[11px] text-[#889DBB]">
                          {ms.bestCorrect}/{ms.bestTotal}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </SlidingDrawerBox>

          <div className="border border-[#24344D] bg-[#131E33] px-4 py-3 text-xs text-[#889DBB] flex flex-wrap items-center justify-between gap-2">
            <span>
              Última actividad:{' '}
              <button
                type="button"
                onClick={() => setActiveModule('progreso')}
                className="text-[#EDF4FC] hover:text-[#38BDF8] font-medium hover:underline transition-colors cursor-pointer"
              >
                {persisted.lastActivityLabel}
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
