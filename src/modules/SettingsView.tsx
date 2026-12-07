import React, { useState } from 'react';
import { Database, Download, RotateCcw, Save, Upload } from 'lucide-react';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton';
import { useAppStore } from '../store/useAppStore';
import { DisplayTheme } from '../types/ecg';
import { unlockMonitorAudio } from '../utils/monitorAudio';

export const SettingsView: React.FC = () => {
  const persisted = useAppStore((s) => s.persisted);
  const storageMode = useAppStore((s) => s.storageMode);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const updateAppSettings = useAppStore((s) => s.updateAppSettings);
  const importBackupData = useAppStore((s) => s.importBackupData);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);

  const [name, setName] = useState(persisted.profile.name);
  const [role, setRole] = useState(persisted.profile.role);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStatusMsg('El nombre no puede quedar vacío.');
      return;
    }
    await updateProfile({ name: name.trim(), role: role.trim() || 'Estudiante Clínico' });
    setStatusMsg('Perfil guardado correctamente.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(persisted, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecg-master-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupData(text);
    setStatusMsg(res.ok ? 'Respaldo importado correctamente.' : res.error ?? 'Error al importar.');
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
      {/* Native PWA Installation */}
      <section className="p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#839BA8]">
          Instalación como App Nativa
        </h2>
        <PWAInstallButton variant="card" />
      </section>

      {/* User Profile */}
      <section className="p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#839BA8]">
          Perfil del usuario
        </h2>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label htmlFor="profile-name" className="block text-[#839BA8] mb-1">
              Nombre completo o alias
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#050A0E] border border-[#192A37] px-3 py-2 text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-role" className="block text-[#839BA8] mb-1">
              Rol / Área formativa
            </label>
            <input
              id="profile-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-[#050A0E] border border-[#192A37] px-3 py-2 text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] font-semibold inline-flex items-center gap-1.5 rounded-sm"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Guardar perfil</span>
            </button>
            {statusMsg && <span className="text-[#38BDF8]">{statusMsg}</span>}
          </div>
        </form>
      </section>

      {/* Default Simulator Calibration */}
      <section className="p-5 space-y-4 text-xs">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[#839BA8]">
          Preferencias del Monitor ECG
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <span className="text-[#839BA8] block">Velocidad predeterminada</span>
            <div className="grid grid-cols-2 border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
              {([25, 50] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => updateAppSettings({ defaultSpeed: spd })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultSpeed === spd
                      ? 'bg-[#00F068]/15 text-[#00F068] font-semibold'
                      : 'text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {spd} mm/s
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#839BA8] block">Ganancia predeterminada</span>
            <div className="grid grid-cols-3 border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
              {([5, 10, 20] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateAppSettings({ defaultGain: g })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultGain === g
                      ? 'bg-[#00F068]/15 text-[#00F068] font-semibold'
                      : 'text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {g} mm/mV
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#839BA8] block">Frecuencia de muestreo</span>
            <div className="grid grid-cols-3 border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
              {([500, 750, 1000] as const).map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => updateAppSettings({ defaultSamplingHz: hz })}
                  className={`py-2 font-mono-tabular transition-colors ${
                    persisted.settings.defaultSamplingHz === hz
                      ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-semibold'
                      : 'text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {hz} Hz
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[#839BA8] block">Estilo visual del trazado</span>
            <div className="grid grid-cols-2 border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
              {([
                { id: 'monitor', label: 'Monitor OLED' },
                { id: 'paper', label: 'Papel ECG' },
              ] as { id: DisplayTheme; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateAppSettings({ displayTheme: opt.id })}
                  className={`py-2 px-2 font-mono-tabular transition-colors ${
                    (persisted.settings.displayTheme ?? 'monitor') === opt.id
                      ? 'bg-[#00F068]/15 text-[#00F068] font-semibold'
                      : 'text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2">
          <label className="inline-flex items-center gap-2 text-[#E6EFF4] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.showGridByDefault}
              onChange={(e) => updateAppSettings({ showGridByDefault: e.target.checked })}
              className="accent-[#00F068]"
            />
            <span>Mostrar cuadrícula milimétrica por defecto</span>
          </label>

          <label className="inline-flex items-center gap-2 text-[#E6EFF4] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.sweepEffect}
              onChange={(e) => updateAppSettings({ sweepEffect: e.target.checked })}
              className="accent-[#00F068]"
            />
            <span>Modo barrido hospitalario en monitor en vivo</span>
          </label>

          <label className="inline-flex items-center gap-2 text-[#E6EFF4] cursor-pointer">
            <input
              type="checkbox"
              checked={persisted.settings.audioBeepEnabled}
              onChange={(e) => {
                if (e.target.checked) {
                  unlockMonitorAudio(true);
                }
                void updateAppSettings({ audioBeepEnabled: e.target.checked });
              }}
              className="accent-[#00F068]"
            />
            <span>Audio QRS sincronizado (tono SpO₂ del monitor)</span>
          </label>
        </div>
      </section>

      {/* Persistence & Local vs External Sync Info */}
      <section className="p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#839BA8]">
            Almacenamiento y Sincronización
          </h3>
        </div>
        <p className="text-[#839BA8] leading-relaxed">
          Modo activo:{' '}
          <strong className="text-[#00F068]">
            {storageMode === 'indexeddb' ? 'Modo Local Persistente (IndexedDB)' : 'Modo Local'}
          </strong>
          . Tu progreso de Academia, estadísticas de ritmos, historial de evaluaciones y configuraciones del Laboratorio se guardan localmente en este dispositivo. No hay un servidor externo Supabase/PostgreSQL configurado en esta sesión, por lo que puedes exportar e importar tus datos en JSON cuando cambies de dispositivo.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-[#E6EFF4] font-medium inline-flex items-center gap-1.5 rounded-sm"
          >
            <Download className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Exportar respaldo JSON</span>
          </button>

          <label className="px-3.5 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-[#E6EFF4] font-medium inline-flex items-center gap-1.5 cursor-pointer rounded-sm">
            <Upload className="w-3.5 h-3.5 text-[#00F068]" aria-hidden="true" />
            <span>Importar respaldo JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
          </label>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3.5 py-2 bg-[#EF4444]/12 border border-[#EF4444]/40 text-[#EF4444] font-medium inline-flex items-center gap-1.5 rounded-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restablecer progreso</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetAllProgress();
                  setConfirmReset(false);
                  setStatusMsg('Progreso local restablecido.');
                }}
                className="px-3 py-2 bg-[#EF4444] text-white font-semibold rounded-sm"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 bg-[#0F1B24] border border-[#192A37] text-[#E6EFF4] rounded-sm"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
