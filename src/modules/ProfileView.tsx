import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Flame,
  Save,
  Settings,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DifficultyLevel } from '../types/ecg';
import { computeUserAnalytics } from '../utils/analytics';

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

  const [name, setName] = useState(persisted.profile.name);
  const [role, setRole] = useState(persisted.profile.role);
  const [learningLevel, setLearningLevel] = useState<DifficultyLevel>(
    persisted.profile.learningLevel
  );
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const analytics = useMemo(() => computeUserAnalytics(persisted), [persisted]);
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
      <section className="border border-[#263B35] bg-[#192824] p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-sm bg-[#20D69A]/15 border border-[#20D69A]/45 flex items-center justify-center shrink-0">
            <span className="text-lg sm:text-xl font-bold font-mono-tabular text-[#20D69A]">
              {getInitials(persisted.profile.name)}
            </span>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-mono-tabular text-[#B8F3D9]">
              Perfil clínico · Nivel objetivo {persisted.profile.learningLevel}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#EAF3EF] leading-tight break-words">
              {persisted.profile.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#8FA89F] leading-snug break-words">
              {persisted.profile.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('progreso')}
            className="min-h-[42px] px-4 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-2 rounded-sm transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
            <span>Ver estadísticas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('configuracion')}
            className="min-h-[42px] px-4 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-2 rounded-sm transition-colors"
          >
            <Settings className="w-4 h-4 text-[#B8F3D9]" aria-hidden="true" />
            <span>Configuración</span>
          </button>
        </div>
      </section>

      {/* 4-Column Clinical Metrics Strip */}
      <section className="border border-[#263B35] bg-[#192824] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#263B35]">
        <button
          type="button"
          onClick={() => setActiveModule('progreso')}
          className="p-4 space-y-1 text-left hover:bg-[#1F322D] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs text-[#8FA89F]">
            <Award className="w-3.5 h-3.5 text-[#20D69A] shrink-0" aria-hidden="true" />
            <span>Nivel real</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#EAF3EF]">
            {analytics.computedLevel}
          </div>
          <div className="text-[11px] font-mono-tabular text-[#20D69A]">
            {analytics.overallProgressPercent}% progreso global
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('biblioteca')}
          className="p-4 space-y-1 text-left hover:bg-[#1F322D] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs text-[#8FA89F]">
            <Target className="w-3.5 h-3.5 text-[#B8F3D9] shrink-0" aria-hidden="true" />
            <span>Precisión media</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#B8F3D9]">
            {analytics.averageAccuracyPercent !== null ? `${analytics.averageAccuracyPercent}%` : 'Sin datos'}
          </div>
          <div className="text-[11px] text-[#8FA89F]">
            {analytics.rhythmsPracticedCount} ritmos practicados
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('inicio')}
          className="p-4 space-y-1 text-left hover:bg-[#1F322D] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs text-[#8FA89F]">
            <Flame className="w-3.5 h-3.5 text-[#E5B85C] shrink-0" aria-hidden="true" />
            <span>Racha diaria</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#E5B85C]">
            {persisted.profile.dailyStreak}{' '}
            <span className="text-xs font-normal text-[#8FA89F]">
              {persisted.profile.dailyStreak === 1 ? 'día' : 'días'}
            </span>
          </div>
          <div className="text-[11px] text-[#8FA89F]">
            {persisted.profile.dailyChallengeCompleted ? 'Reto diario completado' : 'Reto diario disponible'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('evaluaciones')}
          className="p-4 space-y-1 text-left hover:bg-[#1F322D] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs text-[#8FA89F]">
            <ClipboardCheck className="w-3.5 h-3.5 text-[#20D69A] shrink-0" aria-hidden="true" />
            <span>Sesiones guardadas</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-[#EAF3EF]">
            {totalAttempts}
          </div>
          <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
            {analytics.lessonsCompletedCount}/{analytics.totalLessonsCount} lecciones
          </div>
        </button>
      </section>

      {/* Split Editable Profile + Saved Top Scores */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-6 border border-[#263B35] bg-[#192824] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#EAF3EF]">Datos del perfil</h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label htmlFor="perfil-nombre" className="block text-[#8FA89F]">
                  Nombre completo o alias
                </label>
                <input
                  id="perfil-nombre"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] bg-[#101A18] border border-[#263B35] px-3 py-2 text-sm text-[#EAF3EF] focus:outline-none focus:border-[#20D69A] rounded-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="perfil-rol" className="block text-[#8FA89F]">
                  Especialidad / Rol formativo
                </label>
                <input
                  id="perfil-rol"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full min-h-[42px] bg-[#101A18] border border-[#263B35] px-3 py-2 text-sm text-[#EAF3EF] focus:outline-none focus:border-[#20D69A] rounded-sm"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-[#8FA89F]">Nivel de entrenamiento objetivo</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#263B35] bg-[#101A18] divide-y sm:divide-y-0 sm:divide-x divide-[#263B35]">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLearningLevel(lvl)}
                      className={`min-h-[40px] px-2 py-2 text-xs font-medium transition-colors ${
                        learningLevel === lvl
                          ? 'bg-[#20D69A]/15 text-[#20D69A] font-semibold'
                          : 'text-[#8FA89F] hover:text-[#EAF3EF]'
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
                  className="min-h-[42px] px-5 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] text-[#071611] text-xs font-semibold inline-flex items-center gap-2 rounded-sm transition-colors"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guardar cambios</span>
                </button>
                {savedFeedback && (
                  <span className="inline-flex items-center gap-1.5 text-[#20D69A] text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{savedFeedback}</span>
                  </span>
                )}
              </div>
            </form>
          </div>

          <div className="pt-3 border-t border-[#263B35] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8FA89F]">
            <span className="inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#B8F3D9]" aria-hidden="true" />
              <span>
                Almacenamiento local:{' '}
                <strong className="text-[#EAF3EF]">
                  {storageMode === 'indexeddb' ? 'IndexedDB + respaldo' : 'Local'}
                </strong>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('configuracion')}
              className="text-[#B8F3D9] hover:text-[#20D69A] font-medium transition-colors"
            >
              Exportar respaldo JSON
            </button>
          </div>
        </section>

        <section className="lg:col-span-6 border border-[#263B35] bg-[#192824] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#EAF3EF]">
                  Mejores puntuaciones guardadas
                </h3>
              </div>
              <span className="text-xs font-mono-tabular text-[#8FA89F]">
                {Object.keys(persisted.modeScores ?? {}).length} modos
              </span>
            </div>

            {topScores.length === 0 ? (
              <div className="bg-[#101A18] border border-[#263B35] p-4 space-y-3 text-xs text-[#8FA89F]">
                <p className="leading-relaxed">
                  Todavía no has registrado puntuaciones. Completa una evaluación, una serie del Archivo ECG o un escenario de emergencia para guardar tus marcas aquí.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModule('evaluaciones')}
                    className="min-h-[38px] px-3.5 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] text-[#071611] font-semibold rounded-sm"
                  >
                    Ir a Evaluaciones
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModule('academia')}
                    className="min-h-[38px] px-3.5 py-2 bg-[#1F322D] border border-[#263B35] text-[#EAF3EF] font-medium rounded-sm inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#B8F3D9]" aria-hidden="true" />
                    <span>Academia</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-[#263B35] divide-y divide-[#263B35] bg-[#101A18] max-h-56 overflow-y-auto overscroll-contain">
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
                      onClick={() =>
                        setActiveModule(ms.group === 'emergency' ? 'emergencias' : 'evaluaciones')
                      }
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-left hover:bg-[#1F322D] transition-colors group cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[#EAF3EF] group-hover:text-[#20D69A] font-medium leading-snug break-words transition-colors">
                          {ms.modeLabel}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8FA89F]">
                          {groupLabel} · Última {ms.lastPercent}% · {ms.attempts}{' '}
                          {ms.attempts === 1 ? 'intento' : 'intentos'}
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono-tabular">
                        <div className="text-sm font-bold text-[#20D69A]">{ms.bestPercent}%</div>
                        <div className="text-[11px] text-[#8FA89F]">
                          {ms.bestCorrect}/{ms.bestTotal}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#263B35] text-xs text-[#8FA89F] flex flex-wrap items-center justify-between gap-2">
            <span>
              Última actividad:{' '}
              <button
                type="button"
                onClick={() => setActiveModule('progreso')}
                className="text-[#EAF3EF] hover:text-[#20D69A] font-medium hover:underline transition-colors cursor-pointer"
              >
                {persisted.lastActivityLabel}
              </button>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
